import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ITEMS, RARITY_META } from '../game/data/items';
import {
  getEquipmentBonuses,
  getEquipmentSlotLabel,
  getWeaponDamage,
} from '../game/systems/inventorySystem';
import {
  EquipmentSlot,
  InventoryItemInstance,
  TerraSaveData,
  WeaponKind,
} from '../game/types/game';
import { ItemIcon } from './ItemIcon';

interface Props {
  save: TerraSaveData;
  initialTab?: 'equipment' | 'weapons';
  onClose: () => void;
  onUnequipSlot: (slot: EquipmentSlot) => void;
  onEquipInventoryIndex: (invIndex: number) => void;
}

const SLOTS: EquipmentSlot[] = [
  'head',
  'body',
  'legs',
  'feet',
  'backpack',
  'mainHand',
  'secondaryHand',
];

export const EquipmentModal: React.FC<Props> = ({
  save,
  initialTab = 'equipment',
  onClose,
  onUnequipSlot,
  onEquipInventoryIndex,
}) => {
  const [tab, setTab] = useState<'equipment' | 'weapons'>(initialTab);
  const [weaponCat, setWeaponCat] = useState<'all' | WeaponKind>('all');
  const bonuses = getEquipmentBonuses(save.equipment);

  const equippableFromInv = save.inventory
    .map((inst, idx) => ({ inst, idx }))
    .filter((entry): entry is { inst: InventoryItemInstance; idx: number } => {
      if (!entry.inst) return false;
      const def = ITEMS[entry.inst.itemId];
      return Boolean(def?.equipSlot);
    });

  const weaponsInInv = equippableFromInv.filter(({ inst }) => {
    const def = ITEMS[inst.itemId];
    if (!def?.weaponKind) return false;
    return weaponCat === 'all' || def.weaponKind === weaponCat;
  });

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/70">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <h2 className="font-display font-bold text-xl text-white">
              {tab === 'weapons' ? 'Weapon Selection' : 'Armor & Equipment'}
            </h2>
            <div className="flex bg-slate-900 p-1 rounded-lg border border-white/10">
              <button
                onClick={() => setTab('equipment')}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  tab === 'equipment' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Equipment Slots
              </button>
              <button
                onClick={() => setTab('weapons')}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  tab === 'weapons' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Weapon Arsenal
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'equipment' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 overflow-y-auto terra-scroll">
            {/* Active 7 Equipment Slots */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-400">Active Gear (Click to Unequip)</div>
              {SLOTS.map((slot) => {
                const inst = save.equipment[slot];
                const def = inst ? ITEMS[inst.itemId] : null;
                const rarity = def ? RARITY_META[def.rarity] : null;

                return (
                  <div
                    key={slot}
                    onClick={() => inst && onUnequipSlot(slot)}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                      inst
                        ? 'bg-slate-900/90 hover:bg-slate-800 cursor-pointer'
                        : 'bg-slate-950/60 border-white/8'
                    }`}
                    style={rarity ? { borderColor: rarity.border } : undefined}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-800/90 flex items-center justify-center">
                        {def ? <ItemIcon itemId={def.id} size={26} /> : <span className="text-xs text-slate-600">—</span>}
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400">{getEquipmentSlotLabel(slot)}</div>
                        <div className="text-sm font-semibold text-white">
                          {def ? def.name : 'Empty Slot'}
                        </div>
                      </div>
                    </div>
                    {inst && (
                      <div className="text-right text-[11px] font-mono-num">
                        {inst.upgradeLevel && <div className="text-teal-300">Lv.{inst.upgradeLevel}</div>}
                        {inst.durability !== undefined && (
                          <div className="text-slate-400">
                            {inst.durability}/{inst.maxDurability}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Stats Summary & Equippable Gear in Backpack */}
            <div className="space-y-4">
              <div className="bg-[#0D1218] border border-white/10 rounded-xl p-4">
                <h3 className="font-display font-semibold text-sm text-white mb-3">
                  Character Combat & Survival Stats
                </h3>
                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-num">
                  <StatRow label="Attack Damage" value={`${getWeaponDamage(save.equipment.mainHand)}`} color="text-amber-300" />
                  <StatRow label="Armor Defense" value={`+${bonuses.defense}`} color="text-sky-300" />
                  <StatRow label="Max Stamina" value={`${100 + bonuses.maxStaminaBonus}`} color="text-teal-300" />
                  <StatRow label="Insulation" value={`+${bonuses.insulation}°C`} color="text-emerald-300" />
                  <StatRow label="Carry Bonus" value={`+${bonuses.carryCapacityBonus} kg`} color="text-slate-200" />
                  <StatRow
                    label="Move Speed"
                    value={`+${Math.round(bonuses.speedBonus * 100)}%`}
                    color="text-slate-200"
                  />
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">
                  Equippable Items in Backpack
                </div>
                {equippableFromInv.length === 0 ? (
                  <p className="text-xs text-slate-500">No unequipped gear in backpack.</p>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto terra-scroll pr-1">
                    {equippableFromInv.map(({ inst, idx }) => {
                      const def = ITEMS[inst.itemId]!;
                      return (
                        <button
                          key={inst.uid}
                          onClick={() => onEquipInventoryIndex(idx)}
                          className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <ItemIcon itemId={def.id} size={24} />
                            <div>
                              <div className="text-xs font-semibold text-white">{def.name}</div>
                              <div className="text-[11px] text-slate-400">
                                {getEquipmentSlotLabel(def.equipSlot!)} · {RARITY_META[def.rarity].label}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs text-amber-400 font-semibold">Equip</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Weapon Selection Screen */
          <div className="p-5 overflow-y-auto terra-scroll space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(['all', 'melee', 'ranged', 'utility'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => setWeaponCat(k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                      weaponCat === k
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              {save.equipment.mainHand && (
                <div className="text-xs text-slate-300">
                  Equipped:{' '}
                  <span className="text-amber-400 font-semibold">
                    {ITEMS[save.equipment.mainHand.itemId]?.name}
                  </span>{' '}
                  ({getWeaponDamage(save.equipment.mainHand)} DMG)
                </div>
              )}
            </div>

            {weaponsInInv.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400 bg-slate-900/50 rounded-xl border border-white/8">
                No additional weapons in your backpack for this category. Craft new weapons at a Basic or Advanced Workbench!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {weaponsInInv.map(({ inst, idx }) => {
                  const def = ITEMS[inst.itemId]!;
                  const rarity = RARITY_META[def.rarity];
                  return (
                    <div
                      key={inst.uid}
                      className="p-4 rounded-xl bg-slate-900/90 border flex flex-col justify-between gap-3"
                      style={{ borderColor: rarity.border }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                          <ItemIcon itemId={def.id} size={30} />
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-white">{def.name}</div>
                          <div className="text-[11px] flex gap-1.5 mt-0.5">
                            <span style={{ color: rarity.color }}>{rarity.label}</span>
                            <span className="text-slate-500">·</span>
                            <span className="capitalize text-slate-400">{def.weaponKind}</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{def.description}</p>
                      <div className="flex items-center justify-between text-xs font-mono-num pt-1 border-t border-white/8">
                        <span className="text-amber-300">{getWeaponDamage(inst)} DMG</span>
                        <span className="text-teal-300">Lv.{inst.upgradeLevel ?? 1}</span>
                        <span className="text-slate-400">
                          {inst.durability}/{inst.maxDurability}
                        </span>
                      </div>
                      <button
                        onClick={() => onEquipInventoryIndex(idx)}
                        className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
                      >
                        Equip Main Hand
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const StatRow: React.FC<{ label: string; value: string; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="flex justify-between bg-slate-900/70 px-3 py-2 rounded-lg">
    <span className="text-slate-400">{label}</span>
    <span className={`font-semibold ${color}`}>{value}</span>
  </div>
);
