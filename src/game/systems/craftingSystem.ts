import { ITEMS } from '../data/items';
import { RECIPES } from '../data/recipes';
import {
  CraftingRecipe,
  CraftingStationType,
  InventoryItemInstance,
  RecipeIngredient,
  SeasonId,
} from '../types/game';
import {
  addItemToInventory,
  countItemInInventory,
  removeItemsFromInventory,
} from './inventorySystem';

export const SEASON_LABELS: Record<SeasonId, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};

export function formatSeasonNames(seasons: SeasonId[]): string {
  return seasons.map((s) => SEASON_LABELS[s]).join(' & ');
}

export function isRecipeAllowedInSeason(
  recipe: CraftingRecipe,
  currentSeason?: SeasonId,
): boolean {
  if (!recipe.allowedSeasons || recipe.allowedSeasons.length === 0 || !currentSeason) {
    return true;
  }
  return recipe.allowedSeasons.includes(currentSeason);
}

export interface CraftingValidationResult {
  canCraft: boolean;
  reason?: string;
  missing: { itemId: string; have: number; need: number }[];
}

export function getRecipesForStation(
  station: CraftingStationType,
  unlockedRecipes: string[],
): CraftingRecipe[] {
  return RECIPES.filter((r) => {
    if (station === 'pocket') return r.station === 'pocket';
    if (station === 'basic_workbench') {
      return r.station === 'pocket' || r.station === 'basic_workbench';
    }
    if (station === 'advanced_workbench') {
      return (
        r.station === 'basic_workbench' || r.station === 'advanced_workbench'
      );
    }
    return false;
  }).filter((r) => r.unlockedByDefault || unlockedRecipes.includes(r.id));
}

export function getLockedResearchRecipes(unlockedRecipes: string[]): CraftingRecipe[] {
  return RECIPES.filter(
    (r) => !r.unlockedByDefault && !unlockedRecipes.includes(r.id) && r.researchCost,
  );
}

export function validateCraft(
  recipe: CraftingRecipe,
  inventory: (InventoryItemInstance | null)[],
  unlockedRecipes: string[],
  maxSlots: number,
  activeStation: CraftingStationType,
  currentSeason?: SeasonId,
): CraftingValidationResult {
  if (!recipe.unlockedByDefault && !unlockedRecipes.includes(recipe.id)) {
    return {
      canCraft: false,
      reason: 'Schematic locked — unlock at a Research Station',
      missing: [],
    };
  }

  // Station tier check
  if (recipe.station === 'basic_workbench' && activeStation === 'pocket') {
    return {
      canCraft: false,
      reason: 'Requires Basic Workbench',
      missing: [],
    };
  }
  if (
    recipe.station === 'advanced_workbench' &&
    activeStation !== 'advanced_workbench'
  ) {
    return {
      canCraft: false,
      reason: 'Requires Advanced Workbench',
      missing: [],
    };
  }

  // Seasonal crafting check
  if (currentSeason && !isRecipeAllowedInSeason(recipe, currentSeason) && recipe.allowedSeasons) {
    return {
      canCraft: false,
      reason: `Seasonal Recipe — Only craftable in ${formatSeasonNames(recipe.allowedSeasons)}`,
      missing: [],
    };
  }

  const missing: { itemId: string; have: number; need: number }[] = [];
  for (const ing of recipe.ingredients) {
    const have = countItemInInventory(inventory, ing.itemId);
    if (have < ing.quantity) {
      missing.push({ itemId: ing.itemId, have, need: ing.quantity });
    }
  }

  if (missing.length > 0) {
    return {
      canCraft: false,
      reason: 'Insufficient materials',
      missing,
    };
  }

  // Check if inventory has room (even considering freed slots from ingredients)
  const simulated = removeItemsFromInventory(inventory, recipe.ingredients);
  const simAdd = addItemToInventory(
    simulated.nextInventory,
    recipe.outputItemId,
    recipe.outputQuantity,
    maxSlots,
  );
  if (simAdd.remainder > 0) {
    return {
      canCraft: false,
      reason: 'Inventory is full',
      missing: [],
    };
  }

  return { canCraft: true, missing: [] };
}

export function executeCraft(
  recipe: CraftingRecipe,
  inventory: (InventoryItemInstance | null)[],
  unlockedRecipes: string[],
  maxSlots: number,
  activeStation: CraftingStationType,
  currentSeason?: SeasonId,
): {
  ok: boolean;
  reason?: string;
  nextInventory: (InventoryItemInstance | null)[];
  createdUids: string[];
} {
  const check = validateCraft(
    recipe,
    inventory,
    unlockedRecipes,
    maxSlots,
    activeStation,
    currentSeason,
  );
  if (!check.canCraft) {
    return {
      ok: false,
      reason: check.reason,
      nextInventory: inventory,
      createdUids: [],
    };
  }

  const deducted = removeItemsFromInventory(inventory, recipe.ingredients);
  if (!deducted.ok) {
    return {
      ok: false,
      reason: 'Material verification failed',
      nextInventory: inventory,
      createdUids: [],
    };
  }

  const added = addItemToInventory(
    deducted.nextInventory,
    recipe.outputItemId,
    recipe.outputQuantity,
    maxSlots,
  );
  if (added.remainder > 0) {
    // Atomic rollback: never lose materials on failed operation
    return {
      ok: false,
      reason: 'Insufficient inventory space',
      nextInventory: inventory,
      createdUids: [],
    };
  }

  return {
    ok: true,
    nextInventory: added.nextInventory,
    createdUids: added.createdUids,
  };
}

export function getUpgradeCost(inst: InventoryItemInstance): RecipeIngredient[] {
  const lv = inst.upgradeLevel ?? 1;
  const def = ITEMS[inst.itemId];
  const baseIron = lv + 1;
  const baseCrystal = lv >= 2 ? lv - 1 : 1;
  const result: RecipeIngredient[] = [
    { itemId: 'iron_ore', quantity: baseIron },
    { itemId: 'crystal', quantity: baseCrystal },
  ];
  if (lv >= 3 || def?.rarity === 'epic' || def?.rarity === 'legendary') {
    result.push({ itemId: 'energy_shard', quantity: Math.max(1, lv - 2) });
  }
  return result;
}

export function getRepairCost(inst: InventoryItemInstance): RecipeIngredient[] {
  const max = inst.maxDurability ?? 100;
  const cur = inst.durability ?? max;
  const missingRatio = Math.max(0.1, (max - cur) / max);
  const def = ITEMS[inst.itemId];
  if (def?.rarity === 'epic' || def?.rarity === 'legendary') {
    return [
      { itemId: 'iron_ore', quantity: Math.max(1, Math.ceil(missingRatio * 3)) },
      { itemId: 'crystal', quantity: Math.max(1, Math.ceil(missingRatio * 2)) },
    ];
  }
  return [
    { itemId: 'stone', quantity: Math.max(1, Math.ceil(missingRatio * 2)) },
    { itemId: 'fiber', quantity: Math.max(1, Math.ceil(missingRatio * 2)) },
  ];
}
