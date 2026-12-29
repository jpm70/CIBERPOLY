/**
 * Motor de la partida: funciones puras que reciben el estado y devuelven el siguiente.
 * No usa React ni temporizadores, así que una partida guardada siempre se puede retomar.
 */
import {
  ALL_CARDS_BY_ID,
  AUDIT_CARDS,
  BACKBONE_IDS,
  BOARD_TILES,
  GO_SALARY,
  GROUP_TILES,
  INCIDENT_CARDS,
  JAIL_BAIL,
  MAX_DOUBLES,
  MAX_JAIL_TURNS,
  SERVICE_IDS,
} from './boardData';
import { QUIZ_QUESTIONS } from './quizData';
import {
  applyQuizDiscount,
  BUY_QUIZ_DISCOUNT_RATE,
  calculateNetWorth,
  calculateRent,
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  countPlayerRepairs,
  createEmptyQuizStats,
  createInitialPlayers,
  createInitialProperties,
  DEBT_QUIZ_DISCOUNT_RATE,
  evaluateTradeOffer,
  findNearestTile,
  findNextActivePlayerIndex,
  formatMoney,
  getActivePlayers,
  getBotMaxAuctionBid,
  getMortgageValue,
  getTradeProblem,
  getUnmortgageCost,
  isOwnableTile,
  movePlayerSteps,
  pickQuizQuestion,
  shouldBotBuyProperty,
  shuffleIds,
} from './rules';
import {
  CardDeckType,
  GameCard,
  GameSettings,
  GameSnapshot,
  LogEntry,
  MoveState,
  Player,
  PlayerSetupConfig,
  PropertyState,
  QuizContext,
  TradeOffer,
} from './types';

export const SAVE_VERSION = 2;

export type SoundName =
  | 'Dice'
  | 'Step'
  | 'Buy'
  | 'Cash'
  | 'Pay'
  | 'Card'
  | 'JailAlarm'
  | 'Build'
  | 'Bankrupt'
  | 'Victory';

let playSound: (name: SoundName) => void = () => {};
export function setSoundPlayer(player: (name: SoundName) => void): void {
  playSound = player;
}

type Rng = () => number;

// ---------------------------------------------------------------- utilidades

export function createGame(
  configs: PlayerSetupConfig[],
  settings: GameSettings,
  screen: GameSnapshot['screen'] = 'playing',
  rng: Rng = Math.random
): GameSnapshot {
  return {
    version: SAVE_VERSION,
    screen,
    settings,
    players: createInitialPlayers(configs),
    properties: createInitialProperties(),
    currentPlayerIndex: 0,
    turnNumber: 1,
    round: 1,
    phase: 'pre_roll',
    dice: [3, 4],
    doublesCount: 0,
    hasRolledThisTurn: false,
    poolMoney: 0,
    incidentDeck: shuffleIds(INCIDENT_CARDS.map((c) => c.id), rng),
    auditDeck: shuffleIds(AUDIT_CARDS.map((c) => c.id), rng),
    drawnCard: null,
    pendingTileId: null,
    auction: null,
    debt: null,
    move: null,
    resumeMove: null,
    quiz: null,
    logs: [{ id: 1, turn: 1, message: 'Partida iniciada. ¡Suerte dominando la red!', kind: 'info' }],
    winnerId: null,
    nextLogId: 2,
    quizStats: createEmptyQuizStats(),
    usedQuestionIds: [],
    buyQuizDiscount: 0,
    quizAttemptedForPhase: false,
  };
}

function log(
  snap: GameSnapshot,
  message: string,
  kind: LogEntry['kind'] = 'info',
  playerId?: string
): GameSnapshot {
  const entry: LogEntry = { id: snap.nextLogId, turn: snap.turnNumber, message, kind, playerId };
  return { ...snap, nextLogId: snap.nextLogId + 1, logs: [...snap.logs.slice(-49), entry] };
}

const byId = (snap: GameSnapshot, id: string) => snap.players.find((p) => p.id === id);
const current = (snap: GameSnapshot): Player => snap.players[snap.currentPlayerIndex];

function patchPlayer(
  snap: GameSnapshot,
  id: string,
  patch: (p: Player) => Partial<Player>
): GameSnapshot {
  return { ...snap, players: snap.players.map((p) => (p.id === id ? { ...p, ...patch(p) } : p)) };
}

function patchProperty(
  snap: GameSnapshot,
  id: number,
  patch: Partial<PropertyState>
): GameSnapshot {
  return { ...snap, properties: { ...snap.properties, [id]: { ...snap.properties[id], ...patch } } };
}

const addMoney = (snap: GameSnapshot, id: string, amount: number) =>
  patchPlayer(snap, id, (p) => ({ money: p.money + amount }));

/** Cierra una acción: si el jugador sacó dobles, vuelve a tirar. */
function settle(snap: GameSnapshot): GameSnapshot {
  if (snap.phase !== 'post_roll' || snap.doublesCount === 0) return snap;
  const p = current(snap);
  return p.inJail || p.bankrupt ? snap : { ...snap, phase: 'pre_roll' };
}

const finishAction = (snap: GameSnapshot): GameSnapshot =>
  settle({ ...snap, phase: 'post_roll', quizAttemptedForPhase: false });

