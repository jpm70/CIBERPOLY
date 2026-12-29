import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIT_CARDS,
  BACKBONE_RENTS,
  BOARD_TILES,
  GO_SALARY,
  GROUP_TILES,
  INCIDENT_CARDS,
  JAIL_BAIL,
  STARTING_MONEY,
} from './boardData';
import { CARD_LESSONS, GLOSSARY_TERMS, TILE_EDUCATION } from './educationData';
import { QUIZ_QUESTIONS } from './quizData';
import {
  applyQuizDiscount,
  BUY_QUIZ_DISCOUNT_RATE,
  calculateLiquidationValue,
  calculateNetWorth,
  calculateRent,
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  createEmptyQuizStats,
  createInitialPlayers,
  createInitialProperties,
  DEBT_QUIZ_DISCOUNT_RATE,
  evaluateTradeOffer,
  findNearestTile,
  formatMoney,
  getTileGridPlacement,
  getUnmortgageCost,
  movePlayerSteps,
  ownsFullGroup,
  pickQuizQuestion,
  summarizeQuizStats,
} from './rules';
import { EducationDifficulty, PlayerSetupConfig } from './types';

const SAMPLE_SETUP: PlayerSetupConfig[] = [
  { id: 'p1', name: 'Alice', isBot: false, token: 'lock', color: '#22d3ee' },
  { id: 'p2', name: 'Bot', isBot: true, token: 'skull', color: '#fb7185' },
];

test('board has exactly 40 tiles with unique ids 0..39 and 16 cards per deck', () => {
  assert.equal(BOARD_TILES.length, 40);
  BOARD_TILES.forEach((tile, idx) => {
    assert.equal(tile.id, idx);
  });
  assert.equal(INCIDENT_CARDS.length, 16);
  assert.equal(AUDIT_CARDS.length, 16);
  assert.equal(new Set(INCIDENT_CARDS.map((c) => c.id)).size, 16);
  assert.equal(new Set(AUDIT_CARDS.map((c) => c.id)).size, 16);
  assert.equal(BOARD_TILES[0].name, 'SALIDA (ROOT)');
  assert.equal(BOARD_TILES[39].name, 'Búnker Cuántico Root');
});

test('11x11 CSS Grid placement covers all 40 perimeter tiles uniquely', () => {
  const coords = new Set<string>();
  for (let id = 0; id < 40; id++) {
    const p = getTileGridPlacement(id);
    assert.ok(p.row >= 1 && p.row <= 11);
    assert.ok(p.col >= 1 && p.col <= 11);
    // Must be on perimeter
    assert.ok(p.row === 1 || p.row === 11 || p.col === 1 || p.col === 11);
    const key = `${p.row},${p.col}`;
    assert.equal(coords.has(key), false, `Duplicate grid coordinate ${key} for tile ${id}`);
    coords.add(key);
  }
  assert.deepEqual(getTileGridPlacement(0), { row: 11, col: 11, side: 'corner' });
  assert.deepEqual(getTileGridPlacement(10), { row: 11, col: 1, side: 'corner' });
  assert.deepEqual(getTileGridPlacement(20), { row: 1, col: 1, side: 'corner' });
  assert.deepEqual(getTileGridPlacement(30), { row: 1, col: 11, side: 'corner' });
});

test('movement wraps around 40 and detects passing GO', () => {
  assert.deepEqual(movePlayerSteps(38, 4), { newPosition: 2, passedGo: true });
  assert.deepEqual(movePlayerSteps(35, 5), { newPosition: 0, passedGo: true });
  assert.deepEqual(movePlayerSteps(1, 6), { newPosition: 7, passedGo: false });
  assert.deepEqual(movePlayerSteps(1, -3), { newPosition: 38, passedGo: false });
});

test('nearest tile search wraps clockwise correctly', () => {
  assert.equal(findNearestTile(7, [5, 15, 25, 35]), 15);
  assert.equal(findNearestTile(36, [5, 15, 25, 35]), 5);
  assert.equal(findNearestTile(22, [12, 28]), 28);
});

