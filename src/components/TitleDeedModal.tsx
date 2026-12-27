import { useEffect, useState } from 'react';
import { BookOpen, ShieldCheck, AlertTriangle, X } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META, CURRENCY } from '../game/boardData';
import { TILE_EDUCATION } from '../game/educationData';
import { formatMoney, getMortgageValue, getUnmortgageCost } from '../game/rules';
import { FALLBACK_TILE_ART, TILE_ART_BY_ID } from '../game/tileArt';
import { Player, PropertyState } from '../game/types';

interface TitleDeedModalProps {
  tileId: number;
  properties: Record<number, PropertyState>;
  players: Player[];
  onClose: () => void;
}

export function TitleDeedModal({
  tileId,
  properties,
  players,
  onClose,
}: TitleDeedModalProps) {
  const tile = BOARD_TILES[tileId];
  const isOwnable = Boolean(
    tile && (tile.type === 'property' || tile.type === 'backbone' || tile.type === 'service')
  );
  const [activeTab, setActiveTab] = useState<'rent' | 'guide'>(isOwnable ? 'rent' : 'guide');

  useEffect(() => {
    setActiveTab(isOwnable ? 'rent' : 'guide');
  }, [tileId, isOwnable]);

  if (!tile) return null;

  const propState = properties[tile.id];
  const owner = propState?.ownerId
    ? players.find((p) => p.id === propState.ownerId)
    : undefined;
  const groupMeta = tile.group ? COLOR_GROUP_META[tile.group] : undefined;
  const edu = TILE_EDUCATION[tile.id];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Escritura de ${tile.name}`}
    >
      <div
        className="animate-modal-in w-full max-w-[340px] bg-[#0e172a] border-2 border-[#2e4166] rounded-lg shadow-[0_24px_70px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Card header styled like an authentic Monopoly Title Deed with subtle background art */}
        <div
          className="relative px-4 py-5 text-center border-b border-white/15 overflow-hidden"
          style={{
            backgroundColor: groupMeta ? groupMeta.hex : '#17233b',
            color: tile.group === 'yellow' || tile.group === 'lightblue' ? '#0f172a' : '#f8fafc',
          }}
        >
          {(() => {
            const art = TILE_ART_BY_ID[tile.id] ?? FALLBACK_TILE_ART;
            return (
              <span className="absolute inset-0 pointer-events-none" aria-hidden="true">
                <img
                  src={art.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${art.transformClass} opacity-30`}
                  style={{ objectPosition: art.objectPosition }}
                />
                <span
                  className="absolute inset-0"
                  style={{
                    background:
                      tile.group === 'yellow' || tile.group === 'lightblue'
                        ? 'linear-gradient(to bottom, rgba(255,255,255,0.18), rgba(0,0,0,0.08))'
                        : 'linear-gradient(to bottom, rgba(7,11,20,0.18), rgba(7,11,20,0.48))',
                  }}
                />
              </span>
            );
          })()}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escritura"
            className="absolute top-2.5 right-2.5 z-10 p-1 rounded bg-black/30 hover:bg-black/50 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <p className="relative z-10 text-[10px] font-semibold uppercase tracking-[0.18em] opacity-90">
            {tile.type === 'property'
              ? `Escritura · ${groupMeta?.label ?? ''}`
              : tile.type === 'backbone'
              ? 'Red Backbone'
              : tile.type === 'service'
              ? 'Servicio Crítico'
              : 'Casilla Especial'}
          </p>
          <h2 className="relative z-10 font-display font-bold text-lg leading-tight mt-1 drop-shadow-sm">{tile.name}</h2>
        </div>

        {edu && (
          <div
            className="grid grid-cols-2 border-b border-[#1f2e4b] bg-[#0a1222]"
            role="tablist"
            aria-label="Secciones de la escritura"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'rent'}
              onClick={() => setActiveTab('rent')}
              className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'rent'
                  ? 'text-cyan-300 border-b-2 border-cyan-400 bg-[#101c34]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isOwnable ? 'Alquileres' : 'Resumen'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'guide'}
              onClick={() => setActiveTab('guide')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'guide'
                  ? 'text-cyan-300 border-b-2 border-cyan-400 bg-[#101c34]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Guía didáctica
            </button>
          </div>
        )}

        <div className="p-4 space-y-3 text-sm">
          {activeTab === 'guide' && edu ? (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="space-y-1">
                <p className="font-semibold text-cyan-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  Qué es en la vida real
                </p>
                <p className="text-slate-200">{edu.whatItIs}</p>
              </div>
              <div className="space-y-1 pt-2 border-t border-[#1d2d4a]">
                <p className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Riesgo principal
                </p>
                <p className="text-slate-200">{edu.mainRisk}</p>
              </div>
              <div className="space-y-1 pt-2 border-t border-[#1d2d4a]">
                <p className="font-semibold text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Buena práctica defensiva
                </p>
                <p className="text-slate-200">{edu.defense}</p>
              </div>
            </div>
          ) : (
            <>
              {tile.price !== undefined && (
                <div className="flex items-center justify-between border-b border-[#223250] pb-2">
                  <span className="text-slate-400">Precio de compra</span>
                  <span className="font-mono-num font-bold text-white">{formatMoney(tile.price)}</span>
                </div>
              )}

              {tile.type === 'property' && tile.rents && (
                <div className="space-y-1.5 font-mono-num text-xs">
                  <div className="flex justify-between text-slate-200">
                    <span className="font-sans">Alquiler base</span>
                    <span>{formatMoney(tile.rents[0])}</span>
                  </div>
                  <div className="flex justify-between text-cyan-300">
                    <span className="font-sans">Con grupo completo</span>
                    <span>{formatMoney(tile.rents[0] * 2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-200">
                    <span className="font-sans">Con 1 Nodo (casa)</span>
                    <span>{formatMoney(tile.rents[1])}</span>
                  </div>
                  <div className="flex justify-between text-slate-200">
                    <span className="font-sans">Con 2 Nodos</span>
                    <span>{formatMoney(tile.rents[2])}</span>
                  </div>
                  <div className="flex justify-between text-slate-200">
                    <span className="font-sans">Con 3 Nodos</span>
                    <span>{formatMoney(tile.rents[3])}</span>
                  </div>
                  <div className="flex justify-between text-slate-200">
                    <span className="font-sans">Con 4 Nodos</span>
                    <span>{formatMoney(tile.rents[4])}</span>
                  </div>
                  <div className="flex justify-between text-rose-300 font-semibold pt-1 border-t border-[#1e2c47]">
                    <span className="font-sans">Con 1 Búnker (hotel)</span>
                    <span>{formatMoney(tile.rents[5])}</span>
                  </div>
                  {tile.houseCost && (
                    <div className="flex justify-between text-slate-400 pt-1">
                      <span className="font-sans">Coste de cada Nodo / Búnker</span>
                      <span>{formatMoney(tile.houseCost)}</span>
                    </div>
                  )}
                </div>
              )}

              {tile.type === 'backbone' && (
                <div className="space-y-1.5 font-mono-num text-xs text-slate-200">
                  <div className="flex justify-between"><span className="font-sans">Con 1 Backbone</span><span>25 {CURRENCY}</span></div>
                  <div className="flex justify-between"><span className="font-sans">Con 2 Backbones</span><span>50 {CURRENCY}</span></div>
                  <div className="flex justify-between"><span className="font-sans">Con 3 Backbones</span><span>100 {CURRENCY}</span></div>
                  <div className="flex justify-between"><span className="font-sans">Con 4 Backbones</span><span>200 {CURRENCY}</span></div>
                </div>
              )}

              {tile.type === 'service' && (
                <div className="space-y-1.5 text-xs text-slate-200">
                  <p>Si posees 1 servicio: alquiler igual a <span className="font-mono-num text-cyan-300 font-semibold">4×</span> la tirada de dados.</p>
                  <p>Si posees ambos servicios: alquiler igual a <span className="font-mono-num text-cyan-300 font-semibold">10×</span> la tirada de dados.</p>
                </div>
              )}

              {tile.description && tile.type !== 'backbone' && tile.type !== 'service' && (
                <p className="text-slate-300 leading-relaxed">{tile.description}</p>
              )}

              {tile.price !== undefined && (
                <div className="pt-2 border-t border-[#223250] space-y-1 font-mono-num text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span className="font-sans">Valor de hipoteca (50%)</span>
                    <span>{formatMoney(getMortgageValue(tile))}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span className="font-sans">Deshipotecar (+10% interés)</span>
                    <span>{formatMoney(getUnmortgageCost(tile))}</span>
                  </div>
                </div>
              )}

              {propState && (
                <div className="pt-2 border-t border-[#223250] flex items-center justify-between text-xs">
                  <span className="text-slate-400">Estado</span>
                  <span className="font-semibold text-slate-100">
                    {!owner
                      ? 'Disponible'
                      : propState.mortgaged
                      ? `${owner.name} · Hipotecada`
                      : `${owner.name}${propState.houses === 5 ? ' · 1 Búnker' : propState.houses > 0 ? ` · ${propState.houses} Nodo${propState.houses > 1 ? 's' : ''}` : ''}`}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
