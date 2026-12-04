import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search, Trash2, X } from 'lucide-react';
import { ITEMS, RARITY_META } from '../game/data/items';
import {
  getInventoryWeight,
  getMaxCarryWeight,
  getTotalSlots,
} from '../game/systems/inventorySystem';
import { formatSeasonNames } from '../game/systems/craftingSystem';
import { computeFoodSurvivalEffects } from '../game/systems/survivalSystem';
import {
  InventoryItemInstance,
  ItemCategory,
  TerraSaveData,
} from '../game/types/game';
import { ItemIcon } from './ItemIcon';

interface Props {
  save: TerraSaveData;
  onClose: () => void;
  onSwapSlots: (fromIdx: number, toIdx: number) => void;
  onAssignHotbar: (slotIdx: number, hotbarIdx: number) => void;
  onEquipItem: (slotIdx: number) => void;
  onUseItem: (slotIdx: number) => void;
  onDropItem: (slotIdx: number) => void;
  onSort: (mode: 'category' | 'rarity' | 'name' | 'quantity') => void;
}

const CATEGORIES: { key: 'all' | ItemCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'weapons', label: 'Weapons' },
  { key: 'tools', label: 'Tools' },
  { key: 'equipment', label: 'Equipment' },
  { key: 'resources', label: 'Resources' },
  { key: 'materials', label: 'Materials' },
  { key: 'food', label: 'Food' },
  { key: 'special', label: 'Special Items' },
];

