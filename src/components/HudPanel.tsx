import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  Dices,
  KeyRound,
  Lock,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META, JAIL_BAIL, MAX_JAIL_TURNS } from '../game/boardData';
import { calculateNetWorth, formatMoney, getPlayerProperties } from '../game/rules';
import { Player, PropertyState, TurnPhase } from '../game/types';
import { TokenIcon } from './Icons';

interface HudPanelProps {
  players: Player[];
  properties: Record<number, PropertyState>;
  currentPlayer: Player;
  turnNumber: number;
  round: number;
  roundLimit: number;
  phase: TurnPhase;
  hasRolledThisTurn: boolean;
  doublesCount: number;
  muted: boolean;
  onRollDice: () => void;
  onPayJailBail: () => void;
  onUseJailCard: () => void;
  onOpenManage: () => void;
  onOpenTrade: () => void;
  onEndTurn: () => void;
  onToggleMute: () => void;
  onNewGame: () => void;
  onOpenGlossary: () => void;
  onInspectTile: (tileId: number) => void;
}

export function HudPanel({
  players,
  properties,
  currentPlayer,
  turnNumber,
  round,
  roundLimit,
  phase,
  hasRolledThisTurn,
  doublesCount,
  muted,
  onRollDice,
  onPayJailBail,
  onUseJailCard,
  onOpenManage,
  onOpenTrade,
  onEndTurn,
  onToggleMute,
  onNewGame,
  onOpenGlossary,
  onInspectTile,
}: HudPanelProps) {
  const isHuman = !currentPlayer.isBot && !currentPlayer.bankrupt;
  const canRoll = isHuman && phase === 'pre_roll';
  const canEnd = isHuman && phase === 'post_roll';
  const canManage = isHuman && (phase === 'pre_roll' || phase === 'post_roll' || phase === 'debt');
  const canTrade = isHuman && (phase === 'pre_roll' || phase === 'post_roll');

  return (
    <aside
      className="w-full lg:w-[330px] xl:w-[356px] shrink-0 flex flex-col gap-3 bg-[#0b1220] border border-[#22314f] rounded-lg p-3.5 shadow-xl lg:max-h-[calc(100vh-28px)] overflow-y-auto thin-scroll"
      aria-label="Panel de control del juego"
    >
      {/* Top utility row */}
      <div className="flex items-center justify-between border-b border-[#1d2b45] pb-2.5">
        <div>
          <span className="font-mono-num text-[11px] text-slate-400">
            Ronda {round}{roundLimit > 0 ? `/${roundLimit}` : ''} · turno {turnNumber}
          </span>
          <h1 className="font-display font-bold text-base text-white leading-tight">
            {currentPlayer.name}
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenGlossary}
            aria-label="Abrir glosario de ciberseguridad"
            title="Glosario de ciberseguridad"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded bg-[#111c33] border border-[#253657] text-xs font-semibold text-cyan-200 hover:text-white hover:border-cyan-400/70 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Glosario
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={muted ? 'Activar sonido (M)' : 'Silenciar sonido (M)'}
            className="p-2 rounded bg-[#111c33] border border-[#253657] text-slate-300 hover:text-white hover:border-cyan-400/60 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onNewGame}
            aria-label="Nueva partida"
            title="Configurar nueva partida"
            className="p-2 rounded bg-[#111c33] border border-[#253657] text-slate-300 hover:text-white hover:border-amber-400/60 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Player status card */}
      <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-md bg-[#111b30] border border-[#26385a]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[#070b14] border-2 shrink-0"
            style={{ borderColor: currentPlayer.color }}
          >
            <TokenIcon token={currentPlayer.token} color={currentPlayer.color} size={20} />
          </span>
          <div className="min-w-0">
            <p className="font-mono-num text-lg font-bold text-white leading-tight">
              {formatMoney(currentPlayer.money)}
            </p>
            <button
              type="button"
              onClick={() => onInspectTile(currentPlayer.position)}
              className="text-[11px] text-cyan-300 hover:underline truncate block max-w-[165px] cursor-pointer text-left"
            >
              {BOARD_TILES[currentPlayer.position]?.shortName}
            </button>
          </div>
        </div>
        <span className="font-mono-num text-[11px] text-slate-400 shrink-0 text-right">
          {currentPlayer.isBot ? 'CPU' : 'Humano'}
          {doublesCount > 0 && (
            <span className="block text-amber-300">Dobles ×{doublesCount}</span>
          )}
        </span>
      </div>

      {/* Quarantine escape controls */}
      {isHuman && currentPlayer.inJail && phase === 'pre_roll' && (
        <div className="p-2.5 rounded-md bg-[#1e1624] border border-amber-500/45 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Lock className="w-3.5 h-3.5" />
            En Cuarentena (intento {currentPlayer.jailTurns + 1}/{MAX_JAIL_TURNS})
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={onPayJailBail}
              disabled={currentPlayer.money < JAIL_BAIL}
              className="flex-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-35 cursor-pointer whitespace-nowrap"
            >
              Pagar {JAIL_BAIL} ₿
            </button>
            {currentPlayer.getOutOfJailCards > 0 && (
              <button
                type="button"
                onClick={onUseJailCard}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Usar 0-Day
              </button>
            )}
          </div>
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onRollDice}
          disabled={!canRoll}
          className="col-span-2 inline-flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-md bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Dices className="w-4 h-4" />
          {currentPlayer.isBot
            ? 'Turno de la CPU…'
            : currentPlayer.inJail && canRoll
            ? 'Tirar por dobles'
            : hasRolledThisTurn && canRoll
            ? 'Tirar de nuevo (Dobles)'
            : 'Tirar dados'}
        </button>

        <button
          type="button"
          onClick={onOpenManage}
          disabled={!canManage}
          className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md bg-[#16233d] border border-[#2a3d63] text-slate-100 hover:bg-[#1e3054] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
        >
          <Building2 className="w-3.5 h-3.5" />
          Gestionar
        </button>

        <button
          type="button"
          onClick={onOpenTrade}
          disabled={!canTrade}
          className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md bg-[#16233d] border border-[#2a3d63] text-slate-100 hover:bg-[#1e3054] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          Negociar
        </button>

        <button
          type="button"
          onClick={onEndTurn}
          disabled={!canEnd}
          className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-md bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <SkipForward className="w-4 h-4" />
          Terminar turno
        </button>
      </div>

      {/* Players Roster */}
      <div className="pt-2 border-t border-[#1d2b45] space-y-2 flex-1">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
          <span>Jugadores</span>
          <span className="font-mono-num">
            {players.filter((p) => !p.bankrupt).length}/{players.length} activos
          </span>
        </div>

        <ul className="space-y-1.5">
          {players.map((p) => {
            const active = p.id === currentPlayer.id && !p.bankrupt;
            const owned = getPlayerProperties(p.id, properties);
            const net = calculateNetWorth(p, properties);
            return (
              <li
                key={p.id}
                className={`px-2.5 py-2 rounded-md border transition-colors ${
                  p.bankrupt
                    ? 'bg-[#090e1a] border-[#192338] opacity-50'
                    : active
                    ? 'bg-[#14223d] border-cyan-400/70'
                    : 'bg-[#0f182b] border-[#1f2e4b]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center bg-[#070b14] border shrink-0"
                      style={{ borderColor: p.color }}
                    >
                      <TokenIcon token={p.token} color={p.color} size={13} />
                    </span>
                    <div className="min-w-0">
                      <span className={`text-xs font-semibold block truncate ${p.bankrupt ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                        {p.name}
                      </span>
                      <span className="font-mono-num text-[10px] text-slate-400">
                        {p.bankrupt
                          ? 'Bancarrota'
                          : `${owned.length} prop. · Net ${formatMoney(net)}${p.inJail ? ' · Cuarentena' : ''}${p.getOutOfJailCards > 0 ? ' · 0-Day' : ''}`}
                      </span>
                    </div>
                  </div>
                  {!p.bankrupt && (
                    <span className="font-mono-num text-xs font-bold text-slate-100 shrink-0">
                      {formatMoney(p.money)}
                    </span>
                  )}
                </div>

                {owned.length > 0 && !p.bankrupt && (
                  <div className="flex flex-wrap gap-1 mt-1.5 pl-8">
                    {owned.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onInspectTile(t.id)}
                        title={t.name}
                        aria-label={`Ver escritura de ${t.name}`}
                        className={`w-3 h-2.5 rounded-[2px] border border-black/40 cursor-pointer hover:scale-125 transition-transform ${
                          properties[t.id]?.mortgaged ? 'opacity-40' : ''
                        }`}
                        style={{
                          backgroundColor: t.group
                            ? COLOR_GROUP_META[t.group].hex
                            : t.type === 'backbone'
                            ? '#cbd5e1'
                            : '#38bdf8',
                        }}
                      />
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <p className="text-[11px] text-slate-500 leading-snug pt-1 border-t border-[#18243c]">
        Pulsa cualquier casilla para ver su ficha y su guía didáctica. Mientras lees, la CPU espera.
      </p>
    </aside>
  );
}
