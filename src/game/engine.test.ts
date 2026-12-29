import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_CARDS_BY_ID, BOARD_TILES } from './boardData';
import * as E from './engine';
import { QUIZ_QUESTIONS } from './quizData';
import { evaluateTradeOffer } from './rules';
import { GameSettings, GameSnapshot, Player, TradeOffer } from './types';

const SETTINGS: GameSettings = {
  freeParkingPool: true,
  quizEnabled: false,
  educationDifficulty: 'basico',
  roundLimit: 0,
};

function game(kinds: ('humano' | 'cpu')[], settings: Partial<GameSettings> = {}): GameSnapshot {
  return E.createGame(
    kinds.map((k, i) => ({ id: `p${i + 1}`, name: `J${i + 1}`, isBot: k === 'cpu', token: 'lock', color: '#fff' })),
    { ...SETTINGS, ...settings }
  );
}
const withPlayer = (s: GameSnapshot, i: number, patch: Partial<Player>): GameSnapshot => ({
  ...s,
  players: s.players.map((p, n) => (n === i ? { ...p, ...patch } : p)),
});
const own = (s: GameSnapshot, owner: string, ids: number[], houses = 0): GameSnapshot => ({
  ...s,
  properties: {
    ...s.properties,
    ...Object.fromEntries(ids.map((id) => [id, { ownerId: owner, houses, mortgaged: false }])),
  },
});
const drawn = (s: GameSnapshot, cardId: string): GameSnapshot => ({
  ...s,
  phase: 'card_reveal',
  drawnCard: { card: ALL_CARDS_BY_ID[cardId], playerId: 'p1' },
});
function finishMove(s: GameSnapshot): GameSnapshot {
  while (s.phase === 'moving') s = E.stepMove(s);
  return s;
}
const money = (s: GameSnapshot) => s.players.map((p) => p.money);
const reload = (s: GameSnapshot) => JSON.parse(JSON.stringify(s)) as GameSnapshot;

test('un movimiento a medias se retoma tras guardar y recargar', () => {
  let s = E.stepMove(E.rollDice(game(['humano', 'humano']), 2, 4));
  assert.equal(s.phase, 'moving');
  s = reload(s);
  assert.ok(E.isValidSnapshot(s));
  s = finishMove(s);
  assert.equal(s.players[0].position, 6);
  assert.equal(s.phase, 'buy_decision');
});

test('los dobles dan otra tirada y al tercero se va a Cuarentena', () => {
  let s = withPlayer(game(['humano', 'humano']), 0, { position: 8 });
  s = finishMove(E.rollDice(s, 1, 1)); // 10: solo visita
  assert.equal(s.phase, 'pre_roll');
  s = finishMove(E.rollDice(s, 5, 5)); // 20: bote
  assert.equal(s.phase, 'pre_roll');
  s = E.rollDice(s, 2, 2);
  assert.equal(s.players[0].inJail, true);
  assert.equal(s.phase, 'post_roll');
});

test('tras el tercer intento en Cuarentena se paga y se avanza, aunque haya que hipotecar', () => {
  let s = own(game(['humano', 'humano']), 'p1', [39]);
  s = withPlayer(s, 0, { position: 10, inJail: true, jailTurns: 2, money: 20 });
  s = E.rollDice(s, 1, 2);
  assert.equal(s.phase, 'debt');
  s = E.payDebt(E.mortgage(s, 39));
  assert.equal(s.phase, 'moving');
  s = finishMove(s);
  assert.equal(s.players[0].position, 13);
  assert.equal(s.players[0].money, 20 + 200 - 50);
});

test('salir de Cuarentena con dobles no concede otra tirada', () => {
  let s = withPlayer(game(['humano', 'humano']), 0, { position: 10, inJail: true });
  s = finishMove(E.rollDice(s, 5, 5));
  assert.equal(s.players[0].position, 20);
  assert.equal(s.phase, 'post_roll');
});

