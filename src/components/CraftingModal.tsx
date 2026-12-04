import React, { useEffect, useState } from 'react';
import { Hammer, Sparkles, Wrench, X } from 'lucide-react';
import { ITEMS, RARITY_META } from '../game/data/items';
import { RECIPES } from '../game/data/recipes';
import {
  formatSeasonNames,
  getLockedResearchRecipes,
  getRecipesForStation,
  getRepairCost,
  getUpgradeCost,
  isRecipeAllowedInSeason,
  validateCraft,
} from '../game/systems/craftingSystem';
import { countItemInInventory, getTotalSlots } from '../game/systems/inventorySystem';
import { SEASON_CONFIGS } from '../game/systems/weatherSystem';
import {
  ActiveCraftTask,
  CraftingRecipe,
  CraftingStationType,
  EquipmentSlot,
  InventoryItemInstance,
  TerraSaveData,
} from '../game/types/game';
import { ItemIcon } from './ItemIcon';

interface Props {
  save: TerraSaveData;
  station: CraftingStationType;
  activeCraft: ActiveCraftTask | null;
  onClose: () => void;
  onStartCraft: (recipe: CraftingRecipe) => void;
  onUnlockResearch: (recipe: CraftingRecipe) => void;
  onUpgradeItem: (location: 'inventory' | EquipmentSlot, indexOrSlot: number | EquipmentSlot) => void;
  onRepairItem: (
    location: 'inventory' | EquipmentSlot,
    indexOrSlot: number | EquipmentSlot,
    useKit: boolean,
  ) => void;
}

const STATION_TITLES: Record<CraftingStationType, string> = {
  pocket: 'Field Crafting (Pocket)',
  basic_workbench: 'Basic Workbench',
  advanced_workbench: 'Advanced Workbench',
  research_station: 'Research Station',
  repair_station: 'Repair Station',
};

