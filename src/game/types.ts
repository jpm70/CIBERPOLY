export type TileType =
  | 'go'
  | 'property'
  | 'backbone'
  | 'service'
  | 'audit'
  | 'incident'
  | 'tax'
  | 'jail'
  | 'parking'
  | 'go_to_jail';

export type ColorGroup =
  | 'home'
  | 'web'
  | 'perimeter'
  | 'identity'
  | 'platform'
  | 'soc'
  | 'critical'
  | 'core';

export type TokenId =
  | 'lock'
  | 'terminal'
  | 'shield'
  | 'bug'
  | 'satellite'
  | 'skull';

export type BoardSide = 'bottom' | 'left' | 'top' | 'right' | 'corner';

export interface TileData {
  id: number;
  name: string;
  shortName: string;
  type: TileType;
  group?: ColorGroup;
  price?: number;
  houseCost?: number;
  /** [base, 1 Nodo, 2 Nodos, 3 Nodos, 4 Nodos, Búnker] */
  rents?: [number, number, number, number, number, number];
  taxAmount?: number;
  mortgageValue?: number;
  description?: string;
}

export interface PropertyState {
  ownerId: string | null;
  /** 0..4 = Nodos (casas), 5 = Búnker (hotel) */
  houses: number;
  mortgaged: boolean;
}

export interface Player {
  id: string;
  name: string;
  token: TokenId;
  color: string;
  isBot: boolean;
  money: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  getOutOfJailCards: number;
  bankrupt: boolean;
}

export type CardDeckType = 'incident' | 'audit';

export type CardEffect =
  | { kind: 'collect'; amount: number }
  | { kind: 'pay'; amount: number }
  | { kind: 'move_to'; tileId: number; collectGo: boolean }
  | { kind: 'move_rel'; steps: number }
  | { kind: 'nearest_backbone'; doubleRent: boolean }
  | { kind: 'nearest_service' }
  | { kind: 'go_to_jail' }
  | { kind: 'jail_free' }
  | { kind: 'repairs'; perHouse: number; perHotel: number }
  | { kind: 'pay_each'; amount: number }
  | { kind: 'collect_each'; amount: number };

export interface GameCard {
  id: string;
  deck: CardDeckType;
  title: string;
  text: string;
  effect: CardEffect;
}

export interface LogEntry {
  id: number;
  turn: number;
  message: string;
  kind: 'info' | 'money' | 'alert' | 'card' | 'trade' | 'jail' | 'win';
  playerId?: string;
}

export interface AuctionState {
  tileId: number;
  highestBid: number;
  highestBidderId: string | null;
  /** Player IDs still active in the auction */
  activeBidderIds: string[];
  /** Index within activeBidderIds whose turn it is to bid */
  currentBidderIndex: number;
  passedIds: string[];
}

export interface TradeOffer {
  fromId: string;
  toId: string;
  offerMoney: number;
  requestMoney: number;
  offerProperties: number[];
  requestProperties: number[];
  offerJailCards: number;
  requestJailCards: number;
}

export interface PendingDebt {
  debtorId: string;
  creditorId: string | null; // null = bank / zero-day pool
  amount: number;
  /** Qué se está pagando, p. ej. «Alquiler de Nodo Tor a Elena» */
  concept: string;
  sendToPool?: boolean;
  /** El importe se reparte entre los demás jugadores activos */
  payEach?: boolean;
}

/** Movimiento en curso. Vive en la partida para poder retomarlo al recargar. */
export interface MoveState {
  playerId: string;
  /** Casillas que faltan; negativo = retroceder */
  remaining: number;
  doubleBackbone?: boolean;
  forceServiceMax?: boolean;
}

export type QuizContext = 'buy' | 'debt';

export interface ActiveQuiz {
  questionId: string;
  playerId: string;
  context: QuizContext;
  subjectLabel: string;
  /** Orden en que se muestran las opciones */
  order: number[];
  /** Opción elegida (índice original) o null si aún no ha respondido */
  selected: number | null;
}

export type TurnPhase =
  | 'pre_roll'
  | 'moving'
  | 'buy_decision'
  | 'auction'
  | 'card_reveal'
  | 'debt'
  | 'post_roll';

export type EducationDifficulty = 'basico' | 'intermedio' | 'avanzado';

export interface QuizQuestion {
  id: string;
  difficulty: EducationDifficulty;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  topic: string;
  correct: boolean;
  context: QuizContext;
  playerId?: string;
}

export interface QuizStats {
  total: number;
  correct: number;
  wrong: number;
  history: QuizAnswerRecord[];
}

export interface GameSettings {
  freeParkingPool: boolean;
  quizEnabled: boolean;
  educationDifficulty: EducationDifficulty;
  /** Rondas de la partida; 0 = hasta que quede un solo jugador */
  roundLimit: number;
}

export interface PlayerSetupConfig {
  id: string;
  name: string;
  isBot: boolean;
  token: TokenId;
  color: string;
}

export type AppScreen = 'title' | 'playing' | 'gameover';

export interface GameSnapshot {
  version: number;
  screen: AppScreen;
  settings: GameSettings;
  players: Player[];
  properties: Record<number, PropertyState>;
  currentPlayerIndex: number;
  turnNumber: number;
  round: number;
  phase: TurnPhase;
  dice: [number, number];
  doublesCount: number;
  hasRolledThisTurn: boolean;
  poolMoney: number;
  incidentDeck: string[];
  auditDeck: string[];
  drawnCard: { card: GameCard; playerId: string } | null;
  pendingTileId: number | null;
  auction: AuctionState | null;
  debt: PendingDebt | null;
  move: MoveState | null;
  /** Casillas pendientes de avanzar al pagar la salida forzosa de Cuarentena */
  resumeMove: number | null;
  quiz: ActiveQuiz | null;
  logs: LogEntry[];
  winnerId: string | null;
  nextLogId: number;
  quizStats: QuizStats;
  usedQuestionIds: string[];
  /** Discount granted for current buy_decision (e.g. 0.2 = 20% off) */
  buyQuizDiscount: number;
  /** Whether quiz was already attempted for current buy_decision or debt */
  quizAttemptedForPhase: boolean;
}
