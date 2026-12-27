import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_CARDS_BY_ID,
  AUDIT_CARDS,
  BACKBONE_IDS,
  BOARD_TILES,
  GO_SALARY,
  INCIDENT_CARDS,
  JAIL_BAIL,
  MAX_DOUBLES,
  MAX_JAIL_TURNS,
  PLAYER_COLORS,
  SERVICE_IDS,
  TOKEN_OPTIONS,
} from './game/boardData';
import { soundEngine } from './game/audio';
import {
  applyQuizDiscount,
  BUY_QUIZ_DISCOUNT_RATE,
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
  findNearestTile,
  findNextActivePlayerIndex,
  formatMoney,
  getActivePlayers,
  getBotMaxAuctionBid,
  getMortgageValue,
  getUnmortgageCost,
  isOwnableTile,
  movePlayerSteps,
  pickQuizQuestion,
  shouldBotBuyProperty,
  shuffleIds,
} from './game/rules';
import { clearSavedGame, loadSavedGame, SAVE_VERSION, saveGameState } from './game/storage';
import {
  AuctionState,
  CardDeckType,
  GameCard,
  GameSettings,
  GameSnapshot,
  LogEntry,
  PendingDebt,
  Player,
  PlayerSetupConfig,
  QuizQuestion,
  TradeOffer,
} from './game/types';
import { Board } from './components/Board';
import { HudPanel } from './components/HudPanel';
import { SetupModal } from './components/SetupModal';
import { TitleDeedModal } from './components/TitleDeedModal';
import {
  AuctionModal,
  BuyPropertyModal,
  CardRevealModal,
  DebtModal,
  VictoryModal,
} from './components/ActionModals';
import { ManageModal } from './components/ManageModal';
import { TradeModal } from './components/TradeModal';
import { GlossaryModal } from './components/GlossaryModal';
import { QuizModal } from './components/QuizModal';

function makeDefaultSettings(): GameSettings {
  return { freeParkingPool: true, quizEnabled: true, educationDifficulty: 'basico' };
}

function makeDefaultSetupConfigs(): PlayerSetupConfig[] {
  return [
    { id: 'p1', name: 'Ana', isBot: false, token: TOKEN_OPTIONS[0].id, color: PLAYER_COLORS[0] },
    { id: 'p2', name: 'Carlos (IA)', isBot: true, token: TOKEN_OPTIONS[1].id, color: PLAYER_COLORS[1] },
    { id: 'p3', name: 'Elena (IA)', isBot: true, token: TOKEN_OPTIONS[2].id, color: PLAYER_COLORS[2] },
    { id: 'p4', name: 'Marcos (IA)', isBot: true, token: TOKEN_OPTIONS[3].id, color: PLAYER_COLORS[3] },
  ];
}

function createFreshSnapshot(
  configs: PlayerSetupConfig[],
  settings: GameSettings,
  screen: GameSnapshot['screen'] = 'playing'
): GameSnapshot {
  return {
    version: SAVE_VERSION,
    screen,
    settings,
    players: createInitialPlayers(configs),
    properties: createInitialProperties(),
    currentPlayerIndex: 0,
    turnNumber: 1,
    phase: 'pre_roll',
    dice: [3, 4],
    doublesCount: 0,
    hasRolledThisTurn: false,
    poolMoney: 0,
    incidentDeck: shuffleIds(INCIDENT_CARDS.map((c) => c.id)),
    auditDeck: shuffleIds(AUDIT_CARDS.map((c) => c.id)),
    drawnCard: null,
    pendingTileId: null,
    auction: null,
    debt: null,
    logs: [
      {
        id: 1,
        turn: 1,
        message: 'Partida iniciada. ¡Buena suerte dominando la red!',
        kind: 'info',
      },
    ],
    winnerId: null,
    nextLogId: 2,
    quizStats: createEmptyQuizStats(),
    usedQuestionIds: [],
    buyQuizDiscount: 0,
    quizAttemptedForPhase: false,
  };
}

function appendLog(
  snap: GameSnapshot,
  message: string,
  kind: LogEntry['kind'] = 'info',
  playerId?: string
): GameSnapshot {
  const entry: LogEntry = {
    id: snap.nextLogId,
    turn: snap.turnNumber,
    message,
    kind,
    playerId,
  };
  return {
    ...snap,
    nextLogId: snap.nextLogId + 1,
    logs: [...snap.logs.slice(-49), entry],
  };
}

function drawCardFromDeck(
  snap: GameSnapshot,
  deckType: CardDeckType
): { nextSnap: GameSnapshot; card: GameCard } {
  const key = deckType === 'incident' ? 'incidentDeck' : 'auditDeck';
  const source = deckType === 'incident' ? INCIDENT_CARDS : AUDIT_CARDS;
  let deck = [...snap[key]];
  if (deck.length === 0) {
    deck = shuffleIds(source.map((c) => c.id));
  }
  const cardId = deck.shift()!;
  const card = ALL_CARDS_BY_ID[cardId];
  // Recycle non-jail-free cards to the bottom
  if (card.effect.kind !== 'jail_free') {
    deck.push(cardId);
  }
  return {
    nextSnap: { ...snap, [key]: deck },
    card,
  };
}

function sendPlayerToJail(snap: GameSnapshot, playerId: string, reason: string): GameSnapshot {
  const players = snap.players.map((p) =>
    p.id === playerId ? { ...p, position: 10, inJail: true, jailTurns: 0 } : p
  );
  const player = snap.players.find((p) => p.id === playerId);
  let next: GameSnapshot = {
    ...snap,
    players,
    doublesCount: 0,
    hasRolledThisTurn: true,
    phase: 'post_roll',
    pendingTileId: null,
    drawnCard: null,
  };
  next = appendLog(next, `${player?.name ?? 'Jugador'}: ${reason}`, 'jail', playerId);
  soundEngine.playJailAlarm();
  return next;
}

function chargePlayer(
  snap: GameSnapshot,
  playerId: string,
  amount: number,
  reason: string,
  creditorId: string | null = null,
  sendToPool = false,
  allowHumanQuizPrompt = false
): GameSnapshot {
  if (amount <= 0) return { ...snap, phase: 'post_roll', quizAttemptedForPhase: false };
  const player = snap.players.find((p) => p.id === playerId);
  if (!player) return snap;

  // Offer human players an optional quiz to reduce owed rent, taxes, or card penalties by 25%
  if (
    allowHumanQuizPrompt &&
    !player.isBot &&
    snap.settings.quizEnabled &&
    !snap.quizAttemptedForPhase
  ) {
    const debt: PendingDebt = { debtorId: playerId, creditorId, amount, reason, sendToPool };
    return { ...snap, debt, phase: 'debt', quizAttemptedForPhase: false };
  }

  if (player.money >= amount) {
    const players = snap.players.map((p) => {
      if (p.id === playerId) return { ...p, money: p.money - amount };
      if (creditorId && p.id === creditorId) return { ...p, money: p.money + amount };
      return p;
    });
    const poolMoney =
      !creditorId && sendToPool && snap.settings.freeParkingPool
        ? snap.poolMoney + amount
        : snap.poolMoney;
    soundEngine.playPay();
    let next: GameSnapshot = {
      ...snap,
      players,
      poolMoney,
      debt: null,
      phase: 'post_roll',
      quizAttemptedForPhase: false,
    };
    next = appendLog(next, reason, 'money', playerId);
    return next;
  }

  // Player cannot pay immediately -> enter debt resolution
  const debt: PendingDebt = { debtorId: playerId, creditorId, amount, reason, sendToPool };
  let next: GameSnapshot = { ...snap, debt, phase: 'debt' };
  next = appendLog(next, `${player.name} debe reunir ${formatMoney(amount)}.`, 'alert', playerId);
  return next;
}

