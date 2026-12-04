import { BUILDINGS } from '../data/items';
import { QUESTS } from '../data/quests';
import { RECIPES } from '../data/recipes';
import {
  ItemDefinition,
  PlacedBuilding,
  SeasonId,
  SurvivalStats,
  TerraSaveData,
} from '../types/game';
import { getEquipmentBonuses } from './inventorySystem';

export interface FoodSurvivalResult {
  hungerRestore: number;
  thirstRestore: number;
  healthRestore: number;
  staminaRestore: number;
  restRestore: number;
  tempRestore: number;
  bonusApplied: boolean;
  bonusLabel?: string;
}

export function computeFoodSurvivalEffects(
  def: ItemDefinition,
  currentSeason: SeasonId,
): FoodSurvivalResult {
  const base = def.stats ?? {};
  const seasonal = def.seasonalBonus;
  const bonusApplied = Boolean(seasonal && seasonal.seasons.includes(currentSeason));
  const extra = bonusApplied && seasonal ? seasonal.extraStats : {};
  return {
    hungerRestore: (base.hungerRestore ?? 0) + (extra.hungerRestore ?? 0),
    thirstRestore: (base.thirstRestore ?? 0) + (extra.thirstRestore ?? 0),
    healthRestore: (base.healthRestore ?? 0) + (extra.healthRestore ?? 0),
    staminaRestore: (base.staminaRestore ?? 0) + (extra.staminaRestore ?? 0),
    restRestore: (base.restRestore ?? 0) + (extra.restRestore ?? 0),
    tempRestore: (base.tempRestore ?? 0) + (extra.tempRestore ?? 0),
    bonusApplied,
    bonusLabel: bonusApplied ? seasonal?.label : undefined,
  };
}

export function stepSurvivalStats(
  stats: SurvivalStats,
  dt: number,
  isSprinting: boolean,
  ambientTempC: number,
  playerPos: { x: number; y: number; z: number },
  buildings: PlacedBuilding[],
  insulation: number,
  hasLantern: boolean,
  rainIntensity = 0,
  windStrength = 0,
  playerInsideHouse = false,
  inGreenhouse = false,
): SurvivalStats {
  const next = { ...stats, wetness: stats.wetness ?? 0 };

  // Stamina drain/regen always feels crisp
  if (isSprinting) {
    next.stamina = Math.max(0, next.stamina - dt * 11.5);
  } else {
    next.stamina = Math.min(next.maxStamina, next.stamina + dt * 16.5);
  }

  if (!next.enabled) {
    // Gentle restoration when optional survival drain is disabled
    next.hunger = Math.min(100, next.hunger + dt * 2);
    next.thirst = Math.min(100, next.thirst + dt * 2);
    next.rest = Math.min(100, next.rest + dt * 2);
    next.wetness = Math.max(0, next.wetness - dt * 15);
    next.temperature = 36.8;
    return next;
  }

  // Gentle balanced drain (approx 1 point every ~18-24 seconds)
  next.hunger = Math.max(0, next.hunger - dt * 0.055 * (isSprinting ? 1.4 : 1));
  next.thirst = Math.max(0, next.thirst - dt * 0.072 * (isSprinting ? 1.5 : 1));
  next.rest = Math.max(0, next.rest - dt * 0.042);

  // Check proximity to warm campfires, shelters, house interior, or greenhouse
  const isIndoors = playerInsideHouse || inGreenhouse;
  let nearWarmth = hasLantern ? 2.5 : 0;
  let nearShelter = isIndoors;
  for (const b of buildings) {
    const def = BUILDINGS[b.type];
    const dist = Math.hypot(playerPos.x - b.position[0], playerPos.z - b.position[2]);
    if (def.providesWarmth && dist < 8.5) nearWarmth += 7.5;
    if (def.allowsRest && dist < 5.5) nearShelter = true;
  }
  if (playerInsideHouse) {
    nearWarmth += 4.5;
  } else if (inGreenhouse) {
    nearWarmth += 3.0;
  }

  // Rain wetness accumulation vs shelter/hearth drying
  if (!nearShelter && rainIntensity > 0.12) {
    next.wetness = Math.min(100, next.wetness + dt * (1.8 + rainIntensity * 4.4));
  } else {
    const drySpeed = nearWarmth > 4 ? 7.5 : isIndoors ? 4.2 : 1.6 + windStrength * 1.1;
    next.wetness = Math.max(0, next.wetness - dt * drySpeed);
  }

  // Body temperature seeks comfortable 36.8°C buffered by insulation, shelter, and wet chill
  const wetChill = (next.wetness / 100) * (2.6 + windStrength * 2.2);
  const effectiveEnv = ambientTempC + nearWarmth + insulation * 0.85 - wetChill;
  let targetBodyTemp = 36.8;
  if (effectiveEnv < 15) {
    targetBodyTemp = 34.2 + Math.max(-2, effectiveEnv / 15) * 2.6;
  } else if (effectiveEnv > 34) {
    targetBodyTemp = 38.2;
  }
  next.temperature = next.temperature + (targetBodyTemp - next.temperature) * Math.min(1, dt * 0.35);

  if (nearShelter && !isSprinting) {
    next.rest = Math.min(100, next.rest + dt * 1.4);
  }

  // Mild penalty only if critically depleted, health regens when well-fed & rested
  if (next.hunger <= 2 || next.thirst <= 2 || next.temperature < 34.4) {
    next.health = Math.max(5, next.health - dt * 0.65);
  } else if (next.hunger > 55 && next.thirst > 55 && next.rest > 35 && next.health < next.maxHealth) {
    next.health = Math.min(next.maxHealth, next.health + dt * 1.2);
  }

  return next;
}

