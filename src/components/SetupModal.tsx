import { useEffect, useState } from 'react';
import { Bot, Play, RotateCcw, User, Minus, Plus } from 'lucide-react';
import { PLAYER_COLORS, TOKEN_OPTIONS } from '../game/boardData';
import { EDUCATION_DIFFICULTY_META } from '../game/educationData';
import { EducationDifficulty, GameSettings, PlayerSetupConfig, TokenId } from '../game/types';
import { GhostBunkerLogo, TokenIcon } from './Icons';

interface SetupModalProps {
  savedSummary?: string;
  onStartGame: (configs: PlayerSetupConfig[], settings: GameSettings) => void;
  onContinueGame: () => void;
}

const DEFAULT_NAMES = ['Ana', 'Carlos', 'Elena', 'Marcos', 'Sofía', 'Diego'];
const ROUND_OPTIONS = [10, 20, 30, 0];

function buildDefaultPlayers(count: number): PlayerSetupConfig[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: `p${i + 1}`,
    name: DEFAULT_NAMES[i],
    isBot: i > 0,
    token: TOKEN_OPTIONS[i].id,
    color: PLAYER_COLORS[i],
  }));
}

export function SetupModal({
  savedSummary,
  onStartGame,
  onContinueGame,
}: SetupModalProps) {
  const [players, setPlayers] = useState<PlayerSetupConfig[]>(() => buildDefaultPlayers(4));
  const [freeParkingPool, setFreeParkingPool] = useState(true);
  const [quizEnabled, setQuizEnabled] = useState(true);
  const [educationDifficulty, setEducationDifficulty] = useState<EducationDifficulty>('basico');
  const [roundLimit, setRoundLimit] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const adjustCount = (delta: number) => {
    setPlayers((prev) => {
      const clamped = Math.min(6, Math.max(2, prev.length + delta));
      if (clamped < prev.length) return prev.slice(0, clamped);
      const added = [...prev];
      const usedTokens = new Set(added.map((p) => p.token));
      while (added.length < clamped) {
        const idx = added.length;
        const availableToken = TOKEN_OPTIONS.find((t) => !usedTokens.has(t.id))?.id ?? TOKEN_OPTIONS[idx].id;
        usedTokens.add(availableToken);
        added.push({
          id: `p${idx + 1}`,
          name: DEFAULT_NAMES[idx],
          isBot: true,
          token: availableToken,
          color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
        });
      }
      return added;
    });
  };

  const updatePlayer = (idx: number, patch: Partial<PlayerSetupConfig>) => {
    setPlayers((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
    setError(null);
  };

  const pickToken = (idx: number, token: TokenId) => {
    setPlayers((prev) => {
      const takenBy = prev.findIndex((p, i) => i !== idx && p.token === token);
      if (takenBy === -1) {
        return prev.map((p, i) => (i === idx ? { ...p, token } : p));
      }
      // Swap tokens cleanly so every player keeps a unique token
      const currentToken = prev[idx].token;
      return prev.map((p, i) => {
        if (i === idx) return { ...p, token };
        if (i === takenBy) return { ...p, token: currentToken };
        return p;
      });
    });
  };

  const handleSubmit = () => {
    if (players.some((p) => !p.name.trim())) {
      setError('Todos los jugadores necesitan un nombre.');
      return;
    }
    const clean = players.map((p) => ({ ...p, name: p.name.trim() }));
    onStartGame(clean, { freeParkingPool, quizEnabled, educationDifficulty, roundLimit });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050811]/80"
      role="dialog"
      aria-modal="true"
      aria-label="Configurar nueva partida de GhostBunker"
    >
      <div className="animate-modal-in w-full max-w-2xl bg-[#0c1425] border border-[#2b3c5f] rounded-lg shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="flex flex-col items-center justify-center pt-4 pb-3 sm:pt-6 sm:pb-4 px-6 border-b border-[#1d2b47] bg-[#0a101f]">
          <GhostBunkerLogo />
          <p className="mt-3 text-sm text-slate-300 text-center max-w-md">
            Domina la infraestructura digital crítica en un tablero de 40 casillas con subastas, Nodos y Búnkers, hipotecas y negociaciones.
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[calc(100dvh-340px)] sm:max-h-[calc(100dvh-280px)] overflow-y-auto thin-scroll">
          {savedSummary && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md bg-[#112038] border border-cyan-500/40">
              <div className="text-sm">
                <p className="font-semibold text-cyan-200">Partida guardada encontrada</p>
                <p className="text-xs text-slate-300 mt-0.5">{savedSummary}</p>
              </div>
              <button
                type="button"
                onClick={onContinueGame}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Continuar partida
              </button>
            </div>
          )}

          {/* Player count & Free Parking rule */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-slate-200">Jugadores (2 a 6)</span>
              <div className="inline-flex items-center gap-2 bg-[#070d1a] border border-[#24324f] rounded-md p-1">
                <button
                  type="button"
                  onClick={() => adjustCount(-1)}
                  disabled={players.length <= 2}
                  aria-label="Reducir jugadores"
                  className="p-1.5 rounded text-slate-200 hover:bg-[#162238] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-sm font-semibold w-6 text-center text-white">
                  {players.length}
                </span>
                <button
                  type="button"
                  onClick={() => adjustCount(1)}
                  disabled={players.length >= 6}
                  aria-label="Añadir jugador"
                  className="p-1.5 rounded text-slate-200 hover:bg-[#162238] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={freeParkingPool}
                onChange={(e) => setFreeParkingPool(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-400 cursor-pointer"
              />
              <span>Activar bote en Zero-Day Pool</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
            <label className="flex items-center gap-3 text-sm font-medium text-slate-200">
              Duración
              <select
                value={roundLimit}
                onChange={(e) => setRoundLimit(Number(e.target.value))}
                className="px-2.5 py-1.5 text-sm rounded-md bg-[#070d1a] border border-[#24324f] text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                {ROUND_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n > 0 ? `${n} rondas` : 'Partida completa'}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-xs text-slate-400">
              {roundLimit > 0 ? 'Gana quien tenga más patrimonio al terminar.' : 'Gana el último jugador solvente. Puede durar varias horas.'}
            </span>
          </div>

          {/* Educational Mode settings */}
          <div className="p-3.5 rounded-md bg-[#0b1528] border border-[#223456] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-100 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={quizEnabled}
                  onChange={(e) => setQuizEnabled(e.target.checked)}
                  className="w-4 h-4 rounded accent-cyan-400 cursor-pointer"
                />
                <span>Activar retos de ciberseguridad</span>
              </label>

              <div
                className="inline-flex rounded bg-[#070d1a] border border-[#263654] p-0.5 shrink-0"
                role="radiogroup"
                aria-label="Nivel de dificultad educativa"
              >
                {(['basico', 'intermedio', 'avanzado'] as EducationDifficulty[]).map((tier) => {
                  const active = educationDifficulty === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setEducationDifficulty(tier)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                        active ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {EDUCATION_DIFFICULTY_META[tier].label}
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-snug">
              {quizEnabled
                ? `Responde retos de nivel ${EDUCATION_DIFFICULTY_META[educationDifficulty].label} (${EDUCATION_DIFFICULTY_META[educationDifficulty].description.toLowerCase()}) para obtener −20% al comprar o −25% en deudas.`
                : 'Las fichas didácticas, el glosario y las lecciones de cartas seguirán disponibles.'}
            </p>
          </div>

          {/* Player rows */}
          <div className="space-y-2.5">
            {players.map((p, idx) => (
              <div
                key={p.id}
                className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] items-center gap-2.5 p-2.5 rounded-md bg-[#0f192d] border border-[#22314f]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center bg-[#070b14] border-2 shrink-0"
                    style={{ borderColor: p.color }}
                  >
                    <TokenIcon token={p.token} color={p.color} size={18} />
                  </span>
                  <input
                    type="text"
                    value={p.name}
                    maxLength={18}
                    onChange={(e) => updatePlayer(idx, { name: e.target.value })}
                    aria-label={`Nombre del jugador ${idx + 1}`}
                    className="w-full min-w-0 px-2.5 py-1.5 text-sm rounded bg-[#080e1b] border border-[#263654] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Human / CPU segmented button */}
                <div className="inline-flex rounded bg-[#080e1b] border border-[#263654] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updatePlayer(idx, { isBot: false })}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      !p.isBot ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    Humano
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePlayer(idx, { isBot: true })}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      p.isBot ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5" />
                    CPU
                  </button>
                </div>

                {/* Token picker */}
                <div className="flex items-center gap-1 shrink-0" role="group" aria-label={`Ficha de ${p.name}`}>
                  {TOKEN_OPTIONS.map((opt) => {
                    const active = p.token === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => pickToken(idx, opt.id)}
                        title={opt.label}
                        aria-label={`Elegir ${opt.label} para ${p.name}`}
                        aria-pressed={active}
                        className={`w-7 h-7 rounded flex items-center justify-center border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1a2944] border-cyan-400'
                            : 'bg-[#080e1b] border-[#22304c] hover:border-slate-500 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <TokenIcon token={opt.id} color={active ? p.color : '#94a3b8'} size={15} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {error && <p className="text-sm text-rose-400">{error}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#1d2b47] bg-[#0a101f]">
          <span className="text-xs text-slate-400">
            Un proyecto de{' '}
            <a className="text-cyan-300 hover:underline" href="https://www.unfantasmaenelsistema.com/" target="_blank" rel="noopener">
              Un Fantasma en el Sistema
            </a>{' '}
            ·{' '}
            <a className="text-cyan-300 hover:underline" href="https://github.com/unfantasmaenelsistema/GhostBunker" target="_blank" rel="noopener">
              Código
            </a>
          </span>
          <button
            type="button"
            data-start="true"
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-md bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Iniciar partida
          </button>
        </div>
      </div>
    </div>
  );
}
