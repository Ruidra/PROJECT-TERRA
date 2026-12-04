import { GardenCropId, SeasonId } from '../types/game';

export interface CropDefinition {
  id: GardenCropId;
  seedItemId: string;
  harvestItemId: string;
  name: string;
  preferredSeasons: SeasonId[];
  growthHours: number; // Real in-game hours to reach 100% in preferred season
  moistureDrainPerHour: number;
  stormSensitive: boolean;
  seedCostCredits: number;
  harvestSellCredits: number;
  harvestYieldMin: number;
  harvestYieldMax: number;
  colorHex: number;
  accentHex: number;
  description: string;
}

export const CROP_DEFINITIONS: Record<GardenCropId, CropDefinition> = {
  spring_turnip: {
    id: 'spring_turnip',
    seedItemId: 'spring_turnip_seed',
    harvestItemId: 'spring_turnip',
    name: 'Spring Turnip',
    preferredSeasons: ['spring', 'autumn'],
    growthHours: 14,
    moistureDrainPerHour: 3.4,
    stormSensitive: true,
    seedCostCredits: 12,
    harvestSellCredits: 22,
    harvestYieldMin: 2,
    harvestYieldMax: 3,
    colorHex: 0x4ade80,
    accentHex: 0xf472b6,
    description: 'Crisp lilac-crowned root that thrives in damp spring showers.',
  },
  sunberry: {
    id: 'sunberry',
    seedItemId: 'sunberry_seed',
    harvestItemId: 'sunberry',
    name: 'Sunberry',
    preferredSeasons: ['summer', 'spring'],
    growthHours: 18,
    moistureDrainPerHour: 4.5,
    stormSensitive: true,
    seedCostCredits: 18,
    harvestSellCredits: 28,
    harvestYieldMin: 2,
    harvestYieldMax: 4,
    colorHex: 0x22c55e,
    accentHex: 0xf59e0b,
    description: 'Golden sweet fruit bursting with energy under bright summer skies.',
  },
  autumn_pumpkin: {
    id: 'autumn_pumpkin',
    seedItemId: 'autumn_pumpkin_seed',
    harvestItemId: 'autumn_pumpkin',
    name: 'Autumn Pumpkin',
    preferredSeasons: ['autumn'],
    growthHours: 22,
    moistureDrainPerHour: 3.0,
    stormSensitive: false,
    seedCostCredits: 24,
    harvestSellCredits: 46,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    colorHex: 0x65a30d,
    accentHex: 0xf97316,
    description: 'Hearty amber gourd built for cool breezes and harvest stews.',
  },
  frostroot: {
    id: 'frostroot',
    seedItemId: 'frostroot_seed',
    harvestItemId: 'frostroot',
    name: 'Frostroot',
    preferredSeasons: ['winter', 'autumn'],
    growthHours: 20,
    moistureDrainPerHour: 2.2,
    stormSensitive: false,
    seedCostCredits: 26,
    harvestSellCredits: 52,
    harvestYieldMin: 1,
    harvestYieldMax: 3,
    colorHex: 0x38bdf8,
    accentHex: 0xe0f2fe,
    description: 'Hardy crystalline tuber prized in winter kitchens and frost medicines.',
  },
  emerald_herb: {
    id: 'emerald_herb',
    seedItemId: 'emerald_herb_seed',
    harvestItemId: 'emerald_herb',
    name: 'Emerald Tea Herb',
    preferredSeasons: ['spring', 'summer'],
    growthHours: 12,
    moistureDrainPerHour: 2.8,
    stormSensitive: true,
    seedCostCredits: 16,
    harvestSellCredits: 32,
    harvestYieldMin: 2,
    harvestYieldMax: 4,
    colorHex: 0x10b981,
    accentHex: 0xa7f3d0,
    description: 'Fragrant healing leaves that grow rapidly inside the Crystal Greenhouse.',
  },
  starfruit_melon: {
    id: 'starfruit_melon',
    seedItemId: 'starfruit_melon_seed',
    harvestItemId: 'starfruit_melon',
    name: 'Starfruit Melon',
    preferredSeasons: ['summer'],
    growthHours: 24,
    moistureDrainPerHour: 3.6,
    stormSensitive: true,
    seedCostCredits: 34,
    harvestSellCredits: 74,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    colorHex: 0x84cc16,
    accentHex: 0xfde047,
    description: 'Luminous golden greenhouse melon prized by villagers and chefs across Terra.',
  },
};

export const CROP_LIST: CropDefinition[] = Object.values(CROP_DEFINITIONS);

export function isCropInSeason(cropId: GardenCropId, season: SeasonId, inGreenhouse: boolean): boolean {
  if (inGreenhouse) return true;
  return CROP_DEFINITIONS[cropId].preferredSeasons.includes(season);
}