export function evaluateQuests(save: TerraSaveData): {
  newlyCompleted: string[];
} {
  const completed = new Set(save.questProgress.completedIds);
  const newlyCompleted: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !completed.has(id)) {
      completed.add(id);
      newlyCompleted.push(id);
    }
  };

  const hasBuilding = (types: string[]) =>
    save.buildings.some((b) => types.includes(b.type));

  const creatureKeys = Object.keys(save.discoveredCreatures);
  const hasRareCreature =
    Boolean(save.discoveredCreatures.terradon_crusher) ||
    Boolean(save.discoveredCreatures.astral_lumina);

  check(
    'quest_first_steps',
    save.discoveredLocations.includes('green_forest') &&
      save.questProgress.harvestedNodes >= 4,
  );
  check('quest_water_discovery', save.discoveredLocations.includes('crystal_lake'));
  check('quest_build_workbench', hasBuilding(['basic_workbench']));
  check('quest_craft_first_gear', save.questProgress.craftedCount >= 2);
  check(
    'quest_establish_shelter',
    hasBuilding(['wooden_shelter', 'wooden_house']),
  );
  check('quest_lost_research', save.discoveredLocations.includes('research_station'));
  check('quest_crystal_discovery', save.questProgress.discoveredRareCrystal);
  check('quest_ancient_mystery', save.discoveredLocations.includes('ancient_ruins'));
  check(
    'quest_unlock_research',
    hasBuilding(['research_station']) &&
      RECIPES.some((r) => !r.unlockedByDefault && save.unlockedRecipes.includes(r.id)),
  );
  check(
    'quest_rare_creature',
    creatureKeys.length >= 3 && hasRareCreature,
  );
  check('quest_upgrade_gear', save.questProgress.upgradedCount >= 1);

  return { newlyCompleted };
}

export function getXpForNextLevel(level: number): number {
  return 100 + (level - 1) * 75;
}

export function applyXpAndLevel(
  xp: number,
  level: number,
  gain: number,
): { xp: number; level: number; leveledUp: boolean } {
  let curXp = xp + gain;
  let curLv = level;
  let leveledUp = false;
  while (curXp >= getXpForNextLevel(curLv)) {
    curXp -= getXpForNextLevel(curLv);
    curLv += 1;
    leveledUp = true;
  }
  return { xp: curXp, level: curLv, leveledUp };
}

export function getPlayerEffectiveMaxStamina(save: TerraSaveData): number {
  return 100 + getEquipmentBonuses(save.equipment).maxStaminaBonus;
}

export function getQuestSummary(questId: string) {
  return QUESTS.find((q) => q.id === questId);
}