export const InventoryModal: React.FC<Props> = ({
  save,
  onClose,
  onSwapSlots,
  onAssignHotbar,
  onEquipItem,
  onUseItem,
  onDropItem,
  onSort,
}) => {
  const [category, setCategory] = useState<'all' | ItemCategory>('all');
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<'category' | 'rarity' | 'name' | 'quantity'>('category');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);

  const maxSlots = getTotalSlots(save.equipment);
  const maxWeight = getMaxCarryWeight(save.equipment);
  const curWeight = getInventoryWeight(save.inventory, save.equipment);

  const visibleSlots = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: { index: number; item: InventoryItemInstance | null }[] = [];
    for (let i = 0; i < maxSlots; i++) {
      const inst = save.inventory[i] ?? null;
      if (category === 'all' && !q) {
        list.push({ index: i, item: inst });
      } else if (inst) {
        const def = ITEMS[inst.itemId];
        if (!def) continue;
        const catOk = category === 'all' || def.category === category;
        const searchOk = !q || def.name.toLowerCase().includes(q) || def.description.toLowerCase().includes(q);
        if (catOk && searchOk) list.push({ index: i, item: inst });
      }
    }
    return list;
  }, [save.inventory, maxSlots, category, search]);

  const selectedInst = selectedIdx !== null ? save.inventory[selectedIdx] ?? null : null;
  const selectedDef = selectedInst ? ITEMS[selectedInst.itemId] : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/70">
      <div className="w-full max-w-5xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display font-bold text-xl text-white">Backpack & Inventory</h2>
            <div className="text-xs text-slate-400 font-mono-num flex items-center gap-2 mt-0.5">
              <span>
                Slots: {save.inventory.filter(Boolean).length} / {maxSlots}
              </span>
              <span aria-hidden="true">·</span>
              <span className={curWeight > maxWeight ? 'text-rose-400 font-semibold' : ''}>
                Weight: {curWeight} / {maxWeight} kg
              </span>
              {save.equipment.backpack && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-teal-300">{ITEMS[save.equipment.backpack.itemId]?.name}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items..."
                className="bg-slate-900 border border-white/12 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 w-40 sm:w-52"
              />
            </div>

            <button
              onClick={() => {
                const order: ('category' | 'rarity' | 'name' | 'quantity')[] = [
                  'category',
                  'rarity',
                  'name',
                  'quantity',
                ];
                const next = order[(order.indexOf(sortMode) + 1) % order.length];
                setSortMode(next);
                onSort(next);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="capitalize">Sort: {sortMode}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label="Close inventory"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 px-5 py-2.5 border-b border-white/10 overflow-x-auto">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => setCategory(c.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === c.key
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Main Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 overflow-hidden">
          {/* Grid */}
          <div className="lg:col-span-2 p-5 overflow-y-auto terra-scroll">
            {visibleSlots.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-sm text-slate-400">
                No matching items in this category.
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {visibleSlots.map(({ index, item }) => {
                  const def = item ? ITEMS[item.itemId] : null;
                  const rarity = def ? RARITY_META[def.rarity] : null;
                  const isSel = selectedIdx === index;
                  const durPct =
                    item?.durability !== undefined && item?.maxDurability
                      ? Math.max(0, Math.round((item.durability / item.maxDurability) * 100))
                      : null;

                  return (
                    <div
                      key={index}
                      draggable={Boolean(item && category === 'all' && !search)}
                      onDragStart={() => setDragFromIdx(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragFromIdx !== null && category === 'all' && !search) {
                          onSwapSlots(dragFromIdx, index);
                          setSelectedIdx(index);
                        }
                        setDragFromIdx(null);
                      }}
                      onClick={() => setSelectedIdx(item ? index : null)}
                      className={`relative aspect-square rounded-xl border flex flex-col items-center justify-center p-2 transition-colors cursor-pointer ${
                        isSel
                          ? 'ring-2 ring-amber-400 bg-slate-800'
                          : 'bg-slate-900/85 hover:bg-slate-800/80'
                      }`}
                      style={{
                        borderColor: rarity ? rarity.border : 'rgba(255,255,255,0.08)',
                      }}
                    >
                      {def && item && (
                        <>
                          <ItemIcon itemId={def.id} size={32} />
                          <span className="text-[10px] text-slate-200 truncate w-full text-center mt-1">
                            {def.name}
                          </span>
                          {item.quantity > 1 && (
                            <span className="absolute top-1 right-1.5 text-[11px] font-mono-num font-bold text-amber-300">
                              {item.quantity}
                            </span>
                          )}
                          {item.upgradeLevel && item.upgradeLevel > 1 && (
                            <span className="absolute top-1 left-1.5 text-[10px] font-mono-num text-teal-300">
                              Lv.{item.upgradeLevel}
                            </span>
                          )}
                          {durPct !== null && (
                            <div className="absolute bottom-1 left-1.5 right-1.5 h-1 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${durPct > 30 ? 'bg-teal-400' : 'bg-rose-400'}`}
                                style={{ width: `${durPct}%` }}
                              />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Item Inspector */}
          <div className="border-t lg:border-t-0 lg:border-l border-white/10 p-5 bg-[#0D1218] flex flex-col justify-between overflow-y-auto terra-scroll">
            {selectedInst && selectedDef && selectedIdx !== null ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div
                    className="w-14 h-14 rounded-xl border flex items-center justify-center shrink-0"
                    style={{
                      borderColor: RARITY_META[selectedDef.rarity].border,
                      backgroundColor: RARITY_META[selectedDef.rarity].bg,
                    }}
                  >
                    <ItemIcon itemId={selectedDef.id} size={36} />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-white">
                      {selectedDef.name}
                    </h3>
                    <div className="text-xs flex items-center gap-1.5 mt-0.5">
                      <span style={{ color: RARITY_META[selectedDef.rarity].color }}>
                        {RARITY_META[selectedDef.rarity].label}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="capitalize text-slate-400">{selectedDef.category}</span>
                      {selectedInst.upgradeLevel && (
                        <>
                          <span className="text-slate-500">·</span>
                          <span className="text-teal-300 font-mono-num">
                            Lv.{selectedInst.upgradeLevel}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{selectedDef.description}</p>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono-num bg-slate-900/70 p-3 rounded-xl border border-white/8">
                  <div className="text-slate-400">Quantity</div>
                  <div className="text-right text-white">{selectedInst.quantity}</div>
                  <div className="text-slate-400">Unit Weight</div>
                  <div className="text-right text-white">{selectedDef.weight} kg</div>
                  {selectedInst.durability !== undefined && (
                    <>
                      <div className="text-slate-400">Durability</div>
                      <div className="text-right text-teal-300">
                        {selectedInst.durability} / {selectedInst.maxDurability}
                      </div>
                    </>
                  )}
                  {selectedDef.stats?.damage && (
                    <>
                      <div className="text-slate-400">Base Damage</div>
                      <div className="text-right text-amber-300">{selectedDef.stats.damage}</div>
                    </>
                  )}
                  {selectedDef.stats?.defense && (
                    <>
                      <div className="text-slate-400">Defense</div>
                      <div className="text-right text-sky-300">+{selectedDef.stats.defense}</div>
                    </>
                  )}
                  {selectedDef.category === 'food' &&
                    selectedDef.stats &&
                    (() => {
                      const fx = computeFoodSurvivalEffects(selectedDef, save.seasonState.season);
                      return (
                        <>
                          {fx.hungerRestore !== 0 && (
                            <>
                              <div className="text-slate-400">Hunger</div>
                              <div className="text-right text-amber-300">+{fx.hungerRestore}</div>
                            </>
                          )}
                          {fx.thirstRestore !== 0 && (
                            <>
                              <div className="text-slate-400">Thirst</div>
                              <div className="text-right text-sky-300">+{fx.thirstRestore}</div>
                            </>
                          )}
                          {fx.healthRestore !== 0 && (
                            <>
                              <div className="text-slate-400">Health</div>
                              <div className="text-right text-emerald-300">+{fx.healthRestore}</div>
                            </>
                          )}
                          {fx.staminaRestore !== 0 && (
                            <>
                              <div className="text-slate-400">Stamina</div>
                              <div className="text-right text-teal-300">+{fx.staminaRestore}</div>
                            </>
                          )}
                          {fx.restRestore !== 0 && (
                            <>
                              <div className="text-slate-400">Rest</div>
                              <div className="text-right text-indigo-300">+{fx.restRestore}</div>
                            </>
                          )}
                          {fx.tempRestore !== 0 && (
                            <>
                              <div className="text-slate-400">Body Warmth</div>
                              <div className="text-right text-orange-300">
                                {fx.tempRestore > 0 ? `+${fx.tempRestore.toFixed(1)}°C` : `${fx.tempRestore.toFixed(1)}°C`}
                              </div>
                            </>
                          )}
                        </>
                      );
                    })()}
                </div>

                {selectedDef.seasonalBonus && (
                  <div
                    className={`text-[11px] px-3 py-2 rounded-xl border ${
                      selectedDef.seasonalBonus.seasons.includes(save.seasonState.season)
                        ? 'bg-teal-950/60 border-teal-400/40 text-teal-200'
                        : 'bg-slate-900/70 border-white/10 text-slate-400'
                    }`}
                  >
                    {selectedDef.seasonalBonus.seasons.includes(save.seasonState.season)
                      ? `In-Season Bonus Active (${selectedDef.seasonalBonus.label})`
                      : `Seasonal Bonus in ${formatSeasonNames(selectedDef.seasonalBonus.seasons)}`}
                  </div>
                )}

                <div className="space-y-2">
                  {selectedDef.equipSlot && (
                    <button
                      onClick={() => {
                        onEquipItem(selectedIdx);
                        setSelectedIdx(null);
                      }}
                      className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
                    >
                      Equip to {selectedDef.equipSlot}
                    </button>
                  )}

                  {(selectedDef.category === 'food' ||
                    selectedDef.placeableBuilding ||
                    selectedDef.id === 'repair_kit') && (
                    <button
                      onClick={() => onUseItem(selectedIdx)}
                      className="w-full py-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs cursor-pointer"
                    >
                      {selectedDef.placeableBuilding
                        ? 'Place in World'
                        : selectedDef.id === 'repair_kit'
                          ? 'Repair Equipped Gear'
                          : 'Consume / Use'}
                    </button>
                  )}

                  {/* Assign to Hotbar */}
                  <div>
                    <div className="text-[11px] text-slate-400 mb-1.5">Assign to Quick Hotbar</div>
                    <div className="grid grid-cols-6 gap-1">
                      {[0, 1, 2, 3, 4, 5].map((hb) => (
                        <button
                          key={hb}
                          onClick={() => onAssignHotbar(selectedIdx, hb)}
                          className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono-num text-slate-200 cursor-pointer"
                        >
                          {hb + 1}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onDropItem(selectedIdx);
                      setSelectedIdx(null);
                    }}
                    className="w-full py-2 rounded-lg bg-slate-900 hover:bg-rose-950 border border-white/10 text-xs text-rose-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Drop Item</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 my-auto text-center space-y-2">
                <p>Select an item to inspect stats, equip, use, or assign to your hotbar.</p>
                <p className="text-slate-500">Tip: Drag & drop items in All view to reorganize slots.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