test('«paga a cada jugador» llega a los demás también cuando hay que hipotecar antes', () => {
  let s = own(game(['humano', 'humano', 'humano']), 'p1', [39]);
  s = withPlayer(s, 0, { money: 10 });
  s = E.confirmCard(drawn(s, 'inc-14'));
  assert.equal(s.phase, 'debt');
  s = E.payDebt(E.mortgage(s, 39));
  assert.deepEqual(money(s), [110, 1550, 1550]);
});

test('la carta «salir gratis» vuelve a su mazo después de usarla', () => {
  let s = game(['humano', 'humano']);
  s = { ...s, incidentDeck: ['inc-03', ...s.incidentDeck.filter((id) => id !== 'inc-03')] };
  s = withPlayer(s, 0, { position: 4 });
  s = E.confirmCard(finishMove(E.rollDice(s, 1, 2)));
  assert.equal(s.players[0].getOutOfJailCards, 1);
  assert.equal(s.incidentDeck.includes('inc-03'), false);
  s = E.useJailCard({ ...withPlayer(s, 0, { inJail: true }), phase: 'pre_roll' });
  assert.equal(s.players[0].inJail, false);
  assert.equal(s.incidentDeck.filter((id) => id === 'inc-03').length, 1);
});

test('la CPU vende mejoras e hipoteca antes de rendirse', () => {
  let s = own(game(['cpu', 'humano']), 'p1', [37, 39], 1);
  s = withPlayer(s, 0, { money: 0 });
  s = {
    ...s,
    phase: 'debt',
    debt: { debtorId: 'p1', creditorId: 'p2', amount: 350, concept: 'Alquiler' },
  };
  s = E.botStep(s);
  assert.equal(s.players[0].bankrupt, false);
  assert.equal(s.players[1].money, 1850);
});

test('en bancarrota las mejoras se liquidan a favor del acreedor', () => {
  let s = own(game(['humano', 'humano', 'humano']), 'p1', [1, 3], 2);
  s = withPlayer(s, 0, { money: 5 });
  s = { ...s, phase: 'debt', debt: { debtorId: 'p1', creditorId: 'p2', amount: 900, concept: 'Alquiler' } };
  s = E.goBankrupt(s);
  assert.equal(s.players[1].money, 1500 + 5 + 4 * 25);
  assert.equal(s.properties[1].ownerId, 'p2');
  assert.equal(s.properties[1].houses, 0);
  assert.equal(s.currentPlayerIndex, 1);
});

test('la subasta empieza por quien cayó en la casilla', () => {
  let s: GameSnapshot = { ...game(['humano', 'humano', 'humano']), currentPlayerIndex: 1, phase: 'buy_decision', pendingTileId: 1 };
  s = E.startAuction(s);
  assert.deepEqual(s.auction?.activeBidderIds, ['p2', 'p3', 'p1']);
  s = E.auctionPass(E.auctionPass(E.auctionBid(s, 15)));
  assert.equal(s.properties[1].ownerId, 'p2');
  assert.equal(s.players[1].money, 1485);
});

test('los intercambios imposibles se rechazan', () => {
  const s = own(game(['humano', 'humano']), 'p2', [39]);
  const offer: TradeOffer = {
    fromId: 'p1',
    toId: 'p2',
    offerMoney: 100,
    requestMoney: 0,
    offerProperties: [],
    requestProperties: [39],
    offerJailCards: 0,
    requestJailCards: 0,
  };
  assert.equal(E.executeTrade(s, { ...offer, offerMoney: 9999 }), s);
  assert.equal(E.executeTrade(s, { ...offer, offerMoney: -50 }), s);
  assert.equal(E.executeTrade(s, { ...offer, requestProperties: [37] }), s);
  assert.equal(E.executeTrade(s, offer).properties[39].ownerId, 'p1');
});

