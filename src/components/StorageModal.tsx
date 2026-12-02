import React from 'react';
import { X } from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { PlacedBuilding, TerraSaveData } from '../game/types/game';
import { ItemIcon } from './ItemIcon';

interface Props {
  save: TerraSaveData;
  building: PlacedBuilding;
  onClose: () => void;
  onTransferToStorage: (playerSlotIdx: number) => void;
  onTransferToPlayer: (storageSlotIdx: number) => void;
  onToggleAccessMode: () => void;
}

export const StorageModal: React.FC<Props> = ({
  save,
  building,
  onClose,
  onTransferToStorage,
  onTransferToPlayer,
  onToggleAccessMode,
}) => {
  const storageSlots = building.storageItems ?? Array(16).fill(null);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/70">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display font-bold text-xl text-white">Storage Box</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any item to transfer between your backpack and this chest.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleAccessMode}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-teal-300 cursor-pointer"
            >
              Ownership: {building.accessMode === 'shared' ? 'Shared (Co-op Ready)' : 'Private'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 overflow-y-auto terra-scroll">
          <div>
            <h3 className="text-xs font-semibold text-slate-400 mb-2">Your Backpack (Click to Store)</h3>
            <div className="grid grid-cols-4 gap-2">
              {save.inventory.map((inst, idx) => {
                const def = inst ? ITEMS[inst.itemId] : null;
                return (
                  <button
                    key={idx}
                    disabled={!inst}
                    onClick={() => inst && onTransferToStorage(idx)}
                    className={`aspect-square rounded-xl border flex flex-col items-center justify-center p-1.5 ${
                      inst
                        ? 'bg-slate-900 hover:bg-slate-800 border-white/15 cursor-pointer'
                        : 'bg-slate-950/50 border-white/5 cursor-default'
                    }`}
                  >
                    {def && inst && (
                      <>
                        <ItemIcon itemId={def.id} size={26} />
                        <span className="text-[10px] text-slate-200 truncate w-full text-center mt-1">
                          {def.name}
                        </span>
                        {inst.quantity > 1 && (
                          <span className="text-[10px] font-mono-num text-amber-300">x{inst.quantity}</span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-400 mb-2">Storage Box (Click to Take)</h3>
            <div className="grid grid-cols-4 gap-2">
              {storageSlots.map((inst, idx) => {
                const def = inst ? ITEMS[inst.itemId] : null;
                return (
                  <button
                    key={idx}
                    disabled={!inst}
                    onClick={() => inst && onTransferToPlayer(idx)}
                    className={`aspect-square rounded-xl border flex flex-col items-center justify-center p-1.5 ${
                      inst
                        ? 'bg-slate-900 hover:bg-slate-800 border-teal-500/35 cursor-pointer'
                        : 'bg-slate-950/50 border-white/5 cursor-default'
                    }`}
                  >
                    {def && inst && (
                      <>
                        <ItemIcon itemId={def.id} size={26} />
                        <span className="text-[10px] text-slate-200 truncate w-full text-center mt-1">
                          {def.name}
                        </span>
                        {inst.quantity > 1 && (
                          <span className="text-[10px] font-mono-num text-teal-300">x{inst.quantity}</span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