// ------------------------------------------------------------------- cartas

function drawCard(
  snap: GameSnapshot,
  deckType: CardDeckType
): { next: GameSnapshot; card: GameCard } {
  const key = deckType === 'incident' ? 'incidentDeck' : 'auditDeck';
  const [cardId, ...deck] = snap[key];
  const card = ALL_CARDS_BY_ID[cardId];
  // Las cartas «salir gratis» se quedan con el jugador; el resto vuelve al fondo
  if (card.effect.kind !== 'jail_free') deck.push(cardId);
  return { next: { ...snap, [key]: deck }, card };
}

/** Devuelve al fondo de su mazo las cartas «salir gratis» ya usadas. */
function returnJailCards(snap: GameSnapshot, count: number): GameSnapshot {
  let next = snap;
  for (const card of [...INCIDENT_CARDS, ...AUDIT_CARDS]) {
    if (count <= 0) break;
    const key = card.deck === 'incident' ? 'incidentDeck' : 'auditDeck';
    if (card.effect.kind !== 'jail_free' || next[key].includes(card.id)) continue;
    next = { ...next, [key]: [...next[key], card.id] };
    count -= 1;
  }
  return next;
}

export function confirmCard(snap: GameSnapshot): GameSnapshot {
  if (snap.phase !== 'card_reveal' || !snap.drawnCard) return snap;
  const { card, playerId } = snap.drawnCard;
  const player = byId(snap, playerId);
  if (!player) return snap;
  const base: GameSnapshot = { ...snap, drawnCard: null };
  const { effect } = card;
  const goTo = (tileId: number, options: Partial<MoveState> = {}) =>
    startMove(base, playerId, (tileId - player.position + 40) % 40, options);

  switch (effect.kind) {
    case 'collect': {
      playSound('Cash');
      const next = addMoney(base, playerId, effect.amount);
      return finishAction(
        log(next, `${player.name} cobró +${formatMoney(effect.amount)}.`, 'money', playerId)
      );
    }
    case 'pay':
      return charge(base, playerId, effect.amount, card.title, { toPool: true, offerQuiz: true });
    case 'jail_free': {
      const next = patchPlayer(base, playerId, (p) => ({ getOutOfJailCards: p.getOutOfJailCards + 1 }));
      return finishAction(log(next, `${player.name} guardó una carta Exploit 0-Day.`, 'card', playerId));
    }
    case 'go_to_jail':
      return sendToJail(base, playerId, `a Cuarentena por la carta «${card.title}».`);
    case 'repairs': {
      const { houses, hotels } = countPlayerRepairs(playerId, base.properties);
      const total = houses * effect.perHouse + hotels * effect.perHotel;
      if (total === 0) {
        return finishAction(
          log(base, `${player.name} no tiene Nodos ni Búnkers que reparar.`, 'info', playerId)
        );
      }
      const concept = `${card.title} (${houses} Nodos, ${hotels} Búnkers)`;
      return charge(base, playerId, total, concept, { toPool: true, offerQuiz: true });
    }
    case 'pay_each': {
      const others = getActivePlayers(base.players).length - 1;
      return charge(base, playerId, others * effect.amount, `${card.title}, a cada jugador`, {
        payEach: true,
      });
    }
    case 'collect_each': {
      let collected = 0;
      const players = base.players.map((p) => {
        if (p.id === playerId || p.bankrupt) return p;
        const paid = Math.min(p.money, effect.amount);
        collected += paid;
        return { ...p, money: p.money - paid };
      });
      playSound('Cash');
      const next = addMoney({ ...base, players }, playerId, collected);
      return finishAction(
        log(next, `${player.name} recaudó ${formatMoney(collected)} de los demás.`, 'money', playerId)
      );
    }
    case 'move_to':
      return goTo(effect.tileId);
    case 'move_rel':
      return startMove(base, playerId, effect.steps);
    case 'nearest_backbone':
      return goTo(findNearestTile(player.position, BACKBONE_IDS), { doubleBackbone: effect.doubleRent });
    case 'nearest_service':
      return goTo(findNearestTile(player.position, SERVICE_IDS), { forceServiceMax: true });
  }
}

// --------------------------------------------------------------- movimiento

function startMove(
  snap: GameSnapshot,
  playerId: string,
  steps: number,
  options: Partial<MoveState> = {}
): GameSnapshot {
  return { ...snap, phase: 'moving', resumeMove: null, move: { ...options, playerId, remaining: steps } };
}

/** Avanza una casilla; al llegar aplica el efecto de la casilla. */
export function stepMove(snap: GameSnapshot): GameSnapshot {
  if (snap.phase !== 'moving' || !snap.move) return snap;
  const { playerId, remaining, doubleBackbone, forceServiceMax } = snap.move;
  const player = byId(snap, playerId);
  if (!player) return snap;

  const direction = Math.sign(remaining);
  const { newPosition, passedGo } = movePlayerSteps(player.position, direction);
  let next = patchPlayer(snap, playerId, () => ({ position: newPosition }));
  playSound('Step');
  if (passedGo) {
    playSound('Cash');
    next = log(
      addMoney(next, playerId, GO_SALARY),
      `${player.name} pasó por SALIDA (ROOT) y cobró +${formatMoney(GO_SALARY)}.`,
      'money',
      playerId
    );
  }
  const left = remaining - direction;
  if (left !== 0) return { ...next, move: { ...snap.move, remaining: left } };
  return resolveLanding({ ...next, move: null }, playerId, newPosition, { doubleBackbone, forceServiceMax });
}