test('la CPU no regala la propiedad que completa el grupo del rival', () => {
  const s = own(own(game(['humano', 'cpu']), 'p1', [37]), 'p2', [39]);
  const offer = (offerMoney: number): TradeOffer => ({
    fromId: 'p1',
    toId: 'p2',
    offerMoney,
    requestMoney: 0,
    offerProperties: [],
    requestProperties: [39],
    offerJailCards: 0,
    requestJailCards: 0,
  });
  assert.equal(evaluateTradeOffer(offer(420), s.players, s.properties).accept, false);
  assert.equal(evaluateTradeOffer(offer(1000), s.players, s.properties).accept, true);
});

test('el reto se conserva al recargar y solo se puede responder una vez', () => {
  let s: GameSnapshot = { ...game(['humano', 'humano'], { quizEnabled: true }), phase: 'buy_decision', pendingTileId: 39 };
  s = reload(E.startQuiz(s, 'buy'));
  assert.ok(E.isValidSnapshot(s));
  assert.deepEqual([...s.quiz!.order].sort(), [0, 1, 2, 3]);
  s = E.answerQuiz(s, 1);
  assert.equal(E.answerQuiz(s, 0), s);
  s = E.closeQuiz(s);
  assert.equal(E.startQuiz(s, 'buy'), s);
  assert.equal(E.buyProperty(s).players[0].money, 1100);
  assert.equal(s.quizStats.history[0].playerId, 'p1');
});

test('acertar el reto descuenta un 25 % del pago', () => {
  let s = own(game(['humano', 'humano'], { quizEnabled: true }), 'p2', [5, 15, 25, 35]);
  s = finishMove(E.rollDice(s, 1, 4));
  s = E.payDebt(E.closeQuiz(E.answerQuiz(E.startQuiz(s, 'debt'), 0)));
  assert.deepEqual(money(s), [1350, 1650]);
});

test('con límite de rondas gana el mayor patrimonio', () => {
  let s = own(game(['humano', 'humano'], { roundLimit: 1 }), 'p2', [39]);
  s = E.endTurn({ ...s, phase: 'post_roll' });
  assert.equal(s.screen, 'playing');
  s = E.endTurn({ ...s, phase: 'post_roll' });
  assert.equal(s.screen, 'gameover');
  assert.equal(s.winnerId, 'p2');
});

test('una partida guardada incoherente se descarta', () => {
  const s = game(['humano', 'humano']);
  assert.ok(E.isValidSnapshot(reload(s)));
  assert.equal(E.isValidSnapshot(null), false);
  assert.equal(E.isValidSnapshot({ ...s, players: [{}, {}] }), false);
  assert.equal(E.isValidSnapshot({ ...s, properties: {} }), false);
  assert.equal(E.isValidSnapshot({ ...s, phase: 'moving' }), false);
  assert.equal(E.isValidSnapshot({ ...s, currentPlayerIndex: 7 }), false);
});

test('100 partidas entre CPU terminan sin atascos ni saldos negativos', () => {
  for (let i = 0; i < 100; i++) {
    let s = game(Array(2 + (i % 5)).fill('cpu'));
    while (s.screen === 'playing') {
      const before = s;
      s = s.phase === 'moving' ? E.stepMove(s) : E.botStep(s);
      assert.notEqual(s, before, `Atasco en ${s.phase}`);
      assert.ok(s.players.every((p) => p.money >= 0));
      assert.ok(s.round < 1000, 'La partida no termina');
    }
  }
});

test('la longitud de las opciones no delata la respuesta correcta', () => {
  const longest = QUIZ_QUESTIONS.filter((q) =>
    q.options.every((o, i) => i === q.correctIndex || o.length < q.options[q.correctIndex].length)
  );
  assert.ok(longest.length / QUIZ_QUESTIONS.length < 0.33);
  assert.equal(new Set(QUIZ_QUESTIONS.map((q) => q.question)).size, QUIZ_QUESTIONS.length);
  assert.equal(BOARD_TILES.length, 40);
});