test('rent calculation handles base, full-group double, houses, backbones, services, and mortgage', () => {
  const props = createInitialProperties();
  // Unowned -> 0
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 0);

  // Single home property -> base rent
  props[1].ownerId = 'p1';
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 7);

  // Full home group -> double base rent
  props[3].ownerId = 'p1';
  assert.equal(ownsFullGroup('p1', 'home', props), true);
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 14);

  // Mortgaged property -> 0 rent
  props[1].mortgaged = true;
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 0);
  props[1].mortgaged = false;

  // Houses & hotel
  props[1].houses = 2;
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 105);
  props[1].houses = 5;
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 395);

  // Backbones 30 / 70 / 140 / 260
  props[5].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 30);
  assert.equal(calculateRent(BOARD_TILES[5], props, 6, { doubleBackbone: true }), 60);
  props[15].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 70);
  props[25].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 140);
  props[35].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 260);

  // Services 5x / 12x dice
  props[12].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[12], props, 8), 40);
  props[28].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[12], props, 8), 96);
});

test('even-building and even-selling rules are strictly enforced', () => {
  const players = createInitialPlayers(SAMPLE_SETUP);
  const props = createInitialProperties();
  const [p1] = players;

  // Not full group -> denied
  props[1].ownerId = p1.id;
  assert.equal(canBuildHouse(p1, 1, props).allowed, false);

  // Full group -> allowed on either
  props[3].ownerId = p1.id;
  assert.equal(canBuildHouse(p1, 1, props).allowed, true);
  props[1].houses = 1;

  // Cannot build second house on tile 1 before tile 3 has 1 house
  assert.equal(canBuildHouse(p1, 1, props).allowed, false);
  assert.equal(canBuildHouse(p1, 3, props).allowed, true);
  props[3].houses = 1;

  // Even selling: if tile 1 has 2 and tile 3 has 1, can only sell tile 1
  props[1].houses = 2;
  assert.equal(canSellHouse(p1.id, 3, props).allowed, false);
  assert.equal(canSellHouse(p1.id, 1, props).allowed, true);

  // Cannot mortgage while group has houses
  assert.equal(canMortgage(p1.id, 1, props).allowed, false);
  assert.equal(canMortgage(p1.id, 3, props).allowed, false);
});

test('mortgage and unmortgage apply 50% value and 10% interest', () => {
  const [p1] = createInitialPlayers(SAMPLE_SETUP);
  const props = createInitialProperties();
  props[6].ownerId = p1.id; // price 130 -> mortgage 65 -> unmortgage 72
  assert.equal(canMortgage(p1.id, 6, props).allowed, true);
  props[6].mortgaged = true;
  assert.equal(getUnmortgageCost(BOARD_TILES[6]), 72);
  assert.equal(canUnmortgage(p1, 6, props).allowed, true);
  p1.money = 40;
  assert.equal(canUnmortgage(p1, 6, props).allowed, false);
});

test('trade evaluator accepts fair offers and rejects lopsided offers', () => {
  const players = createInitialPlayers(SAMPLE_SETUP);
  const props = createInitialProperties();
  props[1].ownerId = 'p2'; // Router Doméstico (90)
  props[39].ownerId = 'p2'; // Búnker Cuántico (540)

  const fair = evaluateTradeOffer(
    {
      fromId: 'p1',
      toId: 'p2',
      offerMoney: 105,
      requestMoney: 0,
      offerProperties: [],
      requestProperties: [1],
      offerJailCards: 0,
      requestJailCards: 0,
    },
    players,
    props
  );
  assert.equal(fair.accept, true);

  const unfair = evaluateTradeOffer(
    {
      fromId: 'p1',
      toId: 'p2',
      offerMoney: 50,
      requestMoney: 0,
      offerProperties: [],
      requestProperties: [39],
      offerJailCards: 0,
      requestJailCards: 0,
    },
    players,
    props
  );
  assert.equal(unfair.accept, false);
});

test('net worth and liquidation value calculations are accurate', () => {
  const [p1] = createInitialPlayers(SAMPLE_SETUP);
  const props = createInitialProperties();
  assert.equal(calculateNetWorth(p1, props), STARTING_MONEY);
  for (const id of GROUP_TILES.home) {
    props[id].ownerId = p1.id;
  }
  props[1].houses = 1;
  // 2000 cash + 90 + 110 + 60 house
  assert.equal(calculateNetWorth(p1, props), 2260);
  // 2000 cash + 45 mortgage + 55 mortgage + 30 half house
  assert.equal(calculateLiquidationValue(p1, props), 2130);
  assert.equal(formatMoney(1500), '1.500 ₿');
  assert.equal(formatMoney(-200), '−200 ₿');
});