export function rollDice(snap: GameSnapshot, d1: number, d2: number): GameSnapshot {
  if (snap.screen !== 'playing' || snap.phase !== 'pre_roll') return snap;
  const p = current(snap);
  if (!p || p.bankrupt) return snap;
  const total = d1 + d2;
  const doubles = d1 === d2;

  playSound('Dice');
  let next: GameSnapshot = { ...snap, dice: [d1, d2], hasRolledThisTurn: true };
  next = log(next, `${p.name} tiró ${d1} + ${d2} = ${total}${doubles ? ' (¡Dobles!)' : ''}.`, 'info', p.id);

  if (p.inJail) {
    const attempts = p.jailTurns + 1;
    if (!doubles && attempts < MAX_JAIL_TURNS) {
      next = patchPlayer(next, p.id, () => ({ jailTurns: attempts }));
      next = log(next, `${p.name} sigue en Cuarentena (intento ${attempts}/${MAX_JAIL_TURNS}).`, 'jail', p.id);
      return { ...next, phase: 'post_roll' };
    }
    next = { ...patchPlayer(next, p.id, () => ({ inJail: false, jailTurns: 0 })), doublesCount: 0 };
    if (doubles) {
      next = log(next, `${p.name} saca dobles y sale de Cuarentena.`, 'jail', p.id);
      return startMove(next, p.id, total);
    }
    return charge({ ...next, resumeMove: total }, p.id, JAIL_BAIL, 'Salida de Cuarentena tras 3 intentos', {
      toPool: true,
    });
  }

  const doublesCount = doubles ? snap.doublesCount + 1 : 0;
  if (doublesCount >= MAX_DOUBLES) return sendToJail(next, p.id, 'a Cuarentena por 3 dobles seguidos.');
  return startMove({ ...next, doublesCount }, p.id, total);
}

export const rollRandomDice = (snap: GameSnapshot, rng: Rng = Math.random): GameSnapshot =>
  rollDice(snap, 1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6));

function sendToJail(snap: GameSnapshot, playerId: string, reason: string): GameSnapshot {
  playSound('JailAlarm');
  const next = patchPlayer(snap, playerId, () => ({ position: 10, inJail: true, jailTurns: 0 }));
  return log(
    {
      ...next,
      doublesCount: 0,
      hasRolledThisTurn: true,
      phase: 'post_roll',
      pendingTileId: null,
      drawnCard: null,
      move: null,
    },
    `${byId(snap, playerId)?.name} va ${reason}`,
    'jail',
    playerId
  );
}

function resolveLanding(
  snap: GameSnapshot,
  playerId: string,
  tileId: number,
  options: { doubleBackbone?: boolean; forceServiceMax?: boolean }
): GameSnapshot {
  const tile = BOARD_TILES[tileId];
  const player = byId(snap, playerId)!;
  const done = (message: string) => finishAction(log(snap, message, 'info', playerId));

  switch (tile.type) {
    case 'go':
      return done(`${player.name} cayó en SALIDA (ROOT).`);
    case 'jail':
      return done(`${player.name} está solo de visita en Cuarentena.`);
    case 'parking': {
      const bonus = snap.poolMoney;
      if (!snap.settings.freeParkingPool || bonus <= 0) return done(`${player.name} descansa en Zero-Day Pool.`);
      playSound('Cash');
      const next = addMoney({ ...snap, poolMoney: 0 }, playerId, bonus);
      return finishAction(
        log(next, `${player.name} cobró el bote Zero-Day Pool: +${formatMoney(bonus)}.`, 'money', playerId)
      );
    }
    case 'go_to_jail':
      return sendToJail(snap, playerId, 'a Cuarentena: ¡baneado!');
    case 'tax':
      return charge(snap, playerId, tile.taxAmount ?? 0, tile.name, { toPool: true, offerQuiz: true });
    case 'incident':
    case 'audit': {
      const { next, card } = drawCard(snap, tile.type);
      playSound('Card');
      return log(
        { ...next, drawnCard: { card, playerId }, phase: 'card_reveal' },
        `${player.name} robó ${tile.type === 'incident' ? 'INCIDENTE' : 'AUDITORÍA'}: ${card.title}.`,
        'card',
        playerId
      );
    }
  }

  const prop = snap.properties[tileId];
  if (!prop.ownerId) {
    return {
      ...snap,
      pendingTileId: tileId,
      phase: 'buy_decision',
      buyQuizDiscount: 0,
      quizAttemptedForPhase: false,
    };
  }
  if (prop.ownerId === playerId) return done(`${player.name} visita su propiedad ${tile.name}.`);
  if (prop.mortgaged) return done(`${tile.name} está hipotecada: no hay alquiler.`);
  const rent = calculateRent(tile, snap.properties, snap.dice[0] + snap.dice[1], options);
  return charge(snap, playerId, rent, `Alquiler de ${tile.name} a ${byId(snap, prop.ownerId)?.name}`, {
    creditorId: prop.ownerId,
    offerQuiz: true,
  });
}

