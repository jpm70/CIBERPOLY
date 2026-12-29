import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Atom,
  Ban,
  Cloud,
  Database,
  FileSearch,
  FolderKey,
  Globe,
  HardDrive,
  Landmark,
  Layers,
  Lock,
  Mail,
  Network,
  Orbit,
  Radio,
  Router,
  Satellite,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META, CURRENCY, GO_SALARY } from '../game/boardData';
import { formatMoney, getTileGridPlacement } from '../game/rules';
import { FALLBACK_TILE_ART, TILE_ART_BY_ID } from '../game/tileArt';
import { BoardSide, LogEntry, Player, PropertyState, TileData } from '../game/types';
import { DicePair } from './Dice';
import { GhostBunkerLogo, TokenIcon } from './Icons';

interface BoardProps {
  players: Player[];
  properties: Record<number, PropertyState>;
  currentPlayerId: string | null;
  dice: [number, number];
  diceRolling: boolean;
  hasRolled?: boolean;
  poolMoney: number;
  freeParkingPool: boolean;
  logs: LogEntry[];
  onTileClick: (tileId: number) => void;
  highlightedTileId?: number | null;
}

function HouseMarkers({ houses, side }: { houses: number; side: BoardSide }) {
  if (houses <= 0) return null;
  const vertical = side === 'left' || side === 'right';
  if (houses === 5) {
    return (
      <span
        className="inline-block w-3 h-2.5 rounded-[2px] bg-red-500 border border-red-200/80 shadow-sm"
        title="1 Búnker"
      />
    );
  }
  return (
    <div className={`flex items-center justify-center gap-[2px] ${vertical ? 'flex-col' : 'flex-row'}`}>
      {Array.from({ length: houses }).map((_, idx) => (
        <span
          key={idx}
          className="inline-block w-2 h-2 rounded-[1.5px] bg-emerald-400 border border-emerald-950/90 shadow-sm"
          title={`${houses} Nodo${houses > 1 ? 's' : ''}`}
        />
      ))}
    </div>
  );
}

