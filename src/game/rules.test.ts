import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIT_CARDS, BOARD_TILES, GROUP_TILES, INCIDENT_CARDS, STARTING_MONEY } from './boardData';
import {
  calculateLiquidationValue,
  calculateNetWorth,
  calculateRent,
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  createInitialPlayers,
  createInitialProperties,
  evaluateTradeOffer,
  findNearestTile,
  formatMoney,
  getTileGridPlacement,
  getUnmortgageCost,
  movePlayerSteps,
  ownsFullGroup,
} from './rules';
import { PlayerSetupConfig } from './types';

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

test('rent calculation handles base, monopoly double, houses, backbones, services, and mortgage', () => {
  const props = createInitialProperties();
  // Unowned -> 0
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 0);

  // Single brown property -> base rent
  props[1].ownerId = 'p1';
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 2);

  // Full brown monopoly -> double base rent
  props[3].ownerId = 'p1';
  assert.equal(ownsFullGroup('p1', 'brown', props), true);
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 4);

  // Mortgaged property -> 0 rent
  props[1].mortgaged = true;
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 0);
  props[1].mortgaged = false;

  // Houses & hotel
  props[1].houses = 2;
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 30);
  props[1].houses = 5;
  assert.equal(calculateRent(BOARD_TILES[1], props, 7), 250);

  // Backbones 25 / 50 / 100 / 200
  props[5].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 25);
  assert.equal(calculateRent(BOARD_TILES[5], props, 6, { doubleBackbone: true }), 50);
  props[15].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 50);
  props[25].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 100);
  props[35].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[5], props, 6), 200);

  // Services 4x / 10x dice
  props[12].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[12], props, 8), 32);
  props[28].ownerId = 'p2';
  assert.equal(calculateRent(BOARD_TILES[12], props, 8), 80);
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
  props[6].ownerId = p1.id; // price 100 -> mortgage 50 -> unmortgage 55
  assert.equal(canMortgage(p1.id, 6, props).allowed, true);
  props[6].mortgaged = true;
  assert.equal(getUnmortgageCost(BOARD_TILES[6]), 55);
  assert.equal(canUnmortgage(p1, 6, props).allowed, true);
  p1.money = 40;
  assert.equal(canUnmortgage(p1, 6, props).allowed, false);
});

test('trade evaluator accepts fair offers and rejects lopsided offers', () => {
  const players = createInitialPlayers(SAMPLE_SETUP);
  const props = createInitialProperties();
  props[1].ownerId = 'p2'; // Router Doméstico (60)
  props[39].ownerId = 'p2'; // Búnker Cuántico (400)

  const fair = evaluateTradeOffer(
    {
      fromId: 'p1',
      toId: 'p2',
      offerMoney: 70,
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
  for (const id of GROUP_TILES.brown) {
    props[id].ownerId = p1.id;
  }
  props[1].houses = 1;
  // 1500 cash + 60 + 60 + 50 house
  assert.equal(calculateNetWorth(p1, props), 1670);
  // 1500 cash + 30 mortgage + 30 mortgage + 25 half house
  assert.equal(calculateLiquidationValue(p1, props), 1585);
  assert.equal(formatMoney(1500), '1.500 ₿');
  assert.equal(formatMoney(-200), '−200 ₿');
});