// ------------------------------------------------------------ pagos y deudas

function charge(
  snap: GameSnapshot,
  playerId: string,
  amount: number,
  concept: string,
  options: { creditorId?: string; toPool?: boolean; payEach?: boolean; offerQuiz?: boolean } = {}
): GameSnapshot {
  if (amount <= 0) return finishAction(snap);
  const player = byId(snap, playerId)!;
  const next: GameSnapshot = {
    ...snap,
    phase: 'debt',
    // Los pagos sin reto (reparto, fianza) se marcan como ya intentados
    quizAttemptedForPhase: !options.offerQuiz,
    debt: {
      debtorId: playerId,
      creditorId: options.creditorId ?? null,
      amount,
      concept,
      sendToPool: options.toPool,
      payEach: options.payEach,
    },
  };
  const mayAnswerQuiz = Boolean(options.offerQuiz) && !player.isBot && snap.settings.quizEnabled;
  if (player.money >= amount) return mayAnswerQuiz ? next : payDebt(next);
  return log(next, `${player.name} debe reunir ${formatMoney(amount)} (${concept}).`, 'alert', playerId);
}

export function payDebt(snap: GameSnapshot): GameSnapshot {
  const { debt } = snap;
  if (!debt || snap.phase !== 'debt' || snap.quiz) return snap;
  const debtor = byId(snap, debt.debtorId);
  if (!debtor || debtor.money < debt.amount) return snap;

  playSound('Pay');
  let next: GameSnapshot = { ...addMoney(snap, debtor.id, -debt.amount), debt: null };
  if (debt.payEach) next = shareAmongOthers(next, debtor.id, debt.amount);
  else if (debt.creditorId) next = addMoney(next, debt.creditorId, debt.amount);
  else if (debt.sendToPool && snap.settings.freeParkingPool) {
    next = { ...next, poolMoney: next.poolMoney + debt.amount };
  }
  next = log(next, `${debtor.name} pagó ${formatMoney(debt.amount)}: ${debt.concept}.`, 'money', debtor.id);
  if (snap.resumeMove) {
    return { ...startMove(next, debtor.id, snap.resumeMove), quizAttemptedForPhase: false };
  }
  return finishAction(next);
}

function shareAmongOthers(snap: GameSnapshot, payerId: string, amount: number): GameSnapshot {
  const others = getActivePlayers(snap.players).filter((p) => p.id !== payerId);
  return others.reduce((s, p) => addMoney(s, p.id, Math.floor(amount / others.length)), snap);
}

export function goBankrupt(snap: GameSnapshot): GameSnapshot {
  if (!snap.debt || snap.phase !== 'debt') return snap;
  const { debtorId, creditorId, payEach } = snap.debt;
  const debtor = byId(snap, debtorId);
  if (!debtor) return snap;

  // Las mejoras se liquidan al 50 %; el efectivo y las propiedades van al acreedor
  let cash = debtor.money;
  const properties = { ...snap.properties };
  for (const tile of BOARD_TILES) {
    const prop = properties[tile.id];
    if (prop?.ownerId !== debtorId) continue;
    cash += prop.houses * Math.floor((tile.houseCost ?? 0) / 2);
    properties[tile.id] = { ownerId: creditorId, houses: 0, mortgaged: creditorId ? prop.mortgaged : false };
  }
  const cards = debtor.getOutOfJailCards;

  playSound('Bankrupt');
  let next: GameSnapshot = patchPlayer({ ...snap, properties, debt: null, quiz: null, resumeMove: null }, debtorId, () => ({
    money: 0,
    bankrupt: true,
    inJail: false,
    getOutOfJailCards: 0,
  }));
  if (creditorId) {
    next = patchPlayer(next, creditorId, (p) => ({
      money: p.money + cash,
      getOutOfJailCards: p.getOutOfJailCards + cards,
    }));
  } else {
    if (payEach) next = shareAmongOthers(next, debtorId, cash);
    next = returnJailCards(next, cards);
  }
  const heir = creditorId ? `Sus activos pasan a ${byId(snap, creditorId)?.name}.` : 'Sus activos vuelven al banco.';
  next = log(next, `${debtor.name} entró en bancarrota. ${heir}`, 'alert', debtorId);

  const active = getActivePlayers(next.players);
  if (active.length === 1) {
    return finishGame(next, active[0], `¡${active[0].name} es el único operador solvente y gana la partida!`);
  }
  return nextTurn(next);
}

function finishGame(snap: GameSnapshot, winner: Player, message: string): GameSnapshot {
  playSound('Victory');
  return log({ ...snap, screen: 'gameover', phase: 'post_roll', winnerId: winner.id }, message, 'win', winner.id);
}

function nextTurn(snap: GameSnapshot): GameSnapshot {
  const index = findNextActivePlayerIndex(snap.players, snap.currentPlayerIndex);
  const round = snap.round + (index <= snap.currentPlayerIndex ? 1 : 0);
  const { roundLimit } = snap.settings;
  if (roundLimit > 0 && round > roundLimit) {
    const [winner] = getActivePlayers(snap.players).sort(
      (a, b) =>
        calculateNetWorth(b, snap.properties) - calculateNetWorth(a, snap.properties) || b.money - a.money
    );
    return finishGame(snap, winner, `Fin de las ${roundLimit} rondas: ${winner.name} gana con el mayor patrimonio.`);
  }
  return {
    ...snap,
    currentPlayerIndex: index,
    round,
    turnNumber: snap.turnNumber + 1,
    doublesCount: 0,
    hasRolledThisTurn: false,
    buyQuizDiscount: 0,
    quizAttemptedForPhase: false,
    phase: 'pre_roll',
  };
}

