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
};

export const CROP_LIST: CropDefinition[] = Object.values(CROP_DEFINITIONS);

export function isCropInSeason(cropId: GardenCropId, season: SeasonId, inGreenhouse: boolean): boolean {
  if (inGreenhouse) return true;
  return CROP_DEFINITIONS[cropId].preferredSeasons.includes(season);
}