export const CraftingModal: React.FC<Props> = ({
  save,
  station,
  activeCraft,
  onClose,
  onStartCraft,
  onUnlockResearch,
  onUpgradeItem,
  onRepairItem,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [advTab, setAdvTab] = useState<'craft' | 'upgrade'>('craft');
  const [basicTab, setBasicTab] = useState<'all' | 'cooking'>('all');

  useEffect(() => {
    if (!activeCraft) return;
    const t = window.setInterval(() => setNow(Date.now()), 80);
    return () => clearInterval(t);
  }, [activeCraft]);

  const currentSeason = save.seasonState.season;
  const seasonCfg = SEASON_CONFIGS[currentSeason];
  const rawRecipes = getRecipesForStation(station, save.unlockedRecipes);
  const recipes =
    station === 'basic_workbench' && basicTab === 'cooking'
      ? rawRecipes.filter((r) => ITEMS[r.outputItemId]?.category === 'food')
      : rawRecipes;
  const lockedResearch = getLockedResearchRecipes(save.unlockedRecipes);
  const maxSlots = getTotalSlots(save.equipment);

  // Collect all upgradeable / repairable items from equipment & inventory
  const gearTargets: {
    label: string;
    location: 'inventory' | EquipmentSlot;
    key: number | EquipmentSlot;
    inst: InventoryItemInstance;
  }[] = [];

  (Object.keys(save.equipment) as EquipmentSlot[]).forEach((slot) => {
    const inst = save.equipment[slot];
    if (inst && (inst.maxDurability || inst.upgradeLevel)) {
      gearTargets.push({ label: `Equipped (${slot})`, location: slot, key: slot, inst });
    }
  });
  save.inventory.forEach((inst, idx) => {
    if (inst && (inst.maxDurability || inst.upgradeLevel)) {
      gearTargets.push({ label: 'Backpack', location: 'inventory', key: idx, inst });
    }
  });

  const repairKits = countItemInInventory(save.inventory, 'repair_kit');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/70">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display font-bold text-xl text-white">
                {STATION_TITLES[station]}
              </h2>
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded border border-white/15 bg-slate-900"
                style={{ color: seasonCfg.accentHex }}
              >
                {seasonCfg.name} · Day {save.seasonState.dayOfSeason}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {station === 'pocket' && 'Craft basic essentials anywhere. Place a Basic Workbench for full recipes.'}
              {station === 'basic_workbench' && 'Assemble tools, bows, protective outfits, camp structures, and seasonal dishes.'}
              {station === 'advanced_workbench' && 'Craft high-tier gear or upgrade equipment up to Lv. 5.'}
              {station === 'research_station' && 'Analyze Terra crystals & shards to unlock advanced schematics.'}
              {station === 'repair_station' && 'Restore durability on worn weapons, tools, and armor.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {station === 'basic_workbench' && (
              <div className="flex bg-slate-900 p-1 rounded-lg border border-white/10">
                <button
                  onClick={() => setBasicTab('all')}
                  className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                    basicTab === 'all' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                  }`}
                >
                  All Recipes
                </button>
                <button
                  onClick={() => setBasicTab('cooking')}
                  className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                    basicTab === 'cooking' ? 'bg-teal-500 text-slate-950 font-semibold' : 'text-slate-300'
                  }`}
                >
                  Kitchen & Seasonal
                </button>
              </div>
            )}
            {station === 'advanced_workbench' && (
              <div className="flex bg-slate-900 p-1 rounded-lg border border-white/10">
                <button
                  onClick={() => setAdvTab('craft')}
                  className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                    advTab === 'craft' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                  }`}
                >
                  Craft Gear
                </button>
                <button
                  onClick={() => setAdvTab('upgrade')}
                  className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                    advTab === 'upgrade' ? 'bg-teal-500 text-slate-950 font-semibold' : 'text-slate-300'
                  }`}
                >
                  Upgrade (Lv.1-5)
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active Crafting Progress Banner */}
        {activeCraft && (
          <div className="px-5 py-2.5 bg-amber-500/15 border-b border-amber-400/25">
            <div className="flex justify-between text-xs text-amber-200 mb-1">
              <span>Crafting {ITEMS[RECIPES.find((r) => r.id === activeCraft.recipeId)?.outputItemId ?? '']?.name ?? 'Item'}...</span>
              <span className="font-mono-num">
                {Math.min(
                  100,
                  Math.round(((now - activeCraft.startedAt) / activeCraft.durationMs) * 100),
                )}
                %
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-75"
                style={{
                  width: `${Math.min(100, ((now - activeCraft.startedAt) / activeCraft.durationMs) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 p-5 overflow-y-auto terra-scroll">
          {/* RESEARCH STATION */}
          {station === 'research_station' && (
            <div className="space-y-3">
              {lockedResearch.length === 0 ? (
                <div className="p-8 text-center text-sm text-teal-300 bg-slate-900/60 rounded-xl">
                  All Terra schematics have been researched and unlocked!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lockedResearch.map((rec) => {
                    const outDef = ITEMS[rec.outputItemId];
                    if (!outDef) return null;
                    const cost = rec.researchCost ?? [];
                    const canUnlock = cost.every(
                      (c) => countItemInInventory(save.inventory, c.itemId) >= c.quantity,
                    );
                    return (
                      <div
                        key={rec.id}
                        className="p-4 rounded-xl bg-slate-900/90 border border-white/10 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-11 h-11 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                            <ItemIcon itemId={outDef.id} size={28} />
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-white">{outDef.name}</div>
                            <div className="text-[11px] text-slate-400">
                              +{rec.researchXpReward ?? 50} XP · Unlocks Advanced Workbench recipe
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                          {cost.map((c) => {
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
                          disabled={!canUnlock}
                          onClick={() => onUnlockResearch(rec)}
                          className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                            canUnlock
                              ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Research & Unlock Schematic</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* REPAIR STATION */}
          {station === 'repair_station' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300 mb-2">
                Field Repair Kits available:{' '}
                <span className="font-mono-num text-amber-300 font-semibold">{repairKits}</span>
              </div>
              {gearTargets.filter((g) => g.inst.durability !== undefined && g.inst.durability < (g.inst.maxDurability ?? 100)).length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400 bg-slate-900/60 rounded-xl">
                  All your weapons, tools, and armor are at full durability.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {gearTargets
                    .filter((g) => g.inst.durability !== undefined && g.inst.durability < (g.inst.maxDurability ?? 100))
                    .map((g) => {
                      const def = ITEMS[g.inst.itemId]!;
                      const cost = getRepairCost(g.inst);
                      const canMat = cost.every(
                        (c) => countItemInInventory(save.inventory, c.itemId) >= c.quantity,
                      );
                      return (
                        <div
                          key={`${g.location}_${g.key}`}
                          className="p-4 rounded-xl bg-slate-900/90 border border-white/10 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <ItemIcon itemId={def.id} size={28} />
                              <div>
                                <div className="text-sm font-semibold text-white">{def.name}</div>
                                <div className="text-[11px] text-slate-400">{g.label}</div>
                              </div>
                            </div>
                            <span className="text-xs font-mono-num text-rose-300">
                              {g.inst.durability}/{g.inst.maxDurability}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                            {cost.map((c) => {
                              const have = countItemInInventory(save.inventory, c.itemId);
                              return (
                                <span key={c.itemId} className={have >= c.quantity ? 'text-emerald-300' : 'text-rose-400'}>
                                  {ITEMS[c.itemId]?.name}: {have}/{c.quantity}
                                </span>
                              );
                            })}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              disabled={!canMat}
                              onClick={() => onRepairItem(g.location, g.key, false)}
                              className={`py-2 rounded-lg text-xs font-semibold ${
                                canMat
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              Repair w/ Materials
                            </button>
                            <button
                              disabled={repairKits <= 0}
                              onClick={() => onRepairItem(g.location, g.key, true)}
                              className={`py-2 rounded-lg text-xs font-semibold ${
                                repairKits > 0
                                  ? 'bg-teal-600 hover:bg-teal-500 text-white cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              Use Repair Kit
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* ADVANCED WORKBENCH UPGRADES */}
          {station === 'advanced_workbench' && advTab === 'upgrade' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {gearTargets.map((g) => {
                const def = ITEMS[g.inst.itemId]!;
                const lv = g.inst.upgradeLevel ?? 1;
                const maxed = lv >= 5;
                const cost = getUpgradeCost(g.inst);
                const canUpg =
                  !maxed &&
                  cost.every(
                    (c) => countItemInInventory(save.inventory, c.itemId) >= c.quantity,
                  );
                return (
                  <div
                    key={`${g.location}_${g.key}`}
                    className="p-4 rounded-xl bg-slate-900/90 border border-white/10 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <ItemIcon itemId={def.id} size={28} />
                        <div>
                          <div className="text-sm font-semibold text-white">{def.name}</div>
                          <div className="text-[11px] text-slate-400">{g.label}</div>
                        </div>
                      </div>
                      <span className="text-xs font-mono-num text-teal-300 font-bold">
                        Lv.{lv} {maxed ? '(MAX)' : `→ Lv.${lv + 1}`}
                      </span>
                    </div>
                    {!maxed && (
                      <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                        {cost.map((c) => {
                          const have = countItemInInventory(save.inventory, c.itemId);
                          return (
                            <span key={c.itemId} className={have >= c.quantity ? 'text-emerald-300' : 'text-rose-400'}>
                              {ITEMS[c.itemId]?.name}: {have}/{c.quantity}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <button
                      disabled={!canUpg}
                      onClick={() => onUpgradeItem(g.location, g.key)}
                      className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                        canUpg
                          ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>{maxed ? 'Max Level Reached' : 'Upgrade (+22% DMG / +20% Dur)'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* STANDARD CRAFTING RECIPES (Pocket, Basic, Advanced) */}
          {(station === 'pocket' ||
            station === 'basic_workbench' ||
            (station === 'advanced_workbench' && advTab === 'craft')) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recipes.map((rec) => {
                const outDef = ITEMS[rec.outputItemId];
                if (!outDef) return null;
                const check = validateCraft(
                  rec,
                  save.inventory,
                  save.unlockedRecipes,
                  maxSlots,
                  station,
                  currentSeason,
                );
                const seasonAllowed = isRecipeAllowedInSeason(rec, currentSeason);
                const hasSeasonalBonusNow = Boolean(
                  outDef.seasonalBonus?.seasons.includes(currentSeason),
                );
                const rarity = RARITY_META[outDef.rarity];

                return (
                  <div
                    key={rec.id}
                    className={`p-4 rounded-xl bg-slate-900/90 border flex flex-col justify-between gap-3 ${
                      !seasonAllowed ? 'opacity-75' : ''
                    }`}
                    style={{ borderColor: seasonAllowed ? rarity.border : 'rgba(148,163,184,0.2)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                          <ItemIcon itemId={outDef.id} size={28} />
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-white">
                            {outDef.name}
                            {rec.outputQuantity > 1 && (
                              <span className="text-amber-300 font-mono-num ml-1.5">
                                x{rec.outputQuantity}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span style={{ color: rarity.color }}>{rarity.label}</span>
                            <span className="text-slate-500">·</span>
                            <span className="font-mono-num text-slate-400">
                              {rec.craftDurationSec}s
                            </span>
                            {rec.seasonalTag && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                  seasonAllowed
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                                    : 'bg-slate-800 text-amber-300 border-amber-400/30'
                                }`}
                              >
                                {rec.seasonalTag}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">{outDef.description}</p>
                    {outDef.seasonalBonus && (
                      <div
                        className={`text-[11px] px-2.5 py-1.5 rounded-lg border ${
                          hasSeasonalBonusNow
                            ? 'bg-teal-950/50 border-teal-400/35 text-teal-200'
                            : 'bg-slate-950/60 border-white/10 text-slate-400'
                        }`}
                      >
                        {hasSeasonalBonusNow
                          ? `Active ${outDef.seasonalBonus.label}: Extra survival boost this season!`
                          : `Bonus Season (${formatSeasonNames(outDef.seasonalBonus.seasons)}): Extra restoration when enjoyed in season.`}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono-num">
                      {rec.ingredients.map((ing) => {
                        const have = countItemInInventory(save.inventory, ing.itemId);
                        return (
                          <span
                            key={ing.itemId}
                            className={have >= ing.quantity ? 'text-emerald-300' : 'text-rose-400'}
                          >
                            {ITEMS[ing.itemId]?.name}: {have}/{ing.quantity}
                          </span>
                        );
                      })}
                    </div>

                    <button
                      disabled={!check.canCraft || Boolean(activeCraft)}
                      onClick={() => onStartCraft(rec)}
                      className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                        check.canCraft && !activeCraft
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>
                        {activeCraft
                          ? 'Crafting in progress...'
                          : check.canCraft
                            ? 'Craft'
                            : check.reason}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
