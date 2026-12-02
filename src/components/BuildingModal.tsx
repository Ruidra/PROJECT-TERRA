import React from 'react';
import { Hammer, Trash2, X } from 'lucide-react';
import { BUILDINGS, ITEMS } from '../game/data/items';
import { countItemInInventory } from '../game/systems/inventorySystem';
import { BuildingType, TerraSaveData } from '../game/types/game';
import { buildingToIconId, ItemIcon } from './ItemIcon';

interface Props {
  save: TerraSaveData;
  onClose: () => void;
  onSelectBuild: (type: BuildingType) => void;
  onDismantleNearest: () => void;
}

export const BuildingModal: React.FC<Props> = ({
  save,
  onClose,
  onSelectBuild,
  onDismantleNearest,
}) => {
  const list = Object.values(BUILDINGS);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/70">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display font-bold text-xl text-white">Construction & Base Building</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a structure to preview placement in 3D. Press R to rotate, Left-Click to build.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onDismantleNearest();
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 border border-white/10 text-xs text-rose-300 flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Dismantle Nearest (X)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto terra-scroll grid grid-cols-1 md:grid-cols-2 gap-3">
          {list.map((b) => {
            const canAfford = b.cost.every(
              (c) => countItemInInventory(save.inventory, c.itemId) >= c.quantity,
            );
            return (
              <div
                key={b.type}
                className="p-4 rounded-xl bg-slate-900/90 border border-white/10 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                    <ItemIcon itemId={buildingToIconId(b.type)} size={28} />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-white">{b.name}</div>
                    <div className="text-[11px] capitalize text-slate-400">{b.category}</div>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{b.description}</p>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono-num">
                  {b.cost.map((c) => {
                    const have = countItemInInventory(save.inventory, c.itemId);
                    return (
                      <span
                        key={c.itemId}
                        className={have >= c.quantity ? 'text-emerald-300' : 'text-rose-400'}
                      >
                        {ITEMS[c.itemId]?.name}: {have}/{c.quantity}
                      </span>
                    );
                  })}
                </div>

                <button
                  disabled={!canAfford}
                  onClick={() => onSelectBuild(b.type)}
                  className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    canAfford
                      ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Hammer className="w-3.5 h-3.5" />
                  <span>{canAfford ? 'Preview & Place' : 'Insufficient Materials'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