function resolveLanding(
  snap: GameSnapshot,
  playerId: string,
  tileId: number,
  diceTotal: number,
  options?: { doubleBackbone?: boolean; forceService10x?: boolean }
): GameSnapshot {
  const tile = BOARD_TILES[tileId];
  const player = snap.players.find((p) => p.id === playerId);
  if (!tile || !player) return snap;

  if (tile.type === 'go') {
    const next = appendLog(snap, `${player.name} cayó en SALIDA (ROOT).`, 'info', playerId);
    return { ...next, phase: 'post_roll' };
  }

  if (tile.type === 'jail') {
    const next = appendLog(
      snap,
      `${player.name} está solo de visita en Cuarentena.`,
      'info',
      playerId
    );
    return { ...next, phase: 'post_roll' };
  }

  if (tile.type === 'parking') {
    if (snap.settings.freeParkingPool && snap.poolMoney > 0) {
      const bonus = snap.poolMoney;
      const players = snap.players.map((p) =>
        p.id === playerId ? { ...p, money: p.money + bonus } : p
      );
      soundEngine.playCash();
      let next: GameSnapshot = { ...snap, players, poolMoney: 0, phase: 'post_roll' };
      next = appendLog(
        next,
        `${player.name} cobró el bote Zero-Day Pool: +${formatMoney(bonus)}.`,
        'money',
        playerId
      );
      return next;
    }
    const next = appendLog(snap, `${player.name} descansa en Zero-Day Pool.`, 'info', playerId);
    return { ...next, phase: 'post_roll' };
  }

  if (tile.type === 'go_to_jail') {
    return sendPlayerToJail(snap, playerId, '¡Baneado! Va directo a Cuarentena.');
  }

  if (tile.type === 'tax' && tile.taxAmount) {
    return chargePlayer(
      snap,
      playerId,
      tile.taxAmount,
      `${player.name} pagó ${formatMoney(tile.taxAmount)} en ${tile.name}.`,
      null,
      true,
      true
    );
  }

  if (tile.type === 'incident' || tile.type === 'audit') {
    const { nextSnap, card } = drawCardFromDeck(snap, tile.type);
    soundEngine.playCard();
    let updated: GameSnapshot = {
      ...nextSnap,
      drawnCard: { card, playerId },
      phase: 'card_reveal',
    };
    updated = appendLog(
      updated,
      `${player.name} robó ${tile.type === 'incident' ? 'INCIDENTE' : 'AUDITORÍA'}: ${card.title}.`,
      'card',
      playerId
    );
    return updated;
  }

  if (isOwnableTile(tile)) {
    const prop = snap.properties[tile.id];
    if (!prop?.ownerId) {
      return {
        ...snap,
        pendingTileId: tile.id,
        phase: 'buy_decision',
        buyQuizDiscount: 0,
        quizAttemptedForPhase: false,
      };
    }
    if (prop.ownerId === playerId) {
      const next = appendLog(snap, `${player.name} visita su propiedad ${tile.name}.`, 'info', playerId);
      return { ...next, phase: 'post_roll' };
    }
    if (prop.mortgaged) {
      const next = appendLog(
        snap,
        `${tile.name} está hipotecada: no hay alquiler.`,
        'info',
        playerId
      );
      return { ...next, phase: 'post_roll' };
    }
    const owner = snap.players.find((p) => p.id === prop.ownerId);
    const rent = calculateRent(tile, snap.properties, diceTotal, options);
    return chargePlayer(
      snap,
      playerId,
      rent,
      `${player.name} pagó ${formatMoney(rent)} de alquiler a ${owner?.name ?? 'otro jugador'} (${tile.name}).`,
      prop.ownerId,
      false,
      true
    );
  }

  return { ...snap, phase: 'post_roll' };
}

function liquidateForBot(snap: GameSnapshot, botId: string, needed: number): GameSnapshot {
  let next = snap;
  let bot = next.players.find((p) => p.id === botId);
  if (!bot) return next;

  // 1) Mortgage unimproved properties lowest price first
  const ownedTiles = BOARD_TILES.filter((t) => next.properties[t.id]?.ownerId === botId).sort(
    (a, b) => (a.price ?? 0) - (b.price ?? 0)
  );

  for (const tile of ownedTiles) {
    if (bot.money >= needed) break;
    if (canMortgage(botId, tile.id, next.properties).allowed) {
      const val = getMortgageValue(tile);
      next = {
        ...next,
        players: next.players.map((p) => (p.id === botId ? { ...p, money: p.money + val } : p)),
        properties: {
          ...next.properties,
          [tile.id]: { ...next.properties[tile.id], mortgaged: true },
        },
      };
      next = appendLog(next, `${bot.name} hipotecó ${tile.shortName} (+${formatMoney(val)}).`, 'money', botId);
      bot = next.players.find((p) => p.id === botId)!;
    }
  }

  // 2) Sell houses evenly if still short
  let guard = 0;
  while (bot.money < needed && guard < 40) {
    guard += 1;
    const sellable = BOARD_TILES.find(
      (t) => next.properties[t.id]?.ownerId === botId && canSellHouse(botId, t.id, next.properties).allowed
    );
    if (!sellable || !sellable.houseCost) break;
    const refund = Math.floor(sellable.houseCost / 2);
    next = {
      ...next,
      players: next.players.map((p) => (p.id === botId ? { ...p, money: p.money + refund } : p)),
      properties: {
        ...next.properties,
        [sellable.id]: {
          ...next.properties[sellable.id],
          houses: next.properties[sellable.id].houses - 1,
        },
      },
    };
    next = appendLog(next, `${bot.name} vendió una mejora en ${sellable.shortName} (+${formatMoney(refund)}).`, 'money', botId);
    bot = next.players.find((p) => p.id === botId)!;
  }

  return next;
}

