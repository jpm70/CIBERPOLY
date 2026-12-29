import { useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META, CURRENCY } from '../game/boardData';
import { describeSide } from '../game/engine';
import {
  evaluateTradeOffer,
  formatMoney,
  getPlayerProperties,
  getTradeProblem,
  groupHasAnyHouses,
} from '../game/rules';
import { Player, PropertyState, TradeOffer } from '../game/types';
import { TokenIcon } from './Icons';

interface TradeModalProps {
  currentPlayer: Player;
  players: Player[];
  properties: Record<number, PropertyState>;
  onExecuteTrade: (offer: TradeOffer) => void;
  onClose: () => void;
}

export function TradeModal({
  currentPlayer,
  players,
  properties,
  onExecuteTrade,
  onClose,
}: TradeModalProps) {
  const candidates = players.filter((p) => !p.bankrupt && p.id !== currentPlayer.id);
  const [targetId, setTargetId] = useState(candidates[0]?.id ?? '');
  const [offerMoney, setOfferMoney] = useState(0);
  const [requestMoney, setRequestMoney] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [offerJail, setOfferJail] = useState(0);
  const [requestJail, setRequestJail] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; accepted: boolean } | null>(null);

  /** Oferta a otra persona, a la espera de su respuesta */
  const [pending, setPending] = useState<TradeOffer | null>(null);

  const target = candidates.find((p) => p.id === targetId);
  const myProps = getPlayerProperties(currentPlayer.id, properties);
  const theirProps = target ? getPlayerProperties(target.id, properties) : [];

  const toggleId = (list: number[], id: number, setter: (v: number[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
    setFeedback(null);
  };

  const handlePropose = () => {
    if (!target) return;
    const offer: TradeOffer = {
      fromId: currentPlayer.id,
      toId: target.id,
      offerMoney: Math.max(0, Math.round(offerMoney)),
      requestMoney: Math.max(0, Math.round(requestMoney)),
      offerProperties: offerProps,
      requestProperties: requestProps,
      offerJailCards: offerJail,
      requestJailCards: requestJail,
    };

    const problem = getTradeProblem(offer, players, properties);
    if (problem) {
      setFeedback({ text: problem, accepted: false });
    } else if (!target.isBot) {
      setPending(offer);
    } else {
      const verdict = evaluateTradeOffer(offer, players, properties);
      if (!verdict.accept) return setFeedback({ text: verdict.reason, accepted: false });
      onExecuteTrade(offer);
      onClose();
    }
  };

  if (pending && target) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
        role="dialog"
        aria-modal="true"
        aria-label={`Respuesta de ${target.name}`}
      >
        <div className="animate-modal-in w-full max-w-md bg-[#0e172a] border border-amber-500/60 rounded-lg shadow-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <TokenIcon token={target.token} color={target.color} size={24} />
            <h2 className="font-display font-bold text-lg text-white">{target.name}, ¿aceptas el trato?</h2>
          </div>
          <p className="text-sm text-slate-300">{currentPlayer.name} propone este intercambio. Decide {target.name}.</p>
          <dl className="text-sm space-y-2 bg-[#09101f] border border-[#22314f] rounded-md p-3">
            <div>
              <dt className="text-xs text-emerald-300">Recibes</dt>
              <dd className="text-white">
                {describeSide(pending.offerProperties, pending.offerMoney, pending.offerJailCards)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-rose-300">Entregas</dt>
              <dd className="text-white">
                {describeSide(pending.requestProperties, pending.requestMoney, pending.requestJailCards)}
              </dd>
            </div>
          </dl>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPending(null);
                setFeedback({ text: `${target.name} rechaza el trato.`, accepted: false });
              }}
              className="py-2.5 text-sm font-semibold rounded-md bg-[#1c2638] text-slate-200 hover:bg-[#27354d] cursor-pointer"
            >
              Rechazar
            </button>
            <button
              type="button"
              onClick={() => {
                onExecuteTrade(pending);
                onClose();
              }}
              className="py-2.5 text-sm font-bold rounded-md bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Negociar intercambio"
    >
      <div
        className="animate-modal-in w-full max-w-2xl bg-[#0e172a] border border-[#2b3c5f] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1e2d48] bg-[#0a1120]">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-cyan-400" />
            <h2 className="font-display font-bold text-lg text-white">Negociar intercambio</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar negociación"
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-[#182540] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto thin-scroll space-y-4 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400 mr-1">Negociar con:</span>
            {candidates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setTargetId(c.id);
                  setRequestProps([]);
                  setRequestMoney(0);
                  setRequestJail(0);
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                  c.id === targetId
                    ? 'bg-[#192946] border-cyan-400 text-white'
                    : 'bg-[#09101f] border-[#22314f] text-slate-300 hover:border-slate-500'
                }`}
              >
                <TokenIcon token={c.token} color={c.color} size={14} />
                {c.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* My Offer */}
            <div className="bg-[#09101f] border border-[#22314f] rounded-md p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-300">Tú ofreces ({currentPlayer.name})</span>
                <span className="font-mono-num text-slate-400">{formatMoney(currentPlayer.money)}</span>
              </div>

              <label className="block text-xs text-slate-400">
                CiberCréditos ({CURRENCY})
                <input
                  type="number"
                  min={0}
                  max={currentPlayer.money}
                  step={10}
                  value={offerMoney}
                  onChange={(e) => {
                    setOfferMoney(Number(e.target.value));
                    setFeedback(null);
                  }}
                  className="mt-1 w-full px-2.5 py-1.5 font-mono-num text-sm rounded bg-[#0e172a] border border-[#263654] text-white"
                />
              </label>

              {currentPlayer.getOutOfJailCards > 0 && (
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offerJail > 0}
                    onChange={(e) => {
                      setOfferJail(e.target.checked ? 1 : 0);
                      setFeedback(null);
                    }}
                    className="accent-cyan-400"
                  />
                  Incluir carta Exploit 0-Day
                </label>
              )}

              <div className="space-y-1 max-h-40 overflow-y-auto thin-scroll">
                {myProps.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin propiedades</p>
                ) : (
                  myProps.map((t) => {
                    const selected = offerProps.includes(t.id);
                    const hasHouses = t.group ? groupHasAnyHouses(t.group, properties) : false;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={hasHouses}
                        onClick={() => toggleId(offerProps, t.id, setOfferProps)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          selected
                            ? 'bg-cyan-500/20 border-cyan-400 text-white'
                            : 'bg-[#0e172a] border-[#202f4c] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: t.group ? COLOR_GROUP_META[t.group].hex : '#64748b' }}
                          />
                          <span className="truncate">{t.shortName}</span>
                        </span>
                        <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                          {t.price}{CURRENCY}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Request */}
            <div className="bg-[#09101f] border border-[#22314f] rounded-md p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-300">Pides ({target?.name})</span>
                <span className="font-mono-num text-slate-400">{target ? formatMoney(target.money) : ''}</span>
              </div>

              <label className="block text-xs text-slate-400">
                CiberCréditos ({CURRENCY})
                <input
                  type="number"
                  min={0}
                  max={target?.money ?? 0}
                  step={10}
                  value={requestMoney}
                  onChange={(e) => {
                    setRequestMoney(Number(e.target.value));
                    setFeedback(null);
                  }}
                  className="mt-1 w-full px-2.5 py-1.5 font-mono-num text-sm rounded bg-[#0e172a] border border-[#263654] text-white"
                />
              </label>

              {target && target.getOutOfJailCards > 0 && (
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requestJail > 0}
                    onChange={(e) => {
                      setRequestJail(e.target.checked ? 1 : 0);
                      setFeedback(null);
                    }}
                    className="accent-amber-400"
                  />
                  Pedir carta Exploit 0-Day
                </label>
              )}

              <div className="space-y-1 max-h-40 overflow-y-auto thin-scroll">
                {theirProps.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin propiedades</p>
                ) : (
                  theirProps.map((t) => {
                    const selected = requestProps.includes(t.id);
                    const hasHouses = t.group ? groupHasAnyHouses(t.group, properties) : false;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={hasHouses}
                        onClick={() => toggleId(requestProps, t.id, setRequestProps)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          selected
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-[#0e172a] border-[#202f4c] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: t.group ? COLOR_GROUP_META[t.group].hex : '#64748b' }}
                          />
                          <span className="truncate">{t.shortName}</span>
                        </span>
                        <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                          {t.price}{CURRENCY}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {feedback && (
            <p
              className={`text-sm px-3.5 py-2 rounded border ${
                feedback.accepted
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#1e2d48] bg-[#0a1120]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded bg-[#1a263e] text-slate-200 hover:bg-[#243554] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handlePropose}
            className="px-5 py-2 text-sm font-bold rounded bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
          >
            {target?.isBot ? 'Proponer a la CPU' : `Proponer a ${target?.name}`}
          </button>
        </div>
      </div>
    </div>
  );
}