function TileArtBackdrop({ tileId }: { tileId: number }) {
  const art = TILE_ART_BY_ID[tileId] ?? FALLBACK_TILE_ART;
  return (
    <span className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <img
        src={art.image}
        alt=""
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover ${art.transformClass} ${art.opacityClass}`}
        style={{ objectPosition: art.objectPosition }}
      />
      <span
        className="absolute inset-0"
        style={{ backgroundColor: art.tint }}
      />
      <span
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(7,11,20,0.22) 0%, rgba(7,11,20,0.68) 100%)',
        }}
      />
    </span>
  );
}

function TileIcon({ tile, compact = false }: { tile: TileData; compact?: boolean }) {
  const cls = compact
    ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
    : 'w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]';

  switch (tile.id) {
    case 1: return <Router className={`${cls} text-amber-200`} strokeWidth={2.1} />;
    case 3: return <Wifi className={`${cls} text-amber-200`} strokeWidth={2.1} />;
    case 4: return <ShieldAlert className={`${cls} text-rose-300`} strokeWidth={2.1} />;
    case 5: return <Network className={`${cls} text-sky-200`} strokeWidth={2.1} />;
    case 6: return <FolderKey className={`${cls} text-sky-200`} strokeWidth={2.1} />;
    case 8: return <Globe className={`${cls} text-sky-200`} strokeWidth={2.1} />;
    case 9: return <Layers className={`${cls} text-sky-200`} strokeWidth={2.1} />;
    case 11: return <Shield className={`${cls} text-pink-200`} strokeWidth={2.1} />;
    case 12: return <Cloud className={`${cls} text-sky-200`} strokeWidth={2.1} />;
    case 13: return <Activity className={`${cls} text-pink-200`} strokeWidth={2.1} />;
    case 14: return <Lock className={`${cls} text-pink-200`} strokeWidth={2.1} />;
    case 15: return <Orbit className={`${cls} text-slate-200`} strokeWidth={2.1} />;
    case 16: return <Users className={`${cls} text-orange-200`} strokeWidth={2.1} />;
    case 18: return <Mail className={`${cls} text-orange-200`} strokeWidth={2.1} />;
    case 19: return <Database className={`${cls} text-orange-200`} strokeWidth={2.1} />;
    case 21: return <Layers className={`${cls} text-red-200`} strokeWidth={2.1} />;
    case 23: return <Network className={`${cls} text-red-200`} strokeWidth={2.1} />;
    case 24: return <HardDrive className={`${cls} text-red-200`} strokeWidth={2.1} />;
    case 25: return <Server className={`${cls} text-slate-200`} strokeWidth={2.1} />;
    case 26: return <ShieldCheck className={`${cls} text-yellow-200`} strokeWidth={2.1} />;
    case 27: return <Activity className={`${cls} text-yellow-200`} strokeWidth={2.1} />;
    case 28: return <Zap className={`${cls} text-amber-200`} strokeWidth={2.1} />;
    case 29: return <Shield className={`${cls} text-yellow-200`} strokeWidth={2.1} />;
    case 31: return <Satellite className={`${cls} text-emerald-200`} strokeWidth={2.1} />;
    case 32: return <Zap className={`${cls} text-emerald-200`} strokeWidth={2.1} />;
    case 34: return <Radio className={`${cls} text-emerald-200`} strokeWidth={2.1} />;
    case 35: return <Orbit className={`${cls} text-sky-200`} strokeWidth={2.1} />;
    case 37: return <Landmark className={`${cls} text-blue-200`} strokeWidth={2.1} />;
    case 38: return <Lock className={`${cls} text-rose-300`} strokeWidth={2.1} />;
    case 39: return <Atom className={`${cls} text-blue-200`} strokeWidth={2.1} />;
    default:
      if (tile.type === 'incident') {
        return <AlertTriangle className={`${cls} text-amber-300`} strokeWidth={2.2} />;
      }
      if (tile.type === 'audit') {
        return <FileSearch className={`${cls} text-cyan-300`} strokeWidth={2.2} />;
      }
      return null;
  }
}

export function Board({
  players,
  properties,
  currentPlayerId,
  dice,
  diceRolling,
  hasRolled = true,
  poolMoney,
  freeParkingPool,
  logs,
  onTileClick,
  highlightedTileId,
}: BoardProps) {
  const playersByTile: Record<number, Player[]> = {};
  for (const p of players) {
    if (p.bankrupt) continue;
    if (!playersByTile[p.position]) playersByTile[p.position] = [];
    playersByTile[p.position].push(p);
  }

  const recentLogs = logs.slice(-5).reverse();

  return (
    <div
      className="ghostbunker-board w-full max-w-[min(860px,calc(100vh-28px))] mx-auto select-none rounded-sm overflow-hidden"
      role="region"
      aria-label="Tablero de GhostBunker de 40 casillas"
    >
      {BOARD_TILES.map((tile) => {
        const { row, col, side } = getTileGridPlacement(tile.id);
        const propState = properties[tile.id];
        const owner = propState?.ownerId
          ? players.find((p) => p.id === propState.ownerId)
          : undefined;
        const occupants = playersByTile[tile.id] ?? [];
        const groupColor = tile.group ? COLOR_GROUP_META[tile.group].hex : undefined;
        const isHighlighted = highlightedTileId === tile.id;
        const hasCurrent = occupants.some((p) => p.id === currentPlayerId);

        const baseStyle = { gridRow: row, gridColumn: col };

        // Corner tiles
        if (side === 'corner') {
          const jailVisitors = tile.id === 10 ? occupants.filter((p) => !p.inJail) : [];
          const jailInmates = tile.id === 10 ? occupants.filter((p) => p.inJail) : [];

          return (
            <button
              key={tile.id}
              type="button"
              style={baseStyle}
              onClick={() => onTileClick(tile.id)}
              aria-label={`Casilla ${tile.id}: ${tile.name}`}
              className={`group relative flex flex-col items-center justify-center p-1 border border-[#24324f] bg-[#0c1424] hover:border-cyan-400/60 transition-colors cursor-pointer text-center overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:z-20 ${
                isHighlighted ? 'ring-2 ring-cyan-400 z-20' : ''
              }`}
            >
              <TileArtBackdrop tileId={tile.id} />
              <span
                className="absolute inset-0 bg-cyan-300/0 group-hover:bg-cyan-300/10 transition-colors pointer-events-none"
                aria-hidden="true"
              />

              {tile.id === 0 && (
                <div className="relative z-10 flex flex-col items-center justify-center">
                  <ArrowRight className="w-5 h-5 text-emerald-300 rotate-180 mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]" strokeWidth={2.5} />
                  <span className="font-display font-bold text-[8px] sm:text-xs text-emerald-200 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    SALIDA
                  </span>
                  <span className="font-mono-num text-[7px] sm:text-[9px] text-emerald-300 mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    +{GO_SALARY} {CURRENCY}
                  </span>
                </div>
              )}

              {tile.id === 10 && (
                <div className="relative z-10 w-full h-full flex flex-col items-center justify-between p-0.5">
                  <div className="w-[74%] h-[68%] ml-auto mb-auto bg-[#1b1726]/85 border border-amber-500/60 rounded-[2px] flex flex-col items-center justify-center p-0.5 shadow-inner">
                    <Lock className="w-4 h-4 text-amber-300 mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]" strokeWidth={2.2} />
                    <span className="font-display font-bold hidden sm:block text-[7.5px] sm:text-[9px] text-amber-100 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      CUARENTENA
                    </span>
                    {jailInmates.length > 0 && (
                      <div className="flex flex-wrap justify-center gap-0.5 mt-0.5">
                        {jailInmates.map((p) => (
                          <span
                            key={p.id}
                            className={`inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#070b14] border ${
                              p.id === currentPlayerId ? 'border-white scale-110 animate-token-arrive' : 'border-slate-500'
                            }`}
                            title={`${p.name} (en Cuarentena)`}
                          >
                            <TokenIcon token={p.token} color={p.color} size={12} />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="hidden sm:block text-[7px] sm:text-[8px] font-medium text-slate-200 leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    Solo de visita
                  </span>
                  {jailVisitors.length > 0 && (
                    <div className="absolute bottom-1 left-1 flex flex-col gap-0.5">
                      {jailVisitors.map((p) => (
                        <span
                          key={p.id}
                          className={`inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#070b14] border ${
                            p.id === currentPlayerId ? 'border-white scale-110 animate-token-arrive' : 'border-slate-500'
                          }`}
                          title={p.name}
                        >
                          <TokenIcon token={p.token} color={p.color} size={12} />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tile.id === 20 && (
                <div className="relative z-10 flex flex-col items-center justify-center">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300 mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]" strokeWidth={2.2} />
                  <span className="font-display font-bold text-[7px] sm:text-[10px] text-cyan-100 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    ZERO-DAY
                  </span>
                  <span className="font-display font-bold text-[7px] sm:text-[10px] text-cyan-200 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    POOL
                  </span>
                  {freeParkingPool && poolMoney > 0 && (
                    <span className="font-mono-num text-[9px] text-amber-300 mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {formatMoney(poolMoney)}
                    </span>
                  )}
                </div>
              )}

              {tile.id === 30 && (
                <div className="relative z-10 flex flex-col items-center justify-center">
                  <Ban className="w-5 h-5 text-rose-300 mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]" strokeWidth={2.3} />
                  <span className="font-display font-bold hidden sm:block text-[8px] sm:text-[9.5px] text-rose-200 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    ¡BANEADO!
                  </span>
                  <span className="hidden sm:block text-[7px] sm:text-[8px] text-slate-200 leading-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    Ve a Cuarentena
                  </span>
                </div>
              )}

              {tile.id !== 10 && occupants.length > 0 && (
                <div className="relative z-10 mt-1 flex flex-wrap items-center justify-center gap-0.5 pointer-events-none">
                  {occupants.map((p) => (
                    <span
                      key={p.id}
                      className={`inline-flex items-center justify-center w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full bg-[#070b14] border shadow ${
                        p.id === currentPlayerId ? 'border-white scale-110 animate-token-arrive' : 'border-slate-500'
                      }`}
                      style={{ boxShadow: p.id === currentPlayerId ? `0 0 0 1.5px ${p.color}` : undefined }}
                      title={p.name}
                    >
                      <TokenIcon token={p.token} color={p.color} size={11} />
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        }

        // Standard perimeter tiles with inward-facing color band
        const flexDir =
          side === 'bottom'
            ? 'flex-col'
            : side === 'top'
            ? 'flex-col-reverse'
            : side === 'left'
            ? 'flex-row-reverse'
            : 'flex-row';

        const barClass =
          side === 'bottom'
            ? 'w-full h-[20%] min-h-[11px] border-b border-[#070b14]/70'
            : side === 'top'
            ? 'w-full h-[20%] min-h-[11px] border-t border-[#070b14]/70'
            : side === 'left'
            ? 'h-full w-[20%] min-w-[11px] border-l border-[#070b14]/70'
            : 'h-full w-[20%] min-w-[11px] border-r border-[#070b14]/70';

        const isSideVertical = side === 'left' || side === 'right';

        return (
          <button
            key={tile.id}
            type="button"
            style={baseStyle}
            onClick={() => onTileClick(tile.id)}
            aria-label={`Casilla ${tile.id}: ${tile.name}${tile.price ? `, ${tile.price} ${CURRENCY}` : ''}${owner ? `, dueño: ${owner.name}` : ''}`}
            className={`group relative flex ${flexDir} border border-[#24324f] bg-[#10182a] hover:border-cyan-400/60 transition-colors cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:z-20 ${
              isHighlighted ? 'ring-2 ring-cyan-400 z-20' : hasCurrent ? 'border-cyan-400/50' : ''
            } ${propState?.mortgaged ? 'opacity-65' : ''}`}
          >
            <TileArtBackdrop tileId={tile.id} />
            <span
              className="absolute inset-0 bg-cyan-300/0 group-hover:bg-cyan-300/10 transition-colors pointer-events-none z-[1]"
              aria-hidden="true"
            />

            {/* Color strip facing inward */}
            {groupColor && (
              <div
                className={`relative z-10 ${barClass} flex items-center justify-center shrink-0 shadow-sm`}
                style={{ backgroundColor: groupColor }}
              >
                <HouseMarkers houses={propState?.houses ?? 0} side={side} />
              </div>
            )}

            {/* Tile Content (Icon + Name + Price) */}
            <div
              className={`relative z-10 flex-1 flex flex-col items-center justify-between p-0.5 text-center overflow-hidden ${
                isSideVertical ? 'min-w-0 justify-center gap-0.5' : 'min-h-0'
              }`}
            >
              <div className={groupColor ? 'mt-0.5' : 'mt-1'}>
                <TileIcon tile={tile} compact={Boolean(groupColor)} />
              </div>

              <span
                className={`hidden sm:[display:-webkit-box] font-sans font-semibold text-slate-50 leading-[1.04] line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                  isSideVertical
                    ? 'text-[7px] sm:text-[8px] px-0.5'
                    : 'text-[7px] sm:text-[8.5px] px-0.5'
                }`}
              >
                {tile.shortName}
              </span>

              {tile.price !== undefined && (
                <span className="font-mono-num text-[7px] sm:text-[8px] text-slate-100 leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {propState?.mortgaged ? 'HIP.' : `${tile.price}${CURRENCY}`}
                </span>
              )}

              {tile.taxAmount !== undefined && (
                <span className="font-mono-num text-[7px] sm:text-[8px] text-rose-200 leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  −{tile.taxAmount}{CURRENCY}
                </span>
              )}
            </div>

            {/* Owner color bar marker */}
            {owner && (
              <span
                className="absolute top-0.5 right-0.5 z-20 w-2 h-2 rounded-full border border-[#070b14]"
                style={{ backgroundColor: owner.color }}
                title={`Propiedad de ${owner.name}`}
              />
            )}

            {/* Mortgaged diagonal label */}
            {propState?.mortgaged && (
              <span className="absolute inset-0 bg-[#070b14]/40 pointer-events-none" aria-hidden="true" />
            )}

            {/* Player tokens sitting neatly without obscuring the tile name */}
            {occupants.length > 0 && (
              <div
                className={`absolute flex flex-wrap items-center justify-center gap-0.5 pointer-events-none z-10 ${
                  side === 'bottom'
                    ? 'bottom-3 left-0.5 right-0.5'
                    : side === 'top'
                    ? 'top-3 left-0.5 right-0.5'
                    : side === 'left'
                    ? 'left-1 top-1/2 -translate-y-1/2'
                    : 'right-1 top-1/2 -translate-y-1/2'
                }`}
              >
                {occupants.map((p) => (
                  <span
                    key={p.id}
                    className={`inline-flex items-center justify-center w-4 h-4 sm:w-[19px] sm:h-[19px] rounded-full bg-[#070b14] border shadow-md ${
                      p.id === currentPlayerId ? 'border-white scale-110 animate-token-arrive' : 'border-slate-400'
                    }`}
                    style={{ boxShadow: p.id === currentPlayerId ? `0 0 0 2px ${p.color}` : undefined }}
                    title={p.name}
                  >
                    <TokenIcon token={p.token} color={p.color} size={11} />
                  </span>
                ))}
              </div>
            )}
          </button>
        );
      })}

      {/* Centro del tablero */}
      <div className="ghostbunker-center flex flex-col justify-between p-3 sm:p-5 overflow-hidden">
        {/* Top Row: Two classic tilted card decks */}
        <div className="hidden sm:flex items-start justify-between gap-2">
          <div className="group relative w-[112px] sm:w-[144px] -rotate-2">
            <div className="absolute inset-0 translate-x-1 translate-y-1 bg-[#29170f] border border-amber-500/30 rounded-md" />
            <div className="relative bg-[#1d1412] border border-amber-500/60 rounded-md px-2.5 py-2 sm:py-3 text-center shadow-lg">
              <div className="flex items-center justify-center gap-1 text-amber-400 mb-0.5">
                <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span className="font-display font-bold text-[10px] sm:text-xs tracking-wide">
                  INCIDENTE
                </span>
              </div>
              <span className="font-mono-num text-[9px] text-amber-200/70">16 cartas</span>
            </div>
          </div>

          <div className="group relative w-[112px] sm:w-[144px] rotate-2">
            <div className="absolute inset-0 -translate-x-1 translate-y-1 bg-[#0b2030] border border-cyan-500/30 rounded-md" />
            <div className="relative bg-[#0c1b2c] border border-cyan-400/60 rounded-md px-2.5 py-2 sm:py-3 text-center shadow-lg">
              <div className="flex items-center justify-center gap-1 text-cyan-300 mb-0.5">
                <FileSearch className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span className="font-display font-bold text-[10px] sm:text-xs tracking-wide">
                  AUDITORÍA
                </span>
              </div>
              <span className="font-mono-num text-[9px] text-cyan-200/70">16 cartas</span>
            </div>
          </div>
        </div>

        {/* Center Logo + Dice + Optional Pool */}
        <div className="flex flex-col items-center justify-center gap-1.5 sm:gap-3 my-auto">
          <GhostBunkerLogo className="scale-75 sm:scale-100 -my-2 sm:my-0" />

          <DicePair dice={dice} rolling={diceRolling} hasRolled={hasRolled} />

          {freeParkingPool && (
            <div className="flex items-center gap-2 font-mono-num text-[11px] text-slate-300 bg-[#0b1324] border border-[#24324f] px-3 py-1 rounded">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" strokeWidth={2} />
              <span>Bote Zero-Day:</span>
              <span className="text-amber-300 font-semibold">{formatMoney(poolMoney)}</span>
            </div>
          )}
        </div>

        {/* Bottom Compact Event Log */}
        <div className="bg-[#080e1a]/90 border border-[#1f2d47] rounded-md px-3 py-2 max-h-[84px] sm:max-h-[132px] overflow-y-auto thin-scroll">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wide">
              Registro de eventos
            </span>
            <span className="font-mono-num text-[9px] text-slate-500">
              {logs.length} mov.
            </span>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-[11px] text-slate-500">Tira los dados para comenzar la partida.</p>
          ) : (
            <ul className="space-y-0.5 text-[11px] leading-snug">
              {recentLogs.map((entry) => (
                <li
                  key={entry.id}
                  className={
                    entry.kind === 'alert' || entry.kind === 'jail'
                      ? 'text-amber-200'
                      : entry.kind === 'money'
                      ? 'text-emerald-200'
                      : entry.kind === 'win'
                      ? 'text-cyan-200 font-semibold'
                      : entry.kind === 'card'
                      ? 'text-sky-200'
                      : 'text-slate-300'
                  }
                >
                  <span className="font-mono-num text-[9.5px] text-slate-500 mr-1.5">
                    T{entry.turn}
                  </span>
                  {entry.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