export const endTurn = (snap: GameSnapshot): GameSnapshot =>
  snap.screen === 'playing' && snap.phase === 'post_roll' ? nextTurn(snap) : snap;

// --------------------------------------------------------- compra y subasta

export function buyProperty(snap: GameSnapshot): GameSnapshot {
  if (snap.phase !== 'buy_decision' || snap.pendingTileId === null || snap.quiz) return snap;
  const tile = BOARD_TILES[snap.pendingTileId];
  const p = current(snap);
  const price = applyQuizDiscount(tile.price ?? 0, snap.buyQuizDiscount);
  if (p.money < price) return snap;
  playSound('Buy');
  let next = patchProperty(addMoney(snap, p.id, -price), tile.id, { ownerId: p.id, houses: 0, mortgaged: false });
  const note = snap.buyQuizDiscount > 0 ? ` (reto: −${Math.round(snap.buyQuizDiscount * 100)} %)` : '';
  next = log(next, `${p.name} compró ${tile.name} por ${formatMoney(price)}${note}.`, 'money', p.id);
  return finishAction({ ...next, pendingTileId: null, buyQuizDiscount: 0 });
}

export function startAuction(snap: GameSnapshot): GameSnapshot {
  if (snap.phase !== 'buy_decision' || snap.pendingTileId === null || snap.quiz) return snap;
  const tileId = snap.pendingTileId;
  // Empieza pujando quien ha caído en la casilla
  const order = snap.players.map((_, i) => snap.players[(snap.currentPlayerIndex + i) % snap.players.length]);
  return log(
    {
      ...snap,
      auction: {
        tileId,
        highestBid: 0,
        highestBidderId: null,
        activeBidderIds: getActivePlayers(order).map((p) => p.id),
        currentBidderIndex: 0,
        passedIds: [],
      },
      pendingTileId: null,
      buyQuizDiscount: 0,
      quizAttemptedForPhase: false,
      phase: 'auction',
    },
    `¡Subasta abierta por ${BOARD_TILES[tileId].name}!`
  );
}

function closeAuction(snap: GameSnapshot): GameSnapshot {
  const { tileId, highestBidderId, highestBid } = snap.auction!;
  const tile = BOARD_TILES[tileId];
  let next: GameSnapshot = { ...snap, auction: null };
  if (!highestBidderId) return finishAction(log(next, `Nadie pujó por ${tile.name}. Sigue libre.`));
  playSound('Buy');
  next = patchProperty(addMoney(next, highestBidderId, -highestBid), tileId, {
    ownerId: highestBidderId,
    houses: 0,
    mortgaged: false,
  });
  return finishAction(
    log(
      next,
      `${byId(snap, highestBidderId)?.name} ganó la subasta de ${tile.name} por ${formatMoney(highestBid)}.`,
      'money',
      highestBidderId
    )
  );
}

export function auctionBid(snap: GameSnapshot, amount: number): GameSnapshot {
  const { auction } = snap;
  if (!auction || snap.phase !== 'auction') return snap;
  const bidder = byId(snap, auction.activeBidderIds[auction.currentBidderIndex]);
  if (!bidder || !Number.isInteger(amount) || amount <= auction.highestBid || bidder.money < amount) return snap;
  const next = log(
    {
      ...snap,
      auction: {
        ...auction,
        highestBid: amount,
        highestBidderId: bidder.id,
        currentBidderIndex: (auction.currentBidderIndex + 1) % auction.activeBidderIds.length,
      },
    },
    `${bidder.name} puja ${formatMoney(amount)}.`,
    'info',
    bidder.id
  );
  return auction.activeBidderIds.length === 1 ? closeAuction(next) : next;
}

export function auctionPass(snap: GameSnapshot): GameSnapshot {
  const { auction } = snap;
  if (!auction || snap.phase !== 'auction') return snap;
  const passer = auction.activeBidderIds[auction.currentBidderIndex];
  const remaining = auction.activeBidderIds.filter((id) => id !== passer);
  if (remaining.length === 0 || (remaining.length === 1 && auction.highestBidderId === remaining[0])) {
    return closeAuction(snap);
  }
  return {
    ...snap,
    auction: {
      ...auction,
      activeBidderIds: remaining,
      currentBidderIndex: auction.currentBidderIndex % remaining.length,
      passedIds: [...auction.passedIds, passer],
    },
  };
}

// -------------------------------------------------------------- cuarentena

export function payJailBail(snap: GameSnapshot): GameSnapshot {
  const p = current(snap);
  if (snap.phase !== 'pre_roll' || !p.inJail || p.money < JAIL_BAIL) return snap;
  playSound('Pay');
  const next = patchPlayer(snap, p.id, () => ({ money: p.money - JAIL_BAIL, inJail: false, jailTurns: 0 }));
  return log(
    { ...next, poolMoney: snap.poolMoney + (snap.settings.freeParkingPool ? JAIL_BAIL : 0) },
    `${p.name} pagó ${formatMoney(JAIL_BAIL)} y salió de Cuarentena.`,
    'jail',
    p.id
  );
}

