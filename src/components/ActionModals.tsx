import { useState } from 'react';
import { AlertTriangle, FileSearch, Gavel, Trophy, RotateCcw, Banknote, HelpCircle, GraduationCap } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META, CURRENCY } from '../game/boardData';
import { CARD_LESSONS, EDUCATION_DIFFICULTY_META } from '../game/educationData';
import {
  applyQuizDiscount,
  calculateNetWorth,
  formatMoney,
  getCardSummaryTag,
  summarizeQuizStats,
} from '../game/rules';
import {
  AuctionState,
  EducationDifficulty,
  GameCard,
  PendingDebt,
  Player,
  PropertyState,
  QuizStats,
} from '../game/types';
import { TokenIcon } from './Icons';

export function BuyPropertyModal({
  tileId,
  player,
  discount = 0,
  quizAvailable = false,
  onStartQuiz,
  onBuy,
  onAuction,
  onOpenManage,
}: {
  tileId: number;
  player: Player;
  discount?: number;
  quizAvailable?: boolean;
  onStartQuiz?: () => void;
  onBuy: () => void;
  onAuction: () => void;
  onOpenManage: () => void;
}) {
  const tile = BOARD_TILES[tileId];
  const basePrice = tile.price ?? 0;
  const finalPrice = applyQuizDiscount(basePrice, discount);
  const canAfford = player.money >= finalPrice;
  const groupMeta = tile.group ? COLOR_GROUP_META[tile.group] : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label={`Comprar ${tile.name}`}
    >
      <div className="animate-modal-in w-full max-w-sm bg-[#0e172a] border border-[#2e4166] rounded-lg shadow-2xl overflow-hidden">
        <div
          className="px-5 py-3.5 text-center border-b border-white/10"
          style={{
            backgroundColor: groupMeta ? groupMeta.hex : '#17233b',
            color: tile.group === 'yellow' || tile.group === 'lightblue' ? '#0f172a' : '#f8fafc',
          }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
            Propiedad libre
          </p>
          <h2 className="font-display font-bold text-xl leading-tight mt-0.5">{tile.name}</h2>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Precio</span>
            <div className="text-right font-mono-num">
              {discount > 0 && (
                <span className="text-xs text-slate-500 line-through mr-2">
                  {formatMoney(basePrice)}
                </span>
              )}
              <span className={`text-lg font-bold ${discount > 0 ? 'text-emerald-300' : 'text-white'}`}>
                {formatMoney(finalPrice)}
              </span>
              {discount > 0 && (
                <span className="block text-[11px] text-emerald-300">
                  Descuento educativo −{Math.round(discount * 100)}%
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Tu saldo ({player.name})</span>
            <span className={`font-mono-num font-semibold ${canAfford ? 'text-emerald-300' : 'text-rose-400'}`}>
              {formatMoney(player.money)}
            </span>
          </div>
          {tile.rents && (
            <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-[#1e2d48]">
              <span>Alquiler base</span>
              <span className="font-mono-num">{formatMoney(tile.rents[0])} · {formatMoney(tile.rents[0] * 2)} con el grupo</span>
            </div>
          )}

          {quizAvailable && onStartQuiz && (
            <button
              type="button"
              onClick={onStartQuiz}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#11253f] border border-cyan-400/60 text-cyan-200 hover:bg-[#173257] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              Responder reto (−20% de descuento)
            </button>
          )}

          {!canAfford && (
            <button
              type="button"
              onClick={onOpenManage}
              className="w-full px-3 py-2 text-xs font-semibold rounded-md bg-[#16233d] border border-[#2a3d63] text-slate-100 hover:bg-[#1e3054] cursor-pointer"
            >
              Hipotecar o vender para reunir dinero
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onBuy}
              disabled={!canAfford}
              className="px-4 py-2.5 text-sm font-bold rounded-md bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Comprar
            </button>
            <button
              type="button"
              onClick={onAuction}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-md bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <Gavel className="w-4 h-4" />
              Subastar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuctionModal({
  auction,
  players,
  onBid,
  onPass,
}: {
  auction: AuctionState;
  players: Player[];
  onBid: (amount: number) => void;
  onPass: () => void;
}) {
  const tile = BOARD_TILES[auction.tileId];
  const currentBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  const currentBidder = players.find((p) => p.id === currentBidderId);
  const highestBidder = auction.highestBidderId
    ? players.find((p) => p.id === auction.highestBidderId)
    : null;
  const minBid = auction.highestBid + 10;
  const [customBid, setCustomBid] = useState(String(minBid));

  const bid = Number(customBid);
  const isHumanTurn = currentBidder && !currentBidder.isBot;
  const bidIsValid = Number.isInteger(bid) && bid >= minBid && bid <= (currentBidder?.money ?? 0);
  const groupMeta = tile.group ? COLOR_GROUP_META[tile.group] : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label={`Subasta de ${tile.name}`}
    >
      <div className="w-full max-w-md bg-[#0e172a] border border-amber-500/50 rounded-lg shadow-2xl overflow-hidden">
        <div
          className="px-5 py-3 text-center border-b border-white/10"
          style={{
            backgroundColor: groupMeta ? groupMeta.hex : '#1f2d47',
            color: tile.group === 'yellow' || tile.group === 'lightblue' ? '#0f172a' : '#f8fafc',
          }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-90 flex items-center justify-center gap-1.5">
            <Gavel className="w-3.5 h-3.5" />
            Subasta pública
          </p>
          <h2 className="font-display font-bold text-lg">{tile.name}</h2>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm bg-[#09101f] border border-[#22314f] rounded-md p-3">
            <div>
              <span className="text-xs text-slate-400 block">Puja actual</span>
              <span className="font-mono-num text-lg font-bold text-amber-300">
                {formatMoney(auction.highestBid)}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Líder</span>
              <span className="text-sm font-semibold text-white truncate block">
                {highestBidder ? highestBidder.name : 'Sin pujas'}
              </span>
            </div>
          </div>

          {currentBidder && (
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <TokenIcon token={currentBidder.token} color={currentBidder.color} size={18} />
                <span className="font-semibold text-slate-100">
                  Turno: {currentBidder.name}
                </span>
              </div>
              <span className="font-mono-num text-xs text-slate-300">
                Saldo: {formatMoney(currentBidder.money)}
              </span>
            </div>
          )}

          {isHumanTurn ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-2">
                {[10, 25, 50, 100].map((inc) => {
                  const amount = auction.highestBid + inc;
                  const ok = currentBidder.money >= amount;
                  return (
                    <button
                      key={inc}
                      type="button"
                      disabled={!ok}
                      onClick={() => onBid(amount)}
                      className="flex-1 px-2.5 py-2 font-mono-num text-xs font-semibold rounded bg-[#16233d] border border-[#2d4166] text-slate-100 hover:bg-[#1f3154] disabled:opacity-35 cursor-pointer"
                    >
                      +{inc} ({amount}{CURRENCY})
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={minBid}
                  max={currentBidder.money}
                  value={customBid}
                  onChange={(e) => setCustomBid(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && bidIsValid && onBid(bid)}
                  aria-label="Cantidad de puja personalizada"
                  className="flex-1 min-w-0 px-3 py-2 font-mono-num text-sm rounded bg-[#070d1a] border border-[#263654] text-white"
                />
                <button
                  type="button"
                  disabled={!bidIsValid}
                  onClick={() => onBid(bid)}
                  className="px-4 py-2 text-sm font-bold rounded bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-35 cursor-pointer whitespace-nowrap"
                >
                  Pujar
                </button>
                <button
                  type="button"
                  onClick={onPass}
                  className="px-4 py-2 text-sm font-semibold rounded bg-[#1c2638] text-slate-200 hover:bg-[#27354d] cursor-pointer whitespace-nowrap"
                >
                  Pasar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-center text-sm text-amber-200 py-2">
              {currentBidder?.name} está evaluando su puja…
            </p>
          )}

          <div className="text-xs text-slate-400 flex flex-wrap gap-x-2 gap-y-1 pt-2 border-t border-[#1d2b45]">
            <span>Activos:</span>
            {auction.activeBidderIds.map((id) => {
              const p = players.find((pl) => pl.id === id);
              return p ? (
                <span key={id} className={id === currentBidderId ? 'text-white font-semibold' : ''}>
                  {p.name}
                </span>
              ) : null;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CardRevealModal({
  card,
  player,
  onConfirm,
}: {
  card: GameCard;
  player: Player;
  onConfirm: () => void;
}) {
  const isIncident = card.deck === 'incident';
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label={`Carta de ${isIncident ? 'Incidente' : 'Auditoría'}: ${card.title}`}
    >
      <div
        className={`animate-modal-in w-full max-w-sm rounded-lg shadow-2xl overflow-hidden border-2 ${
          isIncident
            ? 'bg-[#191214] border-amber-500/75'
            : 'bg-[#0b1829] border-cyan-400/75'
        }`}
      >
        <div
          className={`px-5 py-3 flex items-center justify-between border-b ${
            isIncident ? 'border-amber-500/30 text-amber-300' : 'border-cyan-500/30 text-cyan-300'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-display font-bold tracking-wide text-sm uppercase">
            {isIncident ? <AlertTriangle className="w-4 h-4" /> : <FileSearch className="w-4 h-4" />}
            {isIncident ? 'INCIDENTE' : 'AUDITORÍA'}
          </span>
          <span className="font-mono-num text-xs text-slate-300">{player.name}</span>
        </div>

        <div className="p-5 space-y-3 text-center">
          <h2 className="font-display font-bold text-xl text-white leading-tight">{card.title}</h2>
          <p className="text-sm text-slate-200 leading-relaxed">{card.text}</p>
          <p className="font-mono-num text-xs font-semibold text-amber-300 pt-1">
            Efecto: {getCardSummaryTag(card)}
          </p>
          {CARD_LESSONS[card.id] && (
            <div
              className={`mt-2 p-2.5 rounded border text-left text-[11px] leading-relaxed ${
                isIncident
                  ? 'bg-[#24181b] border-amber-500/30 text-amber-100/90'
                  : 'bg-[#0e2138] border-cyan-500/30 text-cyan-100/90'
              }`}
            >
              <span className="font-semibold block mb-0.5 text-white">Lección práctica</span>
              {CARD_LESSONS[card.id]}
            </div>
          )}
        </div>

        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full py-2.5 text-sm font-bold rounded-md text-slate-950 transition-colors cursor-pointer ${
              isIncident ? 'bg-amber-400 hover:bg-amber-300' : 'bg-cyan-400 hover:bg-cyan-300'
            }`}
          >
            Aplicar carta
          </button>
        </div>
      </div>
    </div>
  );
}

export function DebtModal({
  debt,
  debtor,
  creditor,
  quizAvailable = false,
  onStartQuiz,
  onPay,
  onOpenManage,
  onBankrupt,
}: {
  debt: PendingDebt;
  debtor: Player;
  creditor?: Player;
  quizAvailable?: boolean;
  onStartQuiz?: () => void;
  onPay: () => void;
  onOpenManage: () => void;
  onBankrupt: () => void;
}) {
  const canPayNow = debtor.money >= debt.amount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label="Pago pendiente"
    >
      <div className="animate-modal-in w-full max-w-sm bg-[#161018] border border-rose-500/70 rounded-lg shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-rose-500/30 flex items-center gap-2 text-rose-300">
          <Banknote className="w-5 h-5" />
          <h2 className="font-display font-bold text-lg">
            {canPayNow ? 'Pago requerido' : 'Deuda pendiente'}
          </h2>
        </div>

        <div className="p-5 space-y-3 text-sm">
          <p className="text-slate-200">{debt.concept}</p>
          <div className="bg-[#0d0a12] border border-[#3a2232] rounded p-3 space-y-1.5 font-mono-num">
            <div className="flex justify-between">
              <span className="font-sans text-slate-400">Importe</span>
              <span className="text-rose-300 font-bold">{formatMoney(debt.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-400">Saldo actual</span>
              <span className={canPayNow ? 'text-emerald-300' : 'text-amber-300'}>
                {formatMoney(debtor.money)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="font-sans text-slate-400">Acreedor</span>
              <span className="font-sans text-slate-200">{creditor ? creditor.name : debt.payEach ? 'Los demás jugadores' : 'Banco'}</span>
            </div>
          </div>

          {quizAvailable && onStartQuiz && (
            <button
              type="button"
              onClick={onStartQuiz}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#11253f] border border-cyan-400/60 text-cyan-200 hover:bg-[#173257] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              Responder reto (−25% en el pago)
            </button>
          )}

          <div className="space-y-2 pt-1">
            {canPayNow ? (
              <button
                type="button"
                onClick={onPay}
                className="w-full py-2.5 text-sm font-bold rounded-md bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer"
              >
                Pagar {formatMoney(debt.amount)}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenManage}
                  className="w-full py-2.5 text-sm font-bold rounded-md bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  Vender mejoras / Hipotecar
                </button>
                <button
                  type="button"
                  onClick={onBankrupt}
                  className="w-full py-2 text-sm font-semibold rounded-md bg-rose-600/80 text-white hover:bg-rose-600 cursor-pointer"
                >
                  Declararse en bancarrota
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function VictoryModal({
  winner,
  players,
  properties,
  round,
  quizStats,
  educationDifficulty,
  onNewGame,
}: {
  winner: Player;
  players: Player[];
  properties: Record<number, PropertyState>;
  round: number;
  quizStats: QuizStats;
  educationDifficulty: EducationDifficulty;
  onNewGame: () => void;
}) {
  const ranked = [...players].sort((a, b) => {
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return calculateNetWorth(b, properties) - calculateNetWorth(a, properties);
  });
  const learning = summarizeQuizStats(quizStats);
  const byPlayer = players
    .map((p) => {
      const answers = quizStats.history.filter((r) => r.playerId === p.id);
      return { ...p, answered: answers.length, right: answers.filter((r) => r.correct).length };
    })
    .filter((p) => p.answered > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label={`Victoria de ${winner.name}`}
    >
      <div className="animate-modal-in w-full max-w-md bg-[#0e172a] border-2 border-cyan-400/70 rounded-lg shadow-2xl overflow-hidden text-center">
        <div className="px-6 py-5 bg-[#0a1222] border-b border-[#1f2e4b]">
          <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-2" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
            Partida finalizada
          </p>
          <h2 className="font-display font-extrabold text-3xl text-white mt-1">
            ¡{winner.name} gana!
          </h2>
          <p className="font-mono-num text-xs text-slate-400 mt-1">
            {round} rondas · Patrimonio {formatMoney(calculateNetWorth(winner, properties))}
          </p>
        </div>

        <div className="p-5 space-y-4 text-left max-h-[60vh] overflow-y-auto thin-scroll">
          <div className="space-y-2">
            {ranked.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-3 py-2 rounded bg-[#09101f] border border-[#1d2c48] text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-num text-xs text-slate-400 w-4">{idx + 1}.</span>
                  <TokenIcon token={p.token} color={p.color} size={16} />
                  <span className={`truncate ${p.bankrupt ? 'text-slate-500 line-through' : 'text-slate-100 font-medium'}`}>
                    {p.name}
                  </span>
                </div>
                <span className="font-mono-num text-xs text-slate-300 shrink-0">
                  {p.bankrupt ? 'Bancarrota' : formatMoney(calculateNetWorth(p, properties))}
                </span>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-md bg-[#0b1528] border border-cyan-500/35 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-cyan-200">
                <GraduationCap className="w-4 h-4" />
                Resumen de aprendizaje
              </span>
              <span className="font-mono-num text-[11px] text-slate-400">
                Nivel {EDUCATION_DIFFICULTY_META[educationDifficulty].label}
              </span>
            </div>

            {quizStats.total > 0 ? (
              <>
                <div className="grid grid-cols-3 gap-2 font-mono-num text-center pt-1">
                  <div className="p-2 rounded bg-[#070e1c] border border-[#1e2f4f]">
                    <span className="text-base font-bold text-cyan-300 block">{learning.accuracyPct}%</span>
                    <span className="font-sans text-[10px] text-slate-400">Precisión</span>
                  </div>
                  <div className="p-2 rounded bg-[#070e1c] border border-[#1e2f4f]">
                    <span className="text-base font-bold text-emerald-300 block">{quizStats.correct}</span>
                    <span className="font-sans text-[10px] text-slate-400">Aciertos</span>
                  </div>
                  <div className="p-2 rounded bg-[#070e1c] border border-[#1e2f4f]">
                    <span className="text-base font-bold text-rose-300 block">{quizStats.wrong}</span>
                    <span className="font-sans text-[10px] text-slate-400">Fallos</span>
                  </div>
                </div>

                {byPlayer.length > 1 && (
                  <ul className="space-y-1 text-slate-300">
                    {byPlayer.map((p) => (
                      <li key={p.id} className="flex justify-between gap-2">
                        <span className="truncate">{p.name}</span>
                        <span className="font-mono-num shrink-0">
                          {p.right} de {p.answered}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {learning.masteredTopics.length > 0 && (
                  <p className="text-slate-300 leading-relaxed">
                    <span className="text-emerald-300 font-semibold">Dominados:</span>{' '}
                    {learning.masteredTopics.join(', ')}.
                  </p>
                )}
                {learning.reviewTopics.length > 0 && (
                  <p className="text-slate-300 leading-relaxed">
                    <span className="text-amber-300 font-semibold">Para repasar:</span>{' '}
                    {learning.reviewTopics.join(', ')}.
                  </p>
                )}
              </>
            ) : (
              <p className="text-slate-400">
                No se respondieron retos educativos durante esta partida.
              </p>
            )}
          </div>
        </div>

        <div className="px-5 pb-5">
          <button
            type="button"
            data-start="true"
            onClick={onNewGame}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-md bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Nueva partida
          </button>
        </div>
      </div>
    </div>
  );
}