function declareBankruptcy(
  snap: GameSnapshot,
  debtorId: string,
  creditorId: string | null
): GameSnapshot {
  const debtor = snap.players.find((p) => p.id === debtorId);
  if (!debtor) return snap;

  const remainingCash = Math.max(0, debtor.money);
  const properties = { ...snap.properties };
  for (const key of Object.keys(properties)) {
    const id = Number(key);
    if (properties[id]?.ownerId === debtorId) {
      properties[id] = {
        ownerId: creditorId,
        houses: 0,
        mortgaged: creditorId ? properties[id].mortgaged : false,
      };
    }
  }

  const players = snap.players.map((p) => {
    if (p.id === debtorId) {
      return { ...p, money: 0, bankrupt: true, inJail: false, getOutOfJailCards: 0 };
    }
    if (creditorId && p.id === creditorId) {
      return {
        ...p,
        money: p.money + remainingCash,
        getOutOfJailCards: p.getOutOfJailCards + debtor.getOutOfJailCards,
      };
    }
    return p;
  });

  soundEngine.playBankrupt();
  let next: GameSnapshot = {
    ...snap,
    players,
    properties,
    debt: null,
    doublesCount: 0,
    phase: 'post_roll',
  };

  const creditor = creditorId ? players.find((p) => p.id === creditorId) : undefined;
  next = appendLog(
    next,
    `${debtor.name} entró en bancarrota.${creditor ? ` Sus activos pasan a ${creditor.name}.` : ' Sus activos vuelven al banco.'}`,
    'alert',
    debtorId
  );

  // Check victory
  const active = getActivePlayers(players);
  if (active.length === 1) {
    soundEngine.playVictory();
    next = {
      ...next,
      screen: 'gameover',
      winnerId: active[0].id,
    };
    next = appendLog(next, `¡${active[0].name} es el único operador solvente y gana la partida!`, 'win', active[0].id);
  }
  return next;
}