export function useJailCard(snap: GameSnapshot): GameSnapshot {
  const p = current(snap);
  if (snap.phase !== 'pre_roll' || !p.inJail || p.getOutOfJailCards <= 0) return snap;
  playSound('Cash');
  const next = patchPlayer(snap, p.id, () => ({
    getOutOfJailCards: p.getOutOfJailCards - 1,
    inJail: false,
    jailTurns: 0,
  }));
  return log(returnJailCards(next, 1), `${p.name} usó Exploit 0-Day y salió gratis de Cuarentena.`, 'jail', p.id);
}

// ------------------------------------------------- propiedades e intercambios

const canManage = (snap: GameSnapshot) =>
  snap.screen === 'playing' && ['pre_roll', 'post_roll', 'debt', 'buy_decision'].includes(snap.phase);

export function buildHouse(snap: GameSnapshot, tileId: number): GameSnapshot {
  const p = current(snap);
  const tile = BOARD_TILES[tileId];
  if (!canManage(snap) || !canBuildHouse(p, tileId, snap.properties).allowed) return snap;
  playSound('Build');
  const houses = snap.properties[tileId].houses + 1;
  const next = patchProperty(addMoney(snap, p.id, -tile.houseCost!), tileId, { houses });
  return log(
    next,
    `${p.name} instaló ${houses === 5 ? 'un Búnker' : `el Nodo ${houses}`} en ${tile.name}.`,
    'money',
    p.id
  );
}

export function sellHouse(snap: GameSnapshot, tileId: number): GameSnapshot {
  const p = current(snap);
  const tile = BOARD_TILES[tileId];
  if (!canManage(snap) || !canSellHouse(p.id, tileId, snap.properties).allowed) return snap;
  playSound('Cash');
  const refund = Math.floor((tile.houseCost ?? 0) / 2);
  const next = patchProperty(addMoney(snap, p.id, refund), tileId, { houses: snap.properties[tileId].houses - 1 });
  return log(next, `${p.name} vendió una mejora en ${tile.name} (+${formatMoney(refund)}).`, 'money', p.id);
}

export function mortgage(snap: GameSnapshot, tileId: number): GameSnapshot {
  const p = current(snap);
  if (!canManage(snap) || !canMortgage(p.id, tileId, snap.properties).allowed) return snap;
  playSound('Cash');
  const value = getMortgageValue(BOARD_TILES[tileId]);
  const next = patchProperty(addMoney(snap, p.id, value), tileId, { mortgaged: true });
  return log(next, `${p.name} hipotecó ${BOARD_TILES[tileId].name} (+${formatMoney(value)}).`, 'money', p.id);
}

export function unmortgage(snap: GameSnapshot, tileId: number): GameSnapshot {
  const p = current(snap);
  if (!canManage(snap) || !canUnmortgage(p, tileId, snap.properties).allowed) return snap;
  playSound('Pay');
  const cost = getUnmortgageCost(BOARD_TILES[tileId]);
  const next = patchProperty(addMoney(snap, p.id, -cost), tileId, { mortgaged: false });
  return log(next, `${p.name} deshipotecó ${BOARD_TILES[tileId].name} (−${formatMoney(cost)}).`, 'money', p.id);
}

export function executeTrade(snap: GameSnapshot, offer: TradeOffer): GameSnapshot {
  if (snap.phase !== 'pre_roll' && snap.phase !== 'post_roll') return snap;
  if (offer.fromId !== current(snap).id || getTradeProblem(offer, snap.players, snap.properties)) return snap;
  playSound('Buy');
  let next = snap;
  for (const id of offer.offerProperties) next = patchProperty(next, id, { ownerId: offer.toId });
  for (const id of offer.requestProperties) next = patchProperty(next, id, { ownerId: offer.fromId });
  const money = offer.requestMoney - offer.offerMoney;
  const cards = offer.requestJailCards - offer.offerJailCards;
  next = patchPlayer(next, offer.fromId, (p) => ({
    money: p.money + money,
    getOutOfJailCards: p.getOutOfJailCards + cards,
  }));
  next = patchPlayer(next, offer.toId, (p) => ({
    money: p.money - money,
    getOutOfJailCards: p.getOutOfJailCards - cards,
  }));
  return log(
    next,
    `${byId(snap, offer.fromId)?.name} y ${byId(snap, offer.toId)?.name} cerraron un trato: ${describeTrade(offer)}.`,
    'trade',
    offer.fromId
  );
}

export function describeSide(properties: number[], money: number, cards: number): string {
  const parts = properties.map((id) => BOARD_TILES[id].name);
  if (money > 0) parts.push(formatMoney(money));
  if (cards > 0) parts.push('carta Exploit 0-Day');
  return parts.join(' + ') || 'nada';
}

const describeTrade = (o: TradeOffer) =>
  `${describeSide(o.offerProperties, o.offerMoney, o.offerJailCards)} por ${describeSide(o.requestProperties, o.requestMoney, o.requestJailCards)}`;