test('educational data covers all 40 tiles, all 32 cards, glossary, and 3 quiz difficulties', () => {
  for (let id = 0; id < 40; id++) {
    const entry = TILE_EDUCATION[id];
    assert.ok(entry, `Missing TILE_EDUCATION for tile ${id}`);
    assert.ok(entry.whatItIs.length > 10);
    assert.ok(entry.mainRisk.length > 10);
    assert.ok(entry.defense.length > 10);
  }
  for (const card of [...INCIDENT_CARDS, ...AUDIT_CARDS]) {
    assert.ok(CARD_LESSONS[card.id], `Missing CARD_LESSONS for card ${card.id}`);
    assert.ok(CARD_LESSONS[card.id].length > 10);
  }
  assert.ok(GLOSSARY_TERMS.length >= 20);
  const tiers: EducationDifficulty[] = ['basico', 'intermedio', 'avanzado'];
  for (const tier of tiers) {
    const questions = QUIZ_QUESTIONS.filter((q) => q.difficulty === tier);
    assert.ok(questions.length >= 20, `Expected >= 20 questions for ${tier}`);
    for (const q of questions) {
      assert.equal(q.options.length, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
      assert.ok(q.explanation.length > 10);
    }
  }
});

test('quiz picker avoids repeats until exhausted, applies discounts, and summarizes stats', () => {
  const used: string[] = [];
  for (let i = 0; i < 10; i++) {
    const q = pickQuizQuestion('basico', used, () => 0);
    assert.equal(q.difficulty, 'basico');
    assert.equal(used.includes(q.id), false);
    used.push(q.id);
  }
  // Recycled after exhausting pool
  const recycled = pickQuizQuestion('basico', used, () => 0);
  assert.equal(recycled.difficulty, 'basico');

  assert.equal(applyQuizDiscount(200, BUY_QUIZ_DISCOUNT_RATE), 160);
  assert.equal(applyQuizDiscount(200, DEBT_QUIZ_DISCOUNT_RATE), 150);
  assert.equal(applyQuizDiscount(100, 0), 100);

  const empty = summarizeQuizStats(createEmptyQuizStats());
  assert.equal(empty.accuracyPct, 0);
  assert.deepEqual(empty.masteredTopics, []);
  assert.deepEqual(empty.reviewTopics, []);

  const summary = summarizeQuizStats({
    total: 3,
    correct: 2,
    wrong: 1,
    history: [
      { questionId: 'q1', topic: 'Redes', correct: true, context: 'buy' },
      { questionId: 'q2', topic: 'Redes', correct: true, context: 'debt' },
      { questionId: 'q3', topic: 'Normativa', correct: false, context: 'debt' },
    ],
  });
  assert.equal(summary.accuracyPct, 67);
  assert.deepEqual(summary.masteredTopics, ['Redes']);
  assert.deepEqual(summary.reviewTopics, ['Normativa']);
});


test('los textos de casillas y cartas coinciden con las cantidades que se aplican', () => {
  for (const tile of BOARD_TILES) {
    if (tile.taxAmount) assert.ok(tile.description?.includes(`${tile.taxAmount} ₿`), tile.name);
    if (tile.type === 'backbone') assert.ok(tile.description?.includes(BACKBONE_RENTS.join(' / ')), tile.name);
  }
  assert.ok(BOARD_TILES[0].description?.includes(`${GO_SALARY} ₿`));
  assert.ok(BOARD_TILES[10].description?.includes(`${JAIL_BAIL} ₿`));
  for (const { id, text, effect } of [...INCIDENT_CARDS, ...AUDIT_CARDS]) {
    if ('amount' in effect) assert.ok(text.includes(`${effect.amount} ₿`), id);
    if (effect.kind === 'repairs') {
      assert.ok(text.includes(`${effect.perHouse} ₿`) && text.includes(`${effect.perHotel} ₿`), id);
    }
    if (effect.kind === 'move_to' && text.includes('₿')) assert.ok(text.includes(`${GO_SALARY} ₿`), id);
  }
});
