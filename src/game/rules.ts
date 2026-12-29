import {
  BACKBONE_IDS,
  BACKBONE_RENTS,
  BOARD_TILES,
  SERVICE_MULTIPLIERS,
  COLOR_GROUP_META,
  CURRENCY,
  GROUP_TILES,
  SERVICE_IDS,
  STARTING_MONEY,
} from './boardData';
import { QUIZ_QUESTIONS } from './quizData';
import {
  BoardSide,
  ColorGroup,
  EducationDifficulty,
  GameCard,
  Player,
  PlayerSetupConfig,
  PropertyState,
  QuizQuestion,
  QuizStats,
  TileData,
  TradeOffer,
} from './types';

export function formatMoney(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '−' : ''}${absFormatted} ${CURRENCY}`;
}

export function isOwnableTile(tile: TileData): boolean {
  return tile.type === 'property' || tile.type === 'backbone' || tile.type === 'service';
}

export function getMortgageValue(tile: TileData): number {
  if (tile.mortgageValue !== undefined) return tile.mortgageValue;
  return tile.price ? Math.floor(tile.price / 2) : 0;
}

/** Unmortgage cost = 50% mortgage value + 10% interest (rounded up to nearest integer). */
export function getUnmortgageCost(tile: TileData): number {
  const m = getMortgageValue(tile);
  return m + Math.ceil(m * 0.1 - 1e-9);
}

/**
 * Maps tile index 0..39 to CSS Grid row/column (1-indexed, 11x11 board)
 * and which side of the board it sits on (color bar faces inward).
 */
export function getTileGridPlacement(tileId: number): {
  row: number;
  col: number;
  side: BoardSide;
} {
  if (tileId === 0) return { row: 11, col: 11, side: 'corner' };
  if (tileId >= 1 && tileId <= 9) return { row: 11, col: 11 - tileId, side: 'bottom' };
  if (tileId === 10) return { row: 11, col: 1, side: 'corner' };
  if (tileId >= 11 && tileId <= 19) return { row: 11 - (tileId - 10), col: 1, side: 'left' };
  if (tileId === 20) return { row: 1, col: 1, side: 'corner' };
  if (tileId >= 21 && tileId <= 29) return { row: 1, col: 1 + (tileId - 20), side: 'top' };
  if (tileId === 30) return { row: 1, col: 11, side: 'corner' };
  return { row: 1 + (tileId - 30), col: 11, side: 'right' };
}

export function createInitialProperties(): Record<number, PropertyState> {
  const props: Record<number, PropertyState> = {};
  for (const tile of BOARD_TILES) {
    if (isOwnableTile(tile)) {
      props[tile.id] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }
  return props;
}

export function createInitialPlayers(configs: PlayerSetupConfig[]): Player[] {
  return configs.map((c) => ({
    id: c.id,
    name: c.name.trim() || 'Jugador',
    token: c.token,
    color: c.color,
    isBot: c.isBot,
    money: STARTING_MONEY,
    position: 0,
    inJail: false,
    jailTurns: 0,
    getOutOfJailCards: 0,
    bankrupt: false,
  }));
}

export function shuffleIds(ids: string[], rng: () => number = Math.random): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function movePlayerSteps(
  position: number,
  steps: number
): { newPosition: number; passedGo: boolean } {
  const raw = position + steps;
  const passedGo = steps > 0 && raw >= 40;
  const newPosition = ((raw % 40) + 40) % 40;
  return { newPosition, passedGo };
}

export function findNearestTile(position: number, candidates: number[]): number {
  let best = candidates[0];
  let bestDist = 40;
  for (const id of candidates) {
    const dist = (id - position + 40) % 40;
    if (dist > 0 && dist < bestDist) {
      bestDist = dist;
      best = id;
    }
  }
  return best;
}

export function ownsFullGroup(
  playerId: string,
  group: ColorGroup,
  properties: Record<number, PropertyState>
): boolean {
  const ids = GROUP_TILES[group];
  return ids.every((id) => properties[id]?.ownerId === playerId);
}

export function groupHasAnyMortgage(
  group: ColorGroup,
  properties: Record<number, PropertyState>
): boolean {
  return GROUP_TILES[group].some((id) => properties[id]?.mortgaged);
}

export function groupHasAnyHouses(
  group: ColorGroup,
  properties: Record<number, PropertyState>
): boolean {
  return GROUP_TILES[group].some((id) => (properties[id]?.houses ?? 0) > 0);
}

export function countOwnedBackbones(
  playerId: string,
  properties: Record<number, PropertyState>
): number {
  return BACKBONE_IDS.filter((id) => properties[id]?.ownerId === playerId).length;
}

export function countOwnedServices(
  playerId: string,
  properties: Record<number, PropertyState>
): number {
  return SERVICE_IDS.filter((id) => properties[id]?.ownerId === playerId).length;
}

export function calculateRent(
  tile: TileData,
  properties: Record<number, PropertyState>,
  diceTotal: number,
  options?: { doubleBackbone?: boolean; forceServiceMax?: boolean }
): number {
  const state = properties[tile.id];
  if (!state || !state.ownerId || state.mortgaged) return 0;

  if (tile.type === 'backbone') {
    const count = countOwnedBackbones(state.ownerId, properties);
    const base = BACKBONE_RENTS[Math.min(4, Math.max(1, count)) - 1];
    return options?.doubleBackbone ? base * 2 : base;
  }

  if (tile.type === 'service') {
    const count = countOwnedServices(state.ownerId, properties);
    const mult = options?.forceServiceMax || count >= 2 ? SERVICE_MULTIPLIERS.both : SERVICE_MULTIPLIERS.one;
    return Math.max(1, diceTotal) * mult;
  }

  if (tile.type === 'property' && tile.rents && tile.group) {
    const houses = state.houses;
    if (houses > 0) {
      return tile.rents[Math.min(5, houses)];
    }
    const base = tile.rents[0];
    return ownsFullGroup(state.ownerId, tile.group, properties) ? base * 2 : base;
  }

  return 0;
}

/**
 * Even-building rule:
 * - Must own the entire color group.
 * - No property in the group may be mortgaged.
 * - Target property must have < 5 improvements (4 Nodos + 1 Búnker).
 * - Target property cannot exceed min(houses in group).
 */
export function canBuildHouse(
  player: Player,
  tileId: number,
  properties: Record<number, PropertyState>
): { allowed: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  if (!tile || tile.type !== 'property' || !tile.group || !tile.houseCost) {
    return { allowed: false, reason: 'No edificable' };
  }
  const prop = properties[tileId];
  if (!prop || prop.ownerId !== player.id) {
    return { allowed: false, reason: 'No te pertenece' };
  }
  if (!ownsFullGroup(player.id, tile.group, properties)) {
    return { allowed: false, reason: 'Necesitas el grupo completo' };
  }
  if (groupHasAnyMortgage(tile.group, properties)) {
    return { allowed: false, reason: 'Hay propiedades hipotecadas en el grupo' };
  }
  if (prop.houses >= 5) {
    return { allowed: false, reason: 'Ya tiene Búnker (máximo)' };
  }
  const groupHouses = GROUP_TILES[tile.group].map((id) => properties[id]?.houses ?? 0);
  const minHouses = Math.min(...groupHouses);
  if (prop.houses > minHouses) {
    return { allowed: false, reason: 'Construcción uniforme requerida' };
  }
  if (player.money < tile.houseCost) {
    return { allowed: false, reason: `Faltan ${tile.houseCost - player.money} ${CURRENCY}` };
  }
  return { allowed: true };
}

/**
 * Even-selling rule:
 * - Target property must have >= 1 improvement.
 * - Target property must equal max(houses in group).
 */
export function canSellHouse(
  playerId: string,
  tileId: number,
  properties: Record<number, PropertyState>
): { allowed: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  if (!tile || tile.type !== 'property' || !tile.group) {
    return { allowed: false, reason: 'Sin mejoras' };
  }
  const prop = properties[tileId];
  if (!prop || prop.ownerId !== playerId) {
    return { allowed: false, reason: 'No te pertenece' };
  }
  if (prop.houses <= 0) {
    return { allowed: false, reason: 'No hay mejoras' };
  }
  const groupHouses = GROUP_TILES[tile.group].map((id) => properties[id]?.houses ?? 0);
  const maxHouses = Math.max(...groupHouses);
  if (prop.houses < maxHouses) {
    return { allowed: false, reason: 'Vende de forma uniforme' };
  }
  return { allowed: true };
}

export function canMortgage(
  playerId: string,
  tileId: number,
  properties: Record<number, PropertyState>
): { allowed: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  if (!tile || !isOwnableTile(tile)) return { allowed: false, reason: 'No hipotecable' };
  const prop = properties[tileId];
  if (!prop || prop.ownerId !== playerId) return { allowed: false, reason: 'No te pertenece' };
  if (prop.mortgaged) return { allowed: false, reason: 'Ya hipotecada' };
  if (tile.group && groupHasAnyHouses(tile.group, properties)) {
    return { allowed: false, reason: 'Vende antes las mejoras del grupo' };
  }
  return { allowed: true };
}

export function canUnmortgage(
  player: Player,
  tileId: number,
  properties: Record<number, PropertyState>
): { allowed: boolean; reason?: string; cost: number } {
  const tile = BOARD_TILES[tileId];
  const cost = tile ? getUnmortgageCost(tile) : 0;
  if (!tile || !isOwnableTile(tile)) return { allowed: false, reason: 'Inválida', cost };
  const prop = properties[tileId];
  if (!prop || prop.ownerId !== player.id) return { allowed: false, reason: 'No te pertenece', cost };
  if (!prop.mortgaged) return { allowed: false, reason: 'No está hipotecada', cost };
  if (player.money < cost) return { allowed: false, reason: `Necesitas ${cost} ${CURRENCY}`, cost };
  return { allowed: true, cost };
}

export function countPlayerRepairs(
  playerId: string,
  properties: Record<number, PropertyState>
): { houses: number; hotels: number } {
  let houses = 0;
  let hotels = 0;
  for (const prop of Object.values(properties)) {
    if (prop.ownerId === playerId) {
      if (prop.houses === 5) hotels += 1;
      else houses += prop.houses;
    }
  }
  return { houses, hotels };
}

export function calculateNetWorth(
  player: Player,
  properties: Record<number, PropertyState>
): number {
  let total = player.money;
  for (const tile of BOARD_TILES) {
    const prop = properties[tile.id];
    if (!prop || prop.ownerId !== player.id) continue;
    const price = tile.price ?? 0;
    total += prop.mortgaged ? Math.floor(price / 2) : price;
    if (prop.houses > 0 && tile.houseCost) {
      total += prop.houses * tile.houseCost;
    }
  }
  return total;
}

/** Max liquidation value a player can raise by selling all improvements & mortgaging unmortgaged assets. */
export function calculateLiquidationValue(
  player: Player,
  properties: Record<number, PropertyState>
): number {
  let total = player.money;
  for (const tile of BOARD_TILES) {
    const prop = properties[tile.id];
    if (!prop || prop.ownerId !== player.id) continue;
    if (prop.houses > 0 && tile.houseCost) {
      total += prop.houses * Math.floor(tile.houseCost / 2);
    }
    if (!prop.mortgaged) {
      total += getMortgageValue(tile);
    }
  }
  return total;
}

export function getPlayerProperties(
  playerId: string,
  properties: Record<number, PropertyState>
): TileData[] {
  return BOARD_TILES.filter((t) => properties[t.id]?.ownerId === playerId);
}

/** Calculates estimated strategic value of a property for a player (used by AI trading & bidding). */
export function estimatePropertyValueForPlayer(
  tileId: number,
  playerId: string,
  properties: Record<number, PropertyState>,
  asBuyer: boolean
): number {
  const tile = BOARD_TILES[tileId];
  const prop = properties[tileId];
  if (!tile || !tile.price || !prop) return 0;

  let value = prop.mortgaged ? tile.price * 0.55 : tile.price;

  if (tile.group) {
    const groupIds = GROUP_TILES[tile.group];
    const ownedCount = groupIds.filter((id) => properties[id]?.ownerId === playerId).length;
    if (asBuyer && ownedCount === groupIds.length - 1) {
      // Completar un grupo vale mucho más
      value *= 1.65;
    } else if (!asBuyer && ownedCount === groupIds.length) {
      // Romper un grupo propio sale muy caro
      value *= 1.85;
    } else if (ownedCount >= 1) {
      value *= 1.2;
    }
  }

  if (tile.type === 'backbone') {
    const owned = countOwnedBackbones(playerId, properties);
    value *= 1 + (asBuyer ? owned * 0.16 : Math.max(0, owned - 1) * 0.18);
  }

  if (tile.type === 'service') {
    const owned = countOwnedServices(playerId, properties);
    if ((asBuyer && owned === 1) || (!asBuyer && owned === 2)) value *= 1.35;
  }

  return Math.round(value);
}

/** Motivo por el que un intercambio no puede hacerse, o null si es válido. */
export function getTradeProblem(
  offer: TradeOffer,
  players: Player[],
  properties: Record<number, PropertyState>
): string | null {
  const from = players.find((p) => p.id === offer.fromId);
  const to = players.find((p) => p.id === offer.toId);
  if (!from || !to || from === to || from.bankrupt || to.bankrupt) return 'Jugador no encontrado.';

  const amounts = [offer.offerMoney, offer.requestMoney, offer.offerJailCards, offer.requestJailCards];
  if (amounts.some((n) => !Number.isInteger(n) || n < 0)) return 'Las cantidades no son válidas.';
  if (amounts.every((n) => n === 0) && !offer.offerProperties.length && !offer.requestProperties.length) {
    return 'Añade dinero o propiedades al intercambio.';
  }
  if (offer.offerMoney > from.money) return `${from.name} no dispone de ${formatMoney(offer.offerMoney)}.`;
  if (offer.requestMoney > to.money) return `${to.name} no dispone de ${formatMoney(offer.requestMoney)}.`;
  if (offer.offerJailCards > from.getOutOfJailCards || offer.requestJailCards > to.getOutOfJailCards) {
    return 'No hay cartas Exploit 0-Day suficientes.';
  }
  if (
    offer.offerProperties.some((id) => properties[id]?.ownerId !== from.id) ||
    offer.requestProperties.some((id) => properties[id]?.ownerId !== to.id)
  ) {
    return 'Alguna propiedad ya ha cambiado de dueño.';
  }
  for (const id of [...offer.offerProperties, ...offer.requestProperties]) {
    const group = BOARD_TILES[id].group;
    if (group && groupHasAnyHouses(group, properties)) {
      return 'Vende las mejoras del grupo antes de intercambiar sus propiedades.';
    }
  }
  return null;
}

export function evaluateTradeOffer(
  offer: TradeOffer,
  players: Player[],
  properties: Record<number, PropertyState>
): { accept: boolean; scoreDiff: number; reason: string } {
  const target = players.find((p) => p.id === offer.toId);
  if (!target) return { accept: false, scoreDiff: -999, reason: 'Jugador no encontrado.' };

  const invalid = getTradeProblem(offer, players, properties);
  if (invalid) return { accept: false, scoreDiff: -999, reason: invalid };

  // Value received by target vs value given up by target
  let incoming = offer.offerMoney + offer.offerJailCards * 45;
  for (const id of offer.offerProperties) {
    incoming += estimatePropertyValueForPlayer(id, target.id, properties, true);
  }

  let outgoing = offer.requestMoney + offer.requestJailCards * 50;
  for (const id of offer.requestProperties) {
    outgoing += estimatePropertyValueForPlayer(id, target.id, properties, false);
    // Entregar la pieza que completa el grupo del rival se cobra aparte
    const group = BOARD_TILES[id].group;
    const completesGroup =
      group &&
      GROUP_TILES[group].every(
        (g) => properties[g]?.ownerId === offer.fromId || offer.requestProperties.includes(g)
      );
    if (completesGroup) outgoing += BOARD_TILES[id].price ?? 0;
  }

  const scoreDiff = Math.round(incoming - outgoing);

  // Bot accepts if incoming value is at least 95% of outgoing (or >= -15 if mostly cash-fair)
  const threshold = Math.max(-15, -outgoing * 0.05);
  if (scoreDiff >= threshold && (incoming > 0 || outgoing > 0)) {
    return {
      accept: true,
      scoreDiff,
      reason: `${target.name} acepta el acuerdo: considera que el intercambio es justo (${scoreDiff >= 0 ? '+' : ''}${scoreDiff} ${CURRENCY} valor estimado).`,
    };
  }

  return {
    accept: false,
    scoreDiff,
    reason: `${target.name} rechaza la oferta: exige más valor a cambio (diferencia ${scoreDiff} ${CURRENCY}).`,
  };
}

export function getBotMaxAuctionBid(
  bot: Player,
  tileId: number,
  properties: Record<number, PropertyState>
): number {
  const tile = BOARD_TILES[tileId];
  if (!tile || !tile.price) return 0;
  const strategic = estimatePropertyValueForPlayer(tileId, bot.id, properties, true);
  // Keep a small liquidity reserve unless completing a color group
  const reserve = strategic > tile.price * 1.4 ? 80 : 200;
  const affordable = Math.max(0, bot.money - reserve);
  return Math.min(affordable, Math.round(strategic * 1.05));
}

export function shouldBotBuyProperty(
  bot: Player,
  tileId: number,
  properties: Record<number, PropertyState>
): boolean {
  const tile = BOARD_TILES[tileId];
  if (!tile || !tile.price || bot.money < tile.price) return false;
  const remaining = bot.money - tile.price;
  if (remaining >= 160) return true;
  if (tile.group) {
    const groupIds = GROUP_TILES[tile.group];
    const owned = groupIds.filter((id) => properties[id]?.ownerId === bot.id).length;
    if (owned >= 1 && remaining >= 40) return true;
  }
  return remaining >= 60;
}

export function getGroupColorLabel(group: ColorGroup): string {
  return COLOR_GROUP_META[group].label;
}

export function getCardSummaryTag(card: GameCard): string {
  switch (card.effect.kind) {
    case 'collect':
      return `+${card.effect.amount} ${CURRENCY}`;
    case 'pay':
      return `−${card.effect.amount} ${CURRENCY}`;
    case 'move_to':
      return `Ir a ${BOARD_TILES[card.effect.tileId].shortName}`;
    case 'move_rel':
      return `${card.effect.steps > 0 ? '+' : ''}${card.effect.steps} casillas`;
    case 'nearest_backbone':
      return 'Backbone cercano';
    case 'nearest_service':
      return 'Servicio cercano';
    case 'go_to_jail':
      return 'Cuarentena';
    case 'jail_free':
      return 'Salir gratis';
    case 'repairs':
      return `−${card.effect.perHouse}/Nodo · −${card.effect.perHotel}/Búnker`;
    case 'pay_each':
      return `−${card.effect.amount} ${CURRENCY}/jugador`;
    case 'collect_each':
      return `+${card.effect.amount} ${CURRENCY}/jugador`;
  }
}

export function getActivePlayers(players: Player[]): Player[] {
  return players.filter((p) => !p.bankrupt);
}

export function findNextActivePlayerIndex(players: Player[], fromIndex: number): number {
  const len = players.length;
  for (let i = 1; i <= len; i++) {
    const idx = (fromIndex + i) % len;
    if (!players[idx].bankrupt) return idx;
  }
  return fromIndex;
}

export const BUY_QUIZ_DISCOUNT_RATE = 0.2;
export const DEBT_QUIZ_DISCOUNT_RATE = 0.25;

export function createEmptyQuizStats(): QuizStats {
  return { total: 0, correct: 0, wrong: 0, history: [] };
}

export function pickQuizQuestion(
  difficulty: EducationDifficulty,
  usedIds: string[],
  rng: () => number = Math.random
): QuizQuestion {
  const tierPool = QUIZ_QUESTIONS.filter((q) => q.difficulty === difficulty);
  const pool = tierPool.length > 0 ? tierPool : QUIZ_QUESTIONS;
  const usedSet = new Set(usedIds);
  const unused = pool.filter((q) => !usedSet.has(q.id));
  const candidates = unused.length > 0 ? unused : pool;
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[idx];
}

export function applyQuizDiscount(amount: number, discountRate: number): number {
  if (amount <= 0 || discountRate <= 0) return Math.max(0, Math.round(amount));
  return Math.max(0, Math.round(amount * (1 - Math.min(1, discountRate))));
}

export function summarizeQuizStats(stats: QuizStats): {
  accuracyPct: number;
  masteredTopics: string[];
  reviewTopics: string[];
} {
  const accuracyPct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const topicCounts = new Map<string, { correct: number; wrong: number }>();

  for (const record of stats.history) {
    const current = topicCounts.get(record.topic) ?? { correct: 0, wrong: 0 };
    if (record.correct) current.correct += 1;
    else current.wrong += 1;
    topicCounts.set(record.topic, current);
  }

  const masteredTopics: string[] = [];
  const reviewTopics: string[] = [];
  for (const [topic, counts] of topicCounts.entries()) {
    if (counts.correct > counts.wrong) masteredTopics.push(topic);
    else reviewTopics.push(topic);
  }

  return { accuracyPct, masteredTopics, reviewTopics };
}