export default function App() {
  const savedSnapshot = useMemo(() => loadSavedGame(), []);
  const shouldAutoStart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [game, setGame] = useState<GameSnapshot>(() => {
    if (shouldAutoStart) {
      return createFreshSnapshot(makeDefaultSetupConfigs(), makeDefaultSettings(), 'playing');
    }
    return createFreshSnapshot(makeDefaultSetupConfigs(), makeDefaultSettings(), 'title');
  });

  const [diceRolling, setDiceRolling] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [inspectTileId, setInspectTileId] = useState<number | null>(null);
  const [showManage, setShowManage] = useState(false);
  const [showTrade, setShowTrade] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    question: QuizQuestion;
    context: 'buy' | 'debt';
    subjectLabel: string;
  } | null>(null);
  const [hasSaved, setHasSaved] = useState(() => Boolean(savedSnapshot && savedSnapshot.screen === 'playing'));

  const moveTimerRef = useRef<number | null>(null);
  const botTimerRef = useRef<number | null>(null);

  const currentPlayer = game.players[game.currentPlayerIndex] ?? game.players[0];

  // Sync body state attribute for accessibility & testability
  useEffect(() => {
    document.body.dataset.state = game.screen;
  }, [game.screen]);

  // Auto-save to localStorage
  useEffect(() => {
    if (game.screen === 'playing') {
      saveGameState(game);
      setHasSaved(true);
    } else if (game.screen === 'gameover') {
      clearSavedGame();
      setHasSaved(false);
    }
  }, [game]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (moveTimerRef.current) window.clearInterval(moveTimerRef.current);
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted(soundEngine.toggleMute());
  }, []);

  // Global keyboard shortcuts (M mute, Escape close secondary modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (e.key === 'Escape') {
        setInspectTileId(null);
        setShowManage(false);
        setShowTrade(false);
        setShowGlossary(false);
        return;
      }
      if (!typing && (e.key === 'm' || e.key === 'M')) {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleMute]);

  const startNewGame = useCallback((configs: PlayerSetupConfig[], settings: GameSettings) => {
    if (moveTimerRef.current) window.clearInterval(moveTimerRef.current);
    if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    clearSavedGame();
    setInspectTileId(null);
    setShowManage(false);
    setShowTrade(false);
    setShowGlossary(false);
    setActiveQuiz(null);
    setHasSaved(false);
    const fresh = createFreshSnapshot(configs, settings, 'playing');
    setGame(fresh);
  }, []);

  const continueSavedGame = useCallback(() => {
    const loaded = loadSavedGame();
    if (!loaded) return;
    setInspectTileId(null);
    setShowManage(false);
    setShowTrade(false);
    setShowGlossary(false);
    setActiveQuiz(null);
    setGame(loaded);
  }, []);

  const returnToSetup = useCallback(() => {
    if (moveTimerRef.current) window.clearInterval(moveTimerRef.current);
    if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    setInspectTileId(null);
    setShowManage(false);
    setShowTrade(false);
    setShowGlossary(false);
    setActiveQuiz(null);
    setHasSaved(Boolean(loadSavedGame()));
    setGame((prev) => ({ ...prev, screen: 'title' }));
  }, []);

  const executeRollDice = useCallback(() => {
    setGame((prev) => {
      if (prev.screen !== 'playing' || prev.phase !== 'pre_roll') return prev;
      return prev;
    });

    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const total = d1 + d2;
    const isDoubles = d1 === d2;

    soundEngine.playDice();
    setDiceRolling(true);
    window.setTimeout(() => setDiceRolling(false), 430);

    setGame((prev) => {
      if (prev.screen !== 'playing' || prev.phase !== 'pre_roll') return prev;
      const p = prev.players[prev.currentPlayerIndex];
      if (!p || p.bankrupt) return prev;

      let next: GameSnapshot = { ...prev, dice: [d1, d2], hasRolledThisTurn: true };
      next = appendLog(
        next,
        `${p.name} tiró ${d1} + ${d2} = ${total}${isDoubles ? ' (¡Dobles!)' : ''}.`,
        'info',
        p.id
      );

      // In Quarantine logic
      if (p.inJail) {
        if (isDoubles) {
          next = {
            ...next,
            players: next.players.map((pl) =>
              pl.id === p.id ? { ...pl, inJail: false, jailTurns: 0 } : pl
            ),
            doublesCount: 0,
            phase: 'moving',
          };
          next = appendLog(next, `${p.name} saca dobles y sale de Cuarentena.`, 'jail', p.id);
          // Start step animation after updating
          window.setTimeout(() => animateMove(p.id, total, false), 140);
          return next;
        }
        const turns = p.jailTurns + 1;
        if (turns >= MAX_JAIL_TURNS) {
          // Forced bail on 3rd failed roll
          next = {
            ...next,
            players: next.players.map((pl) =>
              pl.id === p.id ? { ...pl, inJail: false, jailTurns: 0 } : pl
            ),
            phase: 'moving',
          };
          next = chargePlayer(
            next,
            p.id,
            JAIL_BAIL,
            `${p.name} agotó los 3 turnos y paga ${formatMoney(JAIL_BAIL)} para salir.`,
            null,
            true
          );
          if (next.phase !== 'debt') {
            next = { ...next, phase: 'moving' };
            window.setTimeout(() => animateMove(p.id, total, false), 140);
          }
          return next;
        }
        next = {
          ...next,
          players: next.players.map((pl) =>
            pl.id === p.id ? { ...pl, jailTurns: turns } : pl
          ),
          phase: 'post_roll',
        };
        next = appendLog(
          next,
          `${p.name} sigue en Cuarentena (intento ${turns}/${MAX_JAIL_TURNS}).`,
          'jail',
          p.id
        );
        return next;
      }

      // 3 doubles in a row -> Quarantine
      const nextDoubles = isDoubles ? prev.doublesCount + 1 : 0;
      if (nextDoubles >= MAX_DOUBLES) {
        return sendPlayerToJail(next, p.id, '3 dobles seguidos: enviado a Cuarentena.');
      }

      next = { ...next, doublesCount: nextDoubles, phase: 'moving' };
      window.setTimeout(() => animateMove(p.id, total, isDoubles), 140);
      return next;
    });
  }, []);

  const animateMove = useCallback(
    (
      playerId: string,
      steps: number,
      earnedExtraTurn: boolean,
      resolveOptions?: { doubleBackbone?: boolean; forceService10x?: boolean }
    ) => {
      if (moveTimerRef.current) window.clearInterval(moveTimerRef.current);
      const direction = steps >= 0 ? 1 : -1;
      let remaining = Math.abs(steps);

      if (remaining === 0) {
        setGame((prev) => {
          const p = prev.players.find((pl) => pl.id === playerId);
          if (!p) return prev;
          return resolveLanding(prev, playerId, p.position, Math.abs(steps), resolveOptions);
        });
        return;
      }

      moveTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        soundEngine.playStep();

        setGame((prev) => {
          const p = prev.players.find((pl) => pl.id === playerId);
          if (!p) return prev;
          const { newPosition, passedGo } = movePlayerSteps(p.position, direction);
          let players = prev.players.map((pl) =>
            pl.id === playerId
              ? {
                  ...pl,
                  position: newPosition,
                  money: passedGo ? pl.money + GO_SALARY : pl.money,
                }
              : pl
          );
          let next: GameSnapshot = { ...prev, players };
          if (passedGo) {
            soundEngine.playCash();
            next = appendLog(
              next,
              `${p.name} pasó por SALIDA (ROOT) y cobró +${formatMoney(GO_SALARY)}.`,
              'money',
              playerId
            );
          }

          if (remaining <= 0) {
            if (moveTimerRef.current) {
              window.clearInterval(moveTimerRef.current);
              moveTimerRef.current = null;
            }
            const totalDice = prev.dice[0] + prev.dice[1];
            const landed = resolveLanding(next, playerId, newPosition, totalDice, resolveOptions);
            // If player earned doubles and didn't go to jail/debt/buy/card, allow extra roll
            if (
              earnedExtraTurn &&
              landed.phase === 'post_roll' &&
              !landed.players.find((pl) => pl.id === playerId)?.inJail
            ) {
              return { ...landed, phase: 'pre_roll' };
            }
            return landed;
          }

          return next;
        });
      }, 95);
    },
    []
  );

  const handleBuyProperty = useCallback(() => {
    setGame((prev) => {
      if (prev.phase !== 'buy_decision' || prev.pendingTileId === null) return prev;
      const tile = BOARD_TILES[prev.pendingTileId];
      const p = prev.players[prev.currentPlayerIndex];
      const discount = prev.buyQuizDiscount;
      const price = applyQuizDiscount(tile.price ?? 0, discount);
      if (!tile || !p || p.money < price) return prev;

      soundEngine.playBuy();
      let next: GameSnapshot = {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id ? { ...pl, money: pl.money - price } : pl
        ),
        properties: {
          ...prev.properties,
          [tile.id]: { ownerId: p.id, houses: 0, mortgaged: false },
        },
        pendingTileId: null,
        buyQuizDiscount: 0,
        quizAttemptedForPhase: false,
        phase: prev.doublesCount > 0 && !p.inJail ? 'pre_roll' : 'post_roll',
      };
      next = appendLog(
        next,
        `${p.name} compró ${tile.name} por ${formatMoney(price)}${discount > 0 ? ` (−${Math.round(discount * 100)}% reto)` : ''}.`,
        'money',
        p.id
      );
      return next;
    });
  }, []);

  const handleStartAuction = useCallback(() => {
    setGame((prev) => {
      if (prev.phase !== 'buy_decision' || prev.pendingTileId === null) return prev;
      const tile = BOARD_TILES[prev.pendingTileId];
      const activeIds = getActivePlayers(prev.players).map((p) => p.id);
      const auction: AuctionState = {
        tileId: tile.id,
        highestBid: 0,
        highestBidderId: null,
        activeBidderIds: activeIds,
        currentBidderIndex: 0,
        passedIds: [],
      };
      let next: GameSnapshot = {
        ...prev,
        auction,
        pendingTileId: null,
        buyQuizDiscount: 0,
        quizAttemptedForPhase: false,
        phase: 'auction',
      };
      next = appendLog(next, `¡Subasta abierta por ${tile.name}!`, 'info');
      return next;
    });
  }, []);

  const handleStartBuyQuiz = useCallback(() => {
    if (!game.settings.quizEnabled || game.pendingTileId === null || game.quizAttemptedForPhase) return;
    const tile = BOARD_TILES[game.pendingTileId];
    const question = pickQuizQuestion(game.settings.educationDifficulty, game.usedQuestionIds);
    setActiveQuiz({ question, context: 'buy', subjectLabel: tile?.name ?? 'Compra' });
  }, [game.settings.quizEnabled, game.settings.educationDifficulty, game.pendingTileId, game.quizAttemptedForPhase, game.usedQuestionIds]);

  const handleStartDebtQuiz = useCallback(() => {
    if (!game.settings.quizEnabled || !game.debt || game.quizAttemptedForPhase) return;
    const question = pickQuizQuestion(game.settings.educationDifficulty, game.usedQuestionIds);
    setActiveQuiz({ question, context: 'debt', subjectLabel: 'Descuento en pago' });
  }, [game.settings.quizEnabled, game.settings.educationDifficulty, game.debt, game.quizAttemptedForPhase, game.usedQuestionIds]);

  const handleCompleteQuiz = useCallback(
    (correct: boolean) => {
      if (!activeQuiz) return;
      const { question, context } = activeQuiz;
      setActiveQuiz(null);
      if (correct) soundEngine.playCash();
      else soundEngine.playPay();

      setGame((prev) => {
        const nextStats = {
          total: prev.quizStats.total + 1,
          correct: prev.quizStats.correct + (correct ? 1 : 0),
          wrong: prev.quizStats.wrong + (correct ? 0 : 1),
          history: [
            ...prev.quizStats.history,
            { questionId: question.id, topic: question.topic, correct, context },
          ],
        };
        const usedQuestionIds = prev.usedQuestionIds.includes(question.id)
          ? prev.usedQuestionIds
          : [...prev.usedQuestionIds, question.id];

        let next: GameSnapshot = {
          ...prev,
          quizStats: nextStats,
          usedQuestionIds,
          quizAttemptedForPhase: true,
        };

        if (context === 'buy') {
          if (correct) {
            next = { ...next, buyQuizDiscount: BUY_QUIZ_DISCOUNT_RATE };
            next = appendLog(next, `Reto acertado (${question.topic}): −20% en la compra.`, 'info');
          } else {
            next = appendLog(next, `Reto fallado (${question.topic}): se mantiene el precio.`, 'info');
          }
        } else if (context === 'debt' && prev.debt) {
          if (correct) {
            const discounted = applyQuizDiscount(prev.debt.amount, DEBT_QUIZ_DISCOUNT_RATE);
            next = {
              ...next,
              debt: {
                ...prev.debt,
                amount: discounted,
                reason: `${prev.debt.reason} (Descuento educativo −25%: ${formatMoney(discounted)})`,
              },
            };
            next = appendLog(next, `Reto acertado (${question.topic}): deuda reducida a ${formatMoney(discounted)}.`, 'info');
          } else {
            next = appendLog(next, `Reto fallado (${question.topic}): se mantiene el importe.`, 'info');
          }
        }
        return next;
      });
    },
    [activeQuiz]
  );

  const finishAuction = useCallback((prev: GameSnapshot, winnerId: string | null, bid: number, tileId: number) => {
    const tile = BOARD_TILES[tileId];
    const current = prev.players[prev.currentPlayerIndex];
    const nextPhase = prev.doublesCount > 0 && !current.inJail ? 'pre_roll' : 'post_roll';
    if (!winnerId || bid <= 0) {
      let next: GameSnapshot = { ...prev, auction: null, phase: nextPhase };
      next = appendLog(next, `Nadie pujó por ${tile.name}. Permanece libre.`, 'info');
      return next;
    }
    const winner = prev.players.find((p) => p.id === winnerId);
    soundEngine.playBuy();
    let next: GameSnapshot = {
      ...prev,
      players: prev.players.map((pl) =>
        pl.id === winnerId ? { ...pl, money: pl.money - bid } : pl
      ),
      properties: {
        ...prev.properties,
        [tileId]: { ownerId: winnerId, houses: 0, mortgaged: false },
      },
      auction: null,
      phase: nextPhase,
    };
    next = appendLog(
      next,
      `${winner?.name ?? 'Jugador'} ganó la subasta de ${tile.name} por ${formatMoney(bid)}.`,
      'money',
      winnerId
    );
    return next;
  }, []);

  const handleAuctionBid = useCallback(
    (amount: number) => {
      setGame((prev) => {
        const auc = prev.auction;
        if (!auc || prev.phase !== 'auction') return prev;
        const bidderId = auc.activeBidderIds[auc.currentBidderIndex];
        const bidder = prev.players.find((p) => p.id === bidderId);
        if (!bidder || amount <= auc.highestBid || bidder.money < amount) return prev;

        const nextIdx = (auc.currentBidderIndex + 1) % auc.activeBidderIds.length;
        const updatedAuction: AuctionState = {
          ...auc,
          highestBid: amount,
          highestBidderId: bidderId,
          currentBidderIndex: nextIdx,
        };
        let next: GameSnapshot = { ...prev, auction: updatedAuction };
        next = appendLog(next, `${bidder.name} puja ${formatMoney(amount)}.`, 'info', bidderId);
        if (updatedAuction.activeBidderIds.length === 1) {
          return finishAuction(next, bidderId, amount, auc.tileId);
        }
        return next;
      });
    },
    [finishAuction]
  );

  const handleAuctionPass = useCallback(() => {
    setGame((prev) => {
      const auc = prev.auction;
      if (!auc || prev.phase !== 'auction') return prev;
      const passerId = auc.activeBidderIds[auc.currentBidderIndex];
      const remaining = auc.activeBidderIds.filter((id) => id !== passerId);

      if (remaining.length === 0) {
        return finishAuction(prev, auc.highestBidderId, auc.highestBid, auc.tileId);
      }
      if (remaining.length === 1 && auc.highestBidderId === remaining[0]) {
        return finishAuction(prev, auc.highestBidderId, auc.highestBid, auc.tileId);
      }

      const nextIdx = auc.currentBidderIndex % remaining.length;
      return {
        ...prev,
        auction: {
          ...auc,
          activeBidderIds: remaining,
          currentBidderIndex: nextIdx,
          passedIds: [...auc.passedIds, passerId],
        },
      };
    });
  }, [finishAuction]);

  const handleConfirmCard = useCallback(() => {
    setGame((prev) => {
      if (!prev.drawnCard || prev.phase !== 'card_reveal') return prev;
      const { card, playerId } = prev.drawnCard;
      const player = prev.players.find((p) => p.id === playerId);
      if (!player) return prev;

      const base: GameSnapshot = { ...prev, drawnCard: null };
      const maybeExtra = (s: GameSnapshot) =>
        s.phase === 'post_roll' && prev.doublesCount > 0 && !s.players.find((pl) => pl.id === playerId)?.inJail
          ? { ...s, phase: 'pre_roll' as const }
          : s;

      switch (card.effect.kind) {
        case 'collect': {
          const amount = card.effect.amount;
          soundEngine.playCash();
          let next: GameSnapshot = {
            ...base,
            players: base.players.map((p) =>
              p.id === playerId ? { ...p, money: p.money + amount } : p
            ),
            phase: 'post_roll',
          };
          next = appendLog(next, `${player.name} cobró +${formatMoney(amount)}.`, 'money', playerId);
          return maybeExtra(next);
        }
        case 'pay':
          return maybeExtra(
            chargePlayer(
              base,
              playerId,
              card.effect.amount,
              `${player.name} pagó ${formatMoney(card.effect.amount)} (${card.title}).`,
              null,
              true,
              true
            )
          );
        case 'jail_free': {
          let next: GameSnapshot = {
            ...base,
            players: base.players.map((p) =>
              p.id === playerId ? { ...p, getOutOfJailCards: p.getOutOfJailCards + 1 } : p
            ),
            phase: 'post_roll',
          };
          next = appendLog(next, `${player.name} guardó una carta Exploit 0-Day.`, 'card', playerId);
          return maybeExtra(next);
        }
        case 'go_to_jail':
          return sendPlayerToJail(base, playerId, `Enviado a Cuarentena por carta: ${card.title}.`);
        case 'repairs': {
          const { houses, hotels } = countPlayerRepairs(playerId, base.properties);
          const total = houses * card.effect.perHouse + hotels * card.effect.perHotel;
          if (total <= 0) {
            const next = appendLog(base, `${player.name} no tiene Nodos ni Búnkers que reparar.`, 'info', playerId);
            return maybeExtra({ ...next, phase: 'post_roll' });
          }
          return maybeExtra(
            chargePlayer(
              base,
              playerId,
              total,
              `${player.name} pagó ${formatMoney(total)} en reparaciones (${houses} Nodos, ${hotels} Búnkers).`,
              null,
              true,
              true
            )
          );
        }
        case 'pay_each': {
          const perPlayer = card.effect.amount;
          const others = getActivePlayers(base.players).filter((p) => p.id !== playerId);
          const total = others.length * perPlayer;
          if (player.money >= total) {
            soundEngine.playPay();
            let next: GameSnapshot = {
              ...base,
              players: base.players.map((p) => {
                if (p.id === playerId) return { ...p, money: p.money - total };
                if (!p.bankrupt) return { ...p, money: p.money + perPlayer };
                return p;
              }),
              phase: 'post_roll',
            };
            next = appendLog(next, `${player.name} pagó ${formatMoney(perPlayer)} a cada jugador.`, 'money', playerId);
            return maybeExtra(next);
          }
          return chargePlayer(base, playerId, total, `${player.name} debe pagar ${formatMoney(total)} a los demás jugadores.`);
        }
        case 'collect_each': {
          const amount = card.effect.amount;
          let collected = 0;
          const players = base.players.map((p) => {
            if (p.id === playerId || p.bankrupt) return p;
            const paid = Math.min(p.money, amount);
            collected += paid;
            return { ...p, money: p.money - paid };
          });
          soundEngine.playCash();
          let next: GameSnapshot = {
            ...base,
            players: players.map((p) =>
              p.id === playerId ? { ...p, money: p.money + collected } : p
            ),
            phase: 'post_roll',
          };
          next = appendLog(next, `${player.name} recaudó ${formatMoney(collected)} de los demás jugadores.`, 'money', playerId);
          return maybeExtra(next);
        }
        case 'move_to': {
          const steps = (card.effect.tileId - player.position + 40) % 40;
          window.setTimeout(
            () => animateMove(playerId, steps, prev.doublesCount > 0),
            120
          );
          return { ...base, phase: 'moving' };
        }
        case 'move_rel': {
          const relSteps = card.effect.steps;
          window.setTimeout(
            () => animateMove(playerId, relSteps, prev.doublesCount > 0),
            120
          );
          return { ...base, phase: 'moving' };
        }
        case 'nearest_backbone': {
          const target = findNearestTile(player.position, BACKBONE_IDS);
          const steps = (target - player.position + 40) % 40;
          const doubleRent = card.effect.doubleRent;
          window.setTimeout(
            () => animateMove(playerId, steps, prev.doublesCount > 0, { doubleBackbone: doubleRent }),
            120
          );
          return { ...base, phase: 'moving' };
        }
        case 'nearest_service': {
          const target = findNearestTile(player.position, SERVICE_IDS);
          const steps = (target - player.position + 40) % 40;
          window.setTimeout(
            () => animateMove(playerId, steps, prev.doublesCount > 0, { forceService10x: true }),
            120
          );
          return { ...base, phase: 'moving' };
        }
      }
    });
  }, [animateMove]);

  const handlePayDebt = useCallback(() => {
    setGame((prev) => {
      if (!prev.debt || prev.phase !== 'debt') return prev;
      const { debtorId, creditorId, amount, reason, sendToPool } = prev.debt;
      const debtor = prev.players.find((p) => p.id === debtorId);
      if (!debtor || debtor.money < amount) return prev;
      const paid = chargePlayer(
        { ...prev, quizAttemptedForPhase: false },
        debtorId,
        amount,
        reason,
        creditorId,
        sendToPool,
        false
      );
      if (paid.phase === 'post_roll' && prev.doublesCount > 0 && !debtor.inJail) {
        return { ...paid, phase: 'pre_roll' };
      }
      return paid;
    });
  }, []);

  const handleDeclareBankrupt = useCallback(() => {
    setGame((prev) => {
      if (!prev.debt) return prev;
      const next = declareBankruptcy(prev, prev.debt.debtorId, prev.debt.creditorId);
      if (next.screen === 'gameover') return next;
      // Advance turn to next active player automatically
      const nextIdx = findNextActivePlayerIndex(next.players, next.currentPlayerIndex);
      return {
        ...next,
        currentPlayerIndex: nextIdx,
        turnNumber: next.turnNumber + 1,
        doublesCount: 0,
        hasRolledThisTurn: false,
        buyQuizDiscount: 0,
        quizAttemptedForPhase: false,
        phase: 'pre_roll',
      };
    });
  }, []);

  const handlePayJailBail = useCallback(() => {
    setGame((prev) => {
      const p = prev.players[prev.currentPlayerIndex];
      if (!p || !p.inJail || p.money < JAIL_BAIL) return prev;
      soundEngine.playPay();
      let next: GameSnapshot = {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id ? { ...pl, money: pl.money - JAIL_BAIL, inJail: false, jailTurns: 0 } : pl
        ),
        poolMoney: prev.settings.freeParkingPool ? prev.poolMoney + JAIL_BAIL : prev.poolMoney,
      };
      next = appendLog(next, `${p.name} pagó ${formatMoney(JAIL_BAIL)} y salió de Cuarentena.`, 'jail', p.id);
      return next;
    });
  }, []);

  const handleUseJailCard = useCallback(() => {
    setGame((prev) => {
      const p = prev.players[prev.currentPlayerIndex];
      if (!p || !p.inJail || p.getOutOfJailCards <= 0) return prev;
      soundEngine.playCash();
      let next: GameSnapshot = {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id
            ? { ...pl, getOutOfJailCards: pl.getOutOfJailCards - 1, inJail: false, jailTurns: 0 }
            : pl
        ),
      };
      next = appendLog(next, `${p.name} usó Exploit 0-Day y salió gratis de Cuarentena.`, 'jail', p.id);
      return next;
    });
  }, []);

  const handleBuildHouse = useCallback((tileId: number) => {
    setGame((prev) => {
      const p = prev.players[prev.currentPlayerIndex];
      const tile = BOARD_TILES[tileId];
      if (!p || !tile?.houseCost) return prev;
      if (!canBuildHouse(p, tileId, prev.properties).allowed) return prev;
      soundEngine.playBuild();
      const nextHouses = prev.properties[tileId].houses + 1;
      let next: GameSnapshot = {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id ? { ...pl, money: pl.money - tile.houseCost! } : pl
        ),
        properties: {
          ...prev.properties,
          [tileId]: { ...prev.properties[tileId], houses: nextHouses },
        },
      };
      next = appendLog(
        next,
        `${p.name} instaló ${nextHouses === 5 ? '1 Búnker' : `Nodo #${nextHouses}`} en ${tile.shortName}.`,
        'money',
        p.id
      );
      return next;
    });
  }, []);

  const handleSellHouse = useCallback((tileId: number) => {
    setGame((prev) => {
      const p = prev.players[prev.currentPlayerIndex];
      const tile = BOARD_TILES[tileId];
      if (!p || !tile?.houseCost) return prev;
      if (!canSellHouse(p.id, tileId, prev.properties).allowed) return prev;
      const refund = Math.floor(tile.houseCost / 2);
      soundEngine.playCash();
      let next: GameSnapshot = {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id ? { ...pl, money: pl.money + refund } : pl
        ),
        properties: {
          ...prev.properties,
          [tileId]: { ...prev.properties[tileId], houses: prev.properties[tileId].houses - 1 },
        },
      };
      next = appendLog(next, `${p.name} vendió una mejora en ${tile.shortName} (+${formatMoney(refund)}).`, 'money', p.id);
      return next;
    });
  }, []);

  const handleMortgage = useCallback((tileId: number) => {
    setGame((prev) => {
      const p = prev.players[prev.currentPlayerIndex];
      const tile = BOARD_TILES[tileId];
      if (!p || !tile) return prev;
      if (!canMortgage(p.id, tileId, prev.properties).allowed) return prev;
      const value = getMortgageValue(tile);
      soundEngine.playCash();
      let next: GameSnapshot = {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id ? { ...pl, money: pl.money + value } : pl
        ),
        properties: {
          ...prev.properties,
          [tileId]: { ...prev.properties[tileId], mortgaged: true },
        },
      };
      next = appendLog(next, `${p.name} hipotecó ${tile.shortName} (+${formatMoney(value)}).`, 'money', p.id);
      return next;
    });
  }, []);

  const handleUnmortgage = useCallback((tileId: number) => {
    setGame((prev) => {
      const p = prev.players[prev.currentPlayerIndex];
      const tile = BOARD_TILES[tileId];
      if (!p || !tile) return prev;
      const check = canUnmortgage(p, tileId, prev.properties);
      if (!check.allowed) return prev;
      const cost = getUnmortgageCost(tile);
      soundEngine.playPay();
      let next: GameSnapshot = {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id ? { ...pl, money: pl.money - cost } : pl
        ),
        properties: {
          ...prev.properties,
          [tileId]: { ...prev.properties[tileId], mortgaged: false },
        },
      };
      next = appendLog(next, `${p.name} deshipotecó ${tile.shortName} (−${formatMoney(cost)}).`, 'money', p.id);
      return next;
    });
  }, []);

  const handleExecuteTrade = useCallback((offer: TradeOffer, message: string) => {
    setGame((prev) => {
      const properties = { ...prev.properties };
      for (const id of offer.offerProperties) {
        if (properties[id]) properties[id] = { ...properties[id], ownerId: offer.toId };
      }
      for (const id of offer.requestProperties) {
        if (properties[id]) properties[id] = { ...properties[id], ownerId: offer.fromId };
      }
      const players = prev.players.map((p) => {
        if (p.id === offer.fromId) {
          return {
            ...p,
            money: p.money - offer.offerMoney + offer.requestMoney,
            getOutOfJailCards: p.getOutOfJailCards - offer.offerJailCards + offer.requestJailCards,
          };
        }
        if (p.id === offer.toId) {
          return {
            ...p,
            money: p.money + offer.offerMoney - offer.requestMoney,
            getOutOfJailCards: p.getOutOfJailCards + offer.offerJailCards - offer.requestJailCards,
          };
        }
        return p;
      });
      soundEngine.playBuy();
      return appendLog({ ...prev, players, properties }, message, 'trade', offer.fromId);
    });
  }, []);

  const handleEndTurn = useCallback(() => {
    setGame((prev) => {
      if (prev.screen !== 'playing' || prev.phase !== 'post_roll') return prev;
      const nextIdx = findNextActivePlayerIndex(prev.players, prev.currentPlayerIndex);
      return {
        ...prev,
        currentPlayerIndex: nextIdx,
        turnNumber: prev.turnNumber + 1,
        doublesCount: 0,
        hasRolledThisTurn: false,
        buyQuizDiscount: 0,
        quizAttemptedForPhase: false,
        phase: 'pre_roll',
      };
    });
  }, []);

  // Automatic CPU Bot AI Runner
  useEffect(() => {
    if (game.screen !== 'playing') return;

    // Bot auction bidding
    if (game.phase === 'auction' && game.auction) {
      const bidderId = game.auction.activeBidderIds[game.auction.currentBidderIndex];
      const bidder = game.players.find((p) => p.id === bidderId);
      if (bidder?.isBot) {
        botTimerRef.current = window.setTimeout(() => {
          const maxBid = getBotMaxAuctionBid(bidder, game.auction!.tileId, game.properties);
          const nextBid = game.auction!.highestBid + 10;
          if (nextBid <= maxBid && bidder.money >= nextBid) {
            handleAuctionBid(nextBid);
          } else {
            handleAuctionPass();
          }
        }, 420);
        return () => {
          if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
        };
      }
      return;
    }

    // Active bot turn logic
    const active = game.players[game.currentPlayerIndex];
    if (!active || !active.isBot || active.bankrupt) return;

    if (game.phase === 'pre_roll') {
      botTimerRef.current = window.setTimeout(() => {
        if (active.inJail && active.getOutOfJailCards > 0) {
          handleUseJailCard();
        } else if (active.inJail && active.money >= 250 && active.jailTurns >= 1) {
          handlePayJailBail();
        }
        executeRollDice();
      }, 650);
    } else if (game.phase === 'buy_decision' && game.pendingTileId !== null) {
      botTimerRef.current = window.setTimeout(() => {
        if (shouldBotBuyProperty(active, game.pendingTileId!, game.properties)) {
          handleBuyProperty();
        } else {
          handleStartAuction();
        }
      }, 600);
    } else if (game.phase === 'card_reveal') {
      botTimerRef.current = window.setTimeout(() => {
        handleConfirmCard();
      }, 950);
    } else if (game.phase === 'debt' && game.debt) {
      botTimerRef.current = window.setTimeout(() => {
        setGame((prev) => {
          if (!prev.debt) return prev;
          const liquidated = liquidateForBot(prev, prev.debt.debtorId, prev.debt.amount);
          const debtor = liquidated.players.find((p) => p.id === prev.debt!.debtorId);
          if (debtor && debtor.money >= prev.debt.amount) {
            const paid = chargePlayer(
              liquidated,
              prev.debt.debtorId,
              prev.debt.amount,
              prev.debt.reason,
              prev.debt.creditorId,
              prev.debt.sendToPool
            );
            return paid.phase === 'post_roll' && prev.doublesCount > 0 && !debtor.inJail
              ? { ...paid, phase: 'pre_roll' }
              : paid;
          }
          const bankrupt = declareBankruptcy(liquidated, prev.debt.debtorId, prev.debt.creditorId);
          if (bankrupt.screen === 'gameover') return bankrupt;
          const nextIdx = findNextActivePlayerIndex(bankrupt.players, bankrupt.currentPlayerIndex);
          return {
            ...bankrupt,
            currentPlayerIndex: nextIdx,
            turnNumber: bankrupt.turnNumber + 1,
            doublesCount: 0,
            hasRolledThisTurn: false,
            phase: 'pre_roll',
          };
        });
      }, 650);
    } else if (game.phase === 'post_roll') {
      botTimerRef.current = window.setTimeout(() => {
        // Opportunistic even building if bot has surplus cash
        const buildable = BOARD_TILES.find(
          (t) =>
            game.properties[t.id]?.ownerId === active.id &&
            active.money >= (t.houseCost ?? 999) + 180 &&
            canBuildHouse(active, t.id, game.properties).allowed
        );
        if (buildable) {
          handleBuildHouse(buildable.id);
        }
        handleEndTurn();
      }, 620);
    }

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, [
    game.screen,
    game.phase,
    game.currentPlayerIndex,
    game.auction,
    game.pendingTileId,
    game.debt,
    game.players,
    game.properties,
    executeRollDice,
    handleBuyProperty,
    handleStartAuction,
    handleConfirmCard,
    handleBuildHouse,
    handleEndTurn,
    handleAuctionBid,
    handleAuctionPass,
    handleUseJailCard,
    handlePayJailBail,
  ]);

  const savedSummary = useMemo(() => {
    const s = loadSavedGame();
    if (!s || s.screen !== 'playing') return undefined;
    const activeCount = s.players.filter((p) => !p.bankrupt).length;
    return `Turno ${s.turnNumber} · ${activeCount} jugadores activos`;
  }, [hasSaved, game.screen]);

  const winner = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : undefined;
  const activeIsHuman = !currentPlayer?.isBot && !currentPlayer?.bankrupt;

  return (
    <main className="min-h-screen w-full bg-[#070b14] text-slate-100 flex items-center justify-center p-2 sm:p-3.5">
      <div className="w-full max-w-[1320px] flex flex-col lg:flex-row items-center lg:items-start justify-center gap-3.5">
        {/* Authentic 11x11 Monopoly Board */}
        <div className="w-full flex-1 min-w-0">
          <Board
            players={game.players}
            properties={game.properties}
            currentPlayerId={currentPlayer?.id ?? null}
            dice={game.dice}
            diceRolling={diceRolling}
            hasRolled={game.hasRolledThisTurn}
            poolMoney={game.poolMoney}
            freeParkingPool={game.settings.freeParkingPool}
            logs={game.logs}
            onTileClick={(id) => setInspectTileId(id)}
            highlightedTileId={inspectTileId}
          />
        </div>

        {/* Right Side Control HUD */}
        <HudPanel
          players={game.players}
          properties={game.properties}
          currentPlayer={currentPlayer}
          turnNumber={game.turnNumber}
          phase={game.phase}
          hasRolledThisTurn={game.hasRolledThisTurn}
          doublesCount={game.doublesCount}
          muted={muted}
          onRollDice={executeRollDice}
          onPayJailBail={handlePayJailBail}
          onUseJailCard={handleUseJailCard}
          onOpenManage={() => setShowManage(true)}
          onOpenTrade={() => setShowTrade(true)}
          onEndTurn={handleEndTurn}
          onToggleMute={handleToggleMute}
          onNewGame={returnToSetup}
          onOpenGlossary={() => setShowGlossary(true)}
          onInspectTile={(id) => setInspectTileId(id)}
        />
      </div>

      {/* Initial Setup Modal */}
      {game.screen === 'title' && (
        <SetupModal
          hasSavedGame={hasSaved}
          savedSummary={savedSummary}
          onStartGame={(configs, settings) => startNewGame(configs, settings)}
          onContinueGame={continueSavedGame}
        />
      )}

      {/* Title Deed Modal */}
      {inspectTileId !== null && (
        <TitleDeedModal
          tileId={inspectTileId}
          properties={game.properties}
          players={game.players}
          onClose={() => setInspectTileId(null)}
        />
      )}

      {/* Buy / Auction Decision (Human) */}
      {game.screen === 'playing' &&
        game.phase === 'buy_decision' &&
        game.pendingTileId !== null &&
        activeIsHuman &&
        !activeQuiz && (
          <BuyPropertyModal
            tileId={game.pendingTileId}
            player={currentPlayer}
            discount={game.buyQuizDiscount}
            quizAvailable={game.settings.quizEnabled && !game.quizAttemptedForPhase}
            onStartQuiz={handleStartBuyQuiz}
            onBuy={handleBuyProperty}
            onAuction={handleStartAuction}
          />
        )}

      {/* Live Auction Modal */}
      {game.screen === 'playing' && game.phase === 'auction' && game.auction && (
        <AuctionModal
          auction={game.auction}
          players={game.players}
          onBid={handleAuctionBid}
          onPass={handleAuctionPass}
        />
      )}

      {/* Card Reveal Modal */}
      {game.screen === 'playing' && game.phase === 'card_reveal' && game.drawnCard && (
        <CardRevealModal
          card={game.drawnCard.card}
          player={game.players.find((p) => p.id === game.drawnCard!.playerId) ?? currentPlayer}
          onConfirm={handleConfirmCard}
        />
      )}

      {/* Debt Modal (Human) */}
      {game.screen === 'playing' &&
        game.phase === 'debt' &&
        game.debt &&
        activeIsHuman &&
        !showManage &&
        !activeQuiz && (
          <DebtModal
            debt={game.debt}
            debtor={game.players.find((p) => p.id === game.debt!.debtorId) ?? currentPlayer}
            creditor={
              game.debt.creditorId
                ? game.players.find((p) => p.id === game.debt!.creditorId)
                : undefined
            }
            quizAvailable={game.settings.quizEnabled && !game.quizAttemptedForPhase}
            onStartQuiz={handleStartDebtQuiz}
            onPay={handlePayDebt}
            onOpenManage={() => setShowManage(true)}
            onBankrupt={handleDeclareBankrupt}
          />
        )}

      {/* Manage Properties Modal */}
      {showManage && activeIsHuman && (
        <ManageModal
          player={currentPlayer}
          properties={game.properties}
          onBuild={handleBuildHouse}
          onSellHouse={handleSellHouse}
          onMortgage={handleMortgage}
          onUnmortgage={handleUnmortgage}
          onClose={() => setShowManage(false)}
        />
      )}

      {/* Trade Modal */}
      {showTrade && activeIsHuman && (
        <TradeModal
          currentPlayer={currentPlayer}
          players={game.players}
          properties={game.properties}
          onExecuteTrade={handleExecuteTrade}
          onClose={() => setShowTrade(false)}
        />
      )}

      {/* Glossary Modal */}
      {showGlossary && <GlossaryModal onClose={() => setShowGlossary(false)} />}

      {/* Active Educational Quiz Modal */}
      {activeQuiz && (
        <QuizModal
          question={activeQuiz.question}
          context={activeQuiz.context}
          discountPercent={activeQuiz.context === 'buy' ? 20 : 25}
          subjectLabel={activeQuiz.subjectLabel}
          onComplete={handleCompleteQuiz}
        />
      )}

      {/* Victory Modal */}
      {game.screen === 'gameover' && winner && (
        <VictoryModal
          winner={winner}
          players={game.players}
          properties={game.properties}
          turnNumber={game.turnNumber}
          quizStats={game.quizStats}
          educationDifficulty={game.settings.educationDifficulty}
          onNewGame={returnToSetup}
        />
      )}
    </main>
  );
}