// ------------------------------------------------------------------- retos

export function startQuiz(snap: GameSnapshot, context: QuizContext, rng: Rng = Math.random): GameSnapshot {
  const phase = context === 'buy' ? 'buy_decision' : 'debt';
  if (!snap.settings.quizEnabled || snap.phase !== phase || snap.quizAttemptedForPhase || snap.quiz) return snap;
  const tier = snap.settings.educationDifficulty;
  const tierIds = QUIZ_QUESTIONS.filter((q) => q.difficulty === tier).map((q) => q.id);
  // Agotadas las del nivel, se empieza otra vuelta completa
  const used = tierIds.every((id) => snap.usedQuestionIds.includes(id))
    ? snap.usedQuestionIds.filter((id) => !tierIds.includes(id))
    : snap.usedQuestionIds;
  const question = pickQuizQuestion(tier, used, rng);
  return {
    ...snap,
    usedQuestionIds: [...used, question.id],
    quizAttemptedForPhase: true,
    quiz: {
      questionId: question.id,
      playerId: current(snap).id,
      context,
      subjectLabel: context === 'buy' ? BOARD_TILES[snap.pendingTileId!].name : snap.debt!.concept,
      order: shuffleIds(['0', '1', '2', '3'], rng).map(Number),
      selected: null,
    },
  };
}

export function answerQuiz(snap: GameSnapshot, optionIndex: number): GameSnapshot {
  const { quiz } = snap;
  const question = quiz && QUIZ_QUESTIONS.find((q) => q.id === quiz.questionId);
  if (!quiz || !question || quiz.selected !== null) return snap;
  const correct = optionIndex === question.correctIndex;
  playSound(correct ? 'Cash' : 'Pay');
  const stats = snap.quizStats;
  let next: GameSnapshot = {
    ...snap,
    quiz: { ...quiz, selected: optionIndex },
    quizStats: {
      total: stats.total + 1,
      correct: stats.correct + (correct ? 1 : 0),
      wrong: stats.wrong + (correct ? 0 : 1),
      history: [
        ...stats.history,
        { questionId: question.id, topic: question.topic, correct, context: quiz.context, playerId: quiz.playerId },
      ],
    },
  };
  if (!correct) return log(next, `Reto fallado (${question.topic}): sin descuento.`);
  if (quiz.context === 'buy') {
    next = { ...next, buyQuizDiscount: BUY_QUIZ_DISCOUNT_RATE };
    return log(next, `Reto acertado (${question.topic}): −20 % en la compra.`);
  }
  const amount = applyQuizDiscount(snap.debt!.amount, DEBT_QUIZ_DISCOUNT_RATE);
  next = { ...next, debt: { ...snap.debt!, amount } };
  return log(next, `Reto acertado (${question.topic}): el pago baja a ${formatMoney(amount)}.`);
}

export const closeQuiz = (snap: GameSnapshot): GameSnapshot =>
  snap.quiz && snap.quiz.selected !== null ? { ...snap, quiz: null } : snap;

// ------------------------------------------------------------ jugadores CPU

/** Jugador CPU al que le toca actuar ahora, si lo hay. */
export function getActingBot(snap: GameSnapshot): Player | null {
  if (snap.screen !== 'playing' || snap.phase === 'moving') return null;
  const id =
    snap.phase === 'auction' && snap.auction
      ? snap.auction.activeBidderIds[snap.auction.currentBidderIndex]
      : current(snap).id;
  const p = byId(snap, id);
  return p?.isBot && !p.bankrupt ? p : null;
}

/** Reúne dinero hipotecando y vendiendo mejoras hasta cubrir la deuda o quedarse sin nada. */
function raiseMoney(snap: GameSnapshot, needed: number): GameSnapshot {
  let next = snap;
  while (current(next).money < needed) {
    const p = current(next);
    const owned = BOARD_TILES.filter((t) => next.properties[t.id]?.ownerId === p.id).sort(
      (a, b) => (a.price ?? 0) - (b.price ?? 0)
    );
    const toMortgage = owned.find((t) => canMortgage(p.id, t.id, next.properties).allowed);
    const toSell = owned.find((t) => canSellHouse(p.id, t.id, next.properties).allowed);
    if (toMortgage) next = mortgage(next, toMortgage.id);
    else if (toSell) next = sellHouse(next, toSell.id);
    else break;
  }
  return next;
}

/** Oferta en metálico a otra CPU por la pieza que completa un grupo propio. */
function findBotTrade(snap: GameSnapshot, bot: Player): TradeOffer | null {
  for (const ids of Object.values(GROUP_TILES)) {
    const missing = ids.filter((id) => snap.properties[id].ownerId !== bot.id);
    if (missing.length !== 1) continue;
    const owner = byId(snap, snap.properties[missing[0]].ownerId ?? '');
    if (!owner?.isBot || owner.bankrupt) continue;
    const price = BOARD_TILES[missing[0]].price ?? 0;
    const max = Math.min(bot.money - 260, Math.round(price * 2.5));
    for (let offerMoney = price; offerMoney <= max; offerMoney += 20) {
      const offer: TradeOffer = {
        fromId: bot.id,
        toId: owner.id,
        offerMoney,
        requestMoney: 0,
        offerProperties: [],
        requestProperties: missing,
        offerJailCards: 0,
        requestJailCards: 0,
      };
      if (evaluateTradeOffer(offer, snap.players, snap.properties).accept) return offer;
    }
  }
  return null;
}

