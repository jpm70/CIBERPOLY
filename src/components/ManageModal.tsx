import { X, Plus, Minus, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { COLOR_GROUP_META, CURRENCY } from '../game/boardData';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  formatMoney,
  getMortgageValue,
  getPlayerProperties,
  getUnmortgageCost,
  ownsFullGroup,
} from '../game/rules';
import { Player, PropertyState } from '../game/types';

interface ManageModalProps {
  player: Player;
  properties: Record<number, PropertyState>;
  onBuild: (tileId: number) => void;
  onSellHouse: (tileId: number) => void;
  onMortgage: (tileId: number) => void;
  onUnmortgage: (tileId: number) => void;
  onClose: () => void;
}

export function ManageModal({
  player,
  properties,
  onBuild,
  onSellHouse,
  onMortgage,
  onUnmortgage,
  onClose,
}: ManageModalProps) {
  const owned = getPlayerProperties(player.id, properties);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Gestionar propiedades"
    >
      <div
        className="animate-modal-in w-full max-w-2xl bg-[#0e172a] border border-[#2b3c5f] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1e2d48] bg-[#0a1120]">
          <div>
            <h2 className="font-display font-bold text-lg text-white">
              Gestionar propiedades
            </h2>
            <p className="font-mono-num text-xs text-slate-400">
              {player.name} · Saldo {formatMoney(player.money)} · {owned.length} activos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gestión de propiedades"
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-[#182540] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto thin-scroll space-y-2.5 flex-1">
          {owned.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-8">
              Aún no posees ninguna propiedad.
            </p>
          ) : (
            owned.map((tile) => {
              const prop = properties[tile.id];
              const groupMeta = tile.group ? COLOR_GROUP_META[tile.group] : undefined;
              const isFullGroup = tile.group ? ownsFullGroup(player.id, tile.group, properties) : false;
              const buildCheck = canBuildHouse(player, tile.id, properties);
              const sellCheck = canSellHouse(player.id, tile.id, properties);
              const mortCheck = canMortgage(player.id, tile.id, properties);
              const unmortCheck = canUnmortgage(player, tile.id, properties);

              return (
                <div
                  key={tile.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border ${
                    prop.mortgaged
                      ? 'bg-[#0b101c] border-[#263147] opacity-80'
                      : 'bg-[#121d33] border-[#233452]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-[180px] flex-1">
                    <span
                      className="w-3 h-10 rounded-sm shrink-0 border border-white/10"
                      style={{ backgroundColor: groupMeta ? groupMeta.hex : '#475569' }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-100 truncate">
                          {tile.name}
                        </span>
                        {isFullGroup && (
                          <span className="font-mono-num text-[10px] text-cyan-300">
                            Grupo
                          </span>
                        )}
                        {prop.mortgaged && (
                          <span className="font-mono-num text-[10px] text-amber-300">
                            Hipotecada
                          </span>
                        )}
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-400">
                        Valor {formatMoney(tile.price ?? 0)}
                        {tile.houseCost ? ` · Mejora ${tile.houseCost}${CURRENCY}` : ''}
                        {prop.houses > 0 && (
                          <span className="text-emerald-300 ml-1.5">
                            · {prop.houses === 5 ? '1 Búnker' : `${prop.houses} Nodo${prop.houses > 1 ? 's' : ''}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {tile.type === 'property' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onBuild(tile.id)}
                          disabled={!buildCheck.allowed}
                          title={buildCheck.allowed ? `Instalar ${prop.houses === 4 ? 'Búnker' : 'Nodo'} (${tile.houseCost} ${CURRENCY})` : buildCheck.reason}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-emerald-500/90 text-slate-950 hover:bg-emerald-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {prop.houses === 4 ? 'Búnker' : 'Nodo'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellHouse(tile.id)}
                          disabled={!sellCheck.allowed}
                          title={sellCheck.allowed ? `Vender mejora (+${Math.floor((tile.houseCost ?? 0) / 2)} ${CURRENCY})` : sellCheck.reason}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-[#1d2b45] text-slate-200 hover:bg-[#2a3d61] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                        >
                          <Minus className="w-3.5 h-3.5" />
                          Vender
                        </button>
                      </>
                    )}

                    {!prop.mortgaged ? (
                      <button
                        type="button"
                        onClick={() => onMortgage(tile.id)}
                        disabled={!mortCheck.allowed}
                        title={mortCheck.allowed ? `Hipotecar por ${formatMoney(getMortgageValue(tile))}` : mortCheck.reason}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-amber-500/85 text-slate-950 hover:bg-amber-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        +{getMortgageValue(tile)}{CURRENCY}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUnmortgage(tile.id)}
                        disabled={!unmortCheck.allowed}
                        title={unmortCheck.allowed ? `Deshipotecar por ${formatMoney(getUnmortgageCost(tile))}` : unmortCheck.reason}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        <ArrowUpFromLine className="w-3.5 h-3.5" />
                        −{getUnmortgageCost(tile)}{CURRENCY}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-[#1e2d48] bg-[#0a1120] text-xs text-slate-400">
          <span>Regla uniforme: las mejoras se construyen y venden equilibradas por grupo.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-sm font-semibold rounded bg-[#1d2b45] text-slate-100 hover:bg-[#2a3d61] cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