function botEndTurn(snap: GameSnapshot): GameSnapshot {
  let next = snap;
  const botId = current(snap).id;
  const trade = findBotTrade(next, current(next));
  if (trade) next = executeTrade(next, trade);
  for (const tile of BOARD_TILES) {
    const prop = next.properties[tile.id];
    if (prop?.ownerId === botId && prop.mortgaged && current(next).money >= getUnmortgageCost(tile) + 330) {
      next = unmortgage(next, tile.id);
    }
  }
  for (let i = 0; i < 6; i++) {
    const money = current(next).money;
    const target = BOARD_TILES.filter(
      (t) => money >= (t.houseCost ?? Infinity) + 240 && canBuildHouse(current(next), t.id, next.properties).allowed
    ).pop();
    if (!target) break;
    next = buildHouse(next, target.id);
  }
  return endTurn(next);
}

/** Una decisión de la CPU. La interfaz las separa en el tiempo. */
export function botStep(snap: GameSnapshot, rng: Rng = Math.random): GameSnapshot {
  const bot = getActingBot(snap);
  if (!bot) return snap;
  switch (snap.phase) {
    case 'auction': {
      const { tileId, highestBid } = snap.auction!;
      const max = getBotMaxAuctionBid(bot, tileId, snap.properties);
      const bid = highestBid + (max - highestBid > 100 ? 30 : 10);
      return bid <= max ? auctionBid(snap, bid) : auctionPass(snap);
    }
    case 'pre_roll': {
      let next = snap;
      if (bot.inJail && bot.getOutOfJailCards > 0) next = useJailCard(next);
      else if (bot.inJail && bot.money >= 330 && bot.jailTurns >= 1) next = payJailBail(next);
      return rollRandomDice(next, rng);
    }
    case 'buy_decision':
      return shouldBotBuyProperty(bot, snap.pendingTileId!, snap.properties) ? buyProperty(snap) : startAuction(snap);
    case 'card_reveal':
      return confirmCard(snap);
    case 'debt': {
      const next = raiseMoney(snap, snap.debt!.amount);
      return current(next).money >= snap.debt!.amount ? payDebt(next) : goBankrupt(next);
    }
    case 'post_roll':
      return botEndTurn(snap);
    default:
      return snap;
  }
}

// --------------------------------------------------------- partida guardada

/** Comprueba que un estado recuperado del navegador es coherente antes de usarlo. */
export function isValidSnapshot(value: unknown): value is GameSnapshot {
  const s = value as GameSnapshot;
  if (!s || typeof s !== 'object' || s.version !== SAVE_VERSION || s.screen !== 'playing') return false;
  if (!Array.isArray(s.players) || s.players.length < 2 || s.players.length > 6) return false;
  const ids = new Set(s.players.map((p) => p?.id));
  const isInt = Number.isInteger;
  const okPlayers = s.players.every(
    (p) =>
      p &&
      typeof p.name === 'string' &&
      typeof p.isBot === 'boolean' &&
      isInt(p.money) &&
      isInt(p.position) &&
      p.position >= 0 &&
      p.position < 40 &&
      isInt(p.getOutOfJailCards)
  );
  const cur = s.players[s.currentPlayerIndex];
  const okProps = BOARD_TILES.filter(isOwnableTile).every((t) => {
    const p = s.properties?.[t.id];
    return p && (p.ownerId === null || ids.has(p.ownerId)) && isInt(p.houses) && p.houses >= 0 && p.houses <= 5;
  });
  const okDecks = [s.incidentDeck, s.auditDeck].every(
    (d) => Array.isArray(d) && d.length > 0 && d.every((id) => ALL_CARDS_BY_ID[id])
  );
  const okRest =
    Array.isArray(s.dice) &&
    Array.isArray(s.logs) &&
    Array.isArray(s.usedQuestionIds) &&
    Array.isArray(s.quizStats?.history) &&
    isInt(s.settings?.roundLimit) &&
    isInt(s.round) &&
    (!s.quiz || QUIZ_QUESTIONS.some((q) => q.id === s.quiz!.questionId));
  if (ids.size !== s.players.length || !okPlayers || !cur || cur.bankrupt || !okProps || !okDecks || !okRest) {
    return false;
  }
  switch (s.phase) {
    case 'pre_roll':
    case 'post_roll':
      return true;
    case 'moving':
      return Boolean(s.move && s.move.remaining && ids.has(s.move.playerId));
    case 'buy_decision':
      return s.pendingTileId !== null && isOwnableTile(BOARD_TILES[s.pendingTileId]);
    case 'auction':
      return Boolean(s.auction && ids.has(s.auction.activeBidderIds?.[s.auction.currentBidderIndex]));
    case 'card_reveal':
      return Boolean(s.drawnCard && ALL_CARDS_BY_ID[s.drawnCard.card?.id] && ids.has(s.drawnCard.playerId));
    case 'debt':
      return Boolean(s.debt && ids.has(s.debt.debtorId) && isInt(s.debt.amount));
    default:
      return false;
  }
}
