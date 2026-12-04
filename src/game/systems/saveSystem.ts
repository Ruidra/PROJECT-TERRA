import { createInitialNpcStates, DEFAULT_CHARACTER_PROFILE } from '../data/npcs';
import { RECIPES } from '../data/recipes';
import {
  CreatureDiscoveryRecord,
  CreatureSpeciesId,
  DomesticPet,
  FarmAnimal,
  FarmFacilityState,
  GameSettings,
  PartnerState,
  TerraSaveData,
} from '../types/game';
import {
  createGreenhousePlotsForBuilding,
  createStarterGardenPlots,
  createStarterGreenhouseBuilding,
} from '../world/garden';
import {
  BASE_INVENTORY_SLOTS,
  createItemInstance,
  ensureInventorySize,
} from './inventorySystem';
import {
  computeSeasonFromTotalDay,
  createInitialSeasonState,
  createInitialWeatherState,
  normalizeLegacyWeather,
} from './weatherSystem';

const SAVE_STORAGE_KEY = 'project_terra_save_v2';
const SETTINGS_STORAGE_KEY = 'project_terra_settings_v1';
export const CURRENT_SAVE_VERSION = 5;

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsPreset:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: coarse)').matches
      ? 'medium'
      : 'high',
  bloomEnabled: true,
  cameraSensitivity: 1.0,
  masterVolume: 0.75,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  weatherVolume: 0.7,
  muted: false,
  survivalEnabled: true,
  daysPerSeason: 7,
  mobileControlsMode: 'auto',
};

export function createInitialSaveData(): TerraSaveData {
  const axe = createItemInstance('woodcutting_axe', 1, 1);
  const pick = createItemInstance('mining_tool', 1, 1);
  const berries = createItemInstance('berries', 4);
  const flask = createItemInstance('water_flask', 2);
  const wood = createItemInstance('wood', 4);
  const stone = createItemInstance('stone', 4);
  const kibble = createItemInstance('pet_kibble', 3);
  const hay = createItemInstance('fresh_hay', 2);
  const turnipSeeds = createItemInstance('spring_turnip_seed', 3);
  const sunberrySeeds = createItemInstance('sunberry_seed', 2);
  const herbSeeds = createItemInstance('emerald_herb_seed', 3);
  const starfruitSeeds = createItemInstance('starfruit_melon_seed', 2);
  const fishingRod = createItemInstance('fishing_rod', 1, 1);

  const inventory = ensureInventorySize(
    [
      pick,
      berries,
      flask,
      wood,
      stone,
      kibble,
      hay,
      turnipSeeds,
      sunberrySeeds,
      herbSeeds,
      starfruitSeeds,
      fishingRod,
    ],
    BASE_INVENTORY_SLOTS,
  );

  const unlockedDefaults = RECIPES.filter((r) => r.unlockedByDefault).map((r) => r.id);

  const emptyCreatures = {} as Record<CreatureSpeciesId, CreatureDiscoveryRecord>;
  const settings = loadStandaloneSettings();
  const seasonState = createInitialSeasonState(settings.daysPerSeason);
  const weatherState = createInitialWeatherState(seasonState, 1, 'sunny');

  return {
    version: CURRENT_SAVE_VERSION,
    playerId: 'local_pioneer_1',
    playerName: DEFAULT_CHARACTER_PROFILE.name,
    characterProfile: { ...DEFAULT_CHARACTER_PROFILE },
    credits: 120,
    position: [-8, 4, 16],
    yaw: Math.PI * 0.15,
    worldTime: 9.2, // Crisp morning light
    dayCount: 1,
    weather: weatherState.current,
    xp: 0,
    level: 1,
    inventory,
    hotbar: [axe.uid, pick.uid, berries.uid, flask.uid, herbSeeds.uid, fishingRod.uid],
    activeHotbarIndex: 0,
    equipment: {
      head: null,
      body: null,
      legs: null,
      feet: null,
      backpack: null,
      mainHand: axe,
      secondaryHand: null,
    },
    unlockedRecipes: unlockedDefaults,
    buildings: [
      {
        id: 'starter_campfire',
        type: 'campfire',
        position: [-5, 0, 12],
        rotationY: 0,
        durability: 100,
        maxDurability: 100,
        ownerId: 'local_pioneer_1',
        accessMode: 'shared',
        createdAt: Date.now(),
      },
      createStarterGreenhouseBuilding(),
    ],
    survival: {
      enabled: true,
      health: 100,
      maxHealth: 100,
      stamina: 100,
      maxStamina: 100,
      hunger: 92,
      thirst: 90,
      temperature: 36.8,
      rest: 94,
      wetness: 0,
    },
    discoveredLocations: ['green_forest'],
    discoveredCreatures: emptyCreatures,
    npcStates: createInitialNpcStates(),
    family: {
      spouseNpcId: 'partner_maya',
      marriedDay: 1,
      partner: createDefaultPartnerState(),
      children: [],
      photos: [],
      agingDaysPerStage: 4,
    },
    home: {
      owned: true,
      houseLevel: 1,
      bedQuality: 2,
      name: 'Green Valley Homestead',
      doorOpen: false,
      playerInside: false,
      lightsOn: true,
      furniture: [],
    },
    pets: createDefaultPets(),
    farmAnimals: createDefaultFarmAnimals(),
    farm: createDefaultFarmFacility(),
    seasonState,
    weatherState,
    gardenPlots: createStarterGardenPlots(),
    job: {
      profession: 'unemployed',
      rank: 1,
      shiftsCompleted: 0,
      lastPaidDay: 0,
    },
    civilization: {
      tier: 1,
      population: 9,
      unlockedDistricts: ['village_plaza', 'starter_camp'],
      communityFunds: 0,
      eventsAttended: 0,
    },
    vehicles: {
      ownedVehicleIds: [],
      activeVehicleId: null,
    },
    questProgress: {
      completedIds: [],
      claimedIds: [],
      harvestedNodes: 0,
      craftedCount: 0,
      builtCount: 0,
      upgradedCount: 0,
      discoveredRareCrystal: false,
    },
    settings,
    savedAt: Date.now(),
  };
}

export function loadStandaloneSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveStandaloneSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function saveGame(data: TerraSaveData): boolean {
  try {
    const payload: TerraSaveData = {
      ...data,
      version: CURRENT_SAVE_VERSION,
      savedAt: Date.now(),
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    saveStandaloneSettings(data.settings);
    return true;
  } catch {
    return false;
  }
}

export function loadSavedGame(): TerraSaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TerraSaveData>;
    if (!parsed || typeof parsed !== 'object') return null;

    const fallback = createInitialSaveData();
    const mergedSettings: GameSettings = { ...fallback.settings, ...(parsed.settings ?? {}) };
    mergedSettings.daysPerSeason = Math.max(4, Math.min(12, Math.round(mergedSettings.daysPerSeason || 7)));

    const dayCount = Math.max(1, Number(parsed.dayCount ?? fallback.dayCount));
    const normalizedWeather = normalizeLegacyWeather(parsed.weather ?? fallback.weather);
    const seasonState = parsed.seasonState?.season
      ? { ...computeSeasonFromTotalDay(dayCount, mergedSettings.daysPerSeason), ...parsed.seasonState }
      : computeSeasonFromTotalDay(dayCount, mergedSettings.daysPerSeason);

    const baseWeatherState = createInitialWeatherState(seasonState, dayCount, normalizedWeather);
    const weatherState = parsed.weatherState
      ? {
          ...baseWeatherState,
          ...parsed.weatherState,
          current: normalizeLegacyWeather(parsed.weatherState.current ?? normalizedWeather),
          target: normalizeLegacyWeather(parsed.weatherState.target ?? normalizedWeather),
          forecast:
            Array.isArray(parsed.weatherState.forecast) && parsed.weatherState.forecast.length > 0
              ? parsed.weatherState.forecast
              : baseWeatherState.forecast,
        }
      : baseWeatherState;

    const migratedBuildings = Array.isArray(parsed.buildings)
      ? [...parsed.buildings]
      : [...fallback.buildings];
    if (!migratedBuildings.some((b) => b.type === 'greenhouse')) {
      migratedBuildings.push(createStarterGreenhouseBuilding());
    }

    const gardenPlots =
      Array.isArray(parsed.gardenPlots) && parsed.gardenPlots.length > 0
        ? [...parsed.gardenPlots]
        : [...fallback.gardenPlots];
    for (const b of migratedBuildings) {
      if (b.type === 'greenhouse' && !gardenPlots.some((p) => p.greenhouseId === b.id)) {
        gardenPlots.push(...createGreenhousePlotsForBuilding(b));
      }
    }

    return {
      ...fallback,
      ...parsed,
      version: CURRENT_SAVE_VERSION,
      dayCount,
      weather: normalizedWeather,
      seasonState,
      weatherState,
      gardenPlots,
      characterProfile: {
        ...fallback.characterProfile,
        ...(parsed.characterProfile ?? {}),
      },
      npcStates: {
        ...fallback.npcStates,
        ...(parsed.npcStates ?? {}),
      },
      family: {
        ...fallback.family,
        ...(parsed.family ?? {}),
        partner: {
          ...fallback.family.partner,
          ...(parsed.family?.partner ?? {}),
          appearance: {
            ...fallback.family.partner.appearance,
            ...(parsed.family?.partner?.appearance ?? {}),
          },
          memories: Array.isArray(parsed.family?.partner?.memories)
            ? parsed.family.partner.memories
            : fallback.family.partner.memories,
        },
        children: Array.isArray(parsed.family?.children)
          ? parsed.family.children.map((ch) => ({
              ...ch,
              obedience: typeof ch.obedience === 'number' ? ch.obedience : 82,
              mischiefReason: ch.mischiefReason ?? null,
              timeOutUntilTime:
                typeof ch.timeOutUntilTime === 'number' && Number.isFinite(ch.timeOutUntilTime)
                  ? ((ch.timeOutUntilTime % 24) + 24) % 24
                  : null,
              choresCompleted: typeof ch.choresCompleted === 'number' ? ch.choresCompleted : 0,
            }))
          : fallback.family.children,
        photos: Array.isArray(parsed.family?.photos)
          ? parsed.family.photos
          : fallback.family.photos,
      },
      home: {
        ...fallback.home,
        ...(parsed.home ?? {}),
        furniture: Array.isArray(parsed.home?.furniture)
          ? parsed.home.furniture
          : fallback.home.furniture,
      },
      job: {
        ...fallback.job,
        ...(parsed.job ?? {}),
      },
      civilization: {
        ...fallback.civilization,
        ...(parsed.civilization ?? {}),
        unlockedDistricts: Array.isArray(parsed.civilization?.unlockedDistricts)
          ? parsed.civilization.unlockedDistricts
          : fallback.civilization.unlockedDistricts,
      },
      vehicles: {
        ...fallback.vehicles,
        ...(parsed.vehicles ?? {}),
        ownedVehicleIds: Array.isArray(parsed.vehicles?.ownedVehicleIds)
          ? parsed.vehicles.ownedVehicleIds
          : fallback.vehicles.ownedVehicleIds,
      },
      equipment: { ...fallback.equipment, ...(parsed.equipment ?? {}) },
      survival: {
        ...fallback.survival,
        ...(parsed.survival ?? {}),
        wetness: typeof parsed.survival?.wetness === 'number' ? parsed.survival.wetness : 0,
      },
      questProgress: { ...fallback.questProgress, ...(parsed.questProgress ?? {}) },
      settings: mergedSettings,
      discoveredLocations: Array.isArray(parsed.discoveredLocations)
        ? parsed.discoveredLocations
        : fallback.discoveredLocations,
      discoveredCreatures: parsed.discoveredCreatures ?? fallback.discoveredCreatures,
      buildings: migratedBuildings,
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : fallback.inventory,
      hotbar: Array.isArray(parsed.hotbar) ? parsed.hotbar : fallback.hotbar,
      unlockedRecipes: Array.isArray(parsed.unlockedRecipes)
        ? Array.from(new Set([...parsed.unlockedRecipes, ...fallback.unlockedRecipes]))
        : fallback.unlockedRecipes,
      pets: Array.isArray(parsed.pets) ? parsed.pets : fallback.pets,
      farmAnimals: Array.isArray(parsed.farmAnimals)
        ? parsed.farmAnimals
        : fallback.farmAnimals,
      farm: {
        ...fallback.farm,
        ...(parsed.farm ?? {}),
        storage: Array.isArray(parsed.farm?.storage)
          ? parsed.farm.storage
          : fallback.farm.storage,
      },
    };
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function createDefaultPartnerState(): PartnerState {
  return {
    id: 'partner_maya',
    name: 'Maya Vance',
    gender: 'female',
    personality: 'Affectionate, creative, loves cooking and evening stargazing',
    bio: 'Your life partner in Green Valley Homestead. She tends the hearth kitchen, gardens by the porch, and enjoys exploring the valley by your side.',
    relationship: 68,
    happiness: 82,
    mood: 'joyful',
    mode: 'routine',
    position: [4.2, 1.82, 9.4],
    yaw: Math.PI,
    insideHouse: true,
    currentActivity: 'Preparing morning tea in Kitchen',
    appearance: {
      gender: 'female',
      skinTone: '#E3B998',
      hairStyle: 'long_waves',
      hairColor: '#5B3423',
      outfitColor: '#2D6A4F',
      accentColor: '#F59E0B',
      pantsColor: '#2E3A48',
      accessory: 'apron',
    },
    favoriteItems: ['berries', 'cooked_ration', 'crystal', 'field_lantern'],
    memories: ['Day 1: Settled into Green Valley Homestead together.'],
    talkCount: 0,
    lastInteractionDay: 1,
  };
}

export function createDefaultPets(): DomesticPet[] {
  return [
    {
      id: 'pet_scout_1',
      species: 'dog',
      breed: 'Golden Shepherd',
      name: 'Scout',
      colorHex: '#D49A4A',
      accentHex: '#F3E1C0',
      ageDays: 2,
      happiness: 86,
      hunger: 84,
      thirst: 86,
      energy: 90,
      health: 100,
      healthStatus: 'healthy',
      friendship: 62,
      personality: 'Loyal & Alert',
      routineLabel: 'Guarding the Homestead Porch',
      mode: 'routine',
      trainedLevel: 1,
      learnedCommands: ['sit', 'follow'],
      position: [-2.8, 1.65, 13.8],
      yaw: 0.25,
    },
  ];
}

export function createDefaultFarmAnimals(): FarmAnimal[] {
  return [
    {
      id: 'farm_chicken_1',
      species: 'chicken',
      name: 'Clover',
      variant: 'Plymouth Amber',
      colorHex: '#D99B52',
      accentHex: '#DC2626',
      ageDays: 4,
      isYoung: false,
      happiness: 84,
      hunger: 82,
      thirst: 85,
      energy: 88,
      cleanliness: 90,
      health: 100,
      friendship: 50,
      productReady: true,
      productCooldownHours: 0,
      lastProductDay: 1,
      position: [0.5, 1.55, 25.0],
      yaw: 0.6,
    },
    {
      id: 'farm_cow_1',
      species: 'cow',
      name: 'Daisy',
      variant: 'Holstein Patch',
      colorHex: '#F8FAFC',
      accentHex: '#1E293B',
      ageDays: 6,
      isYoung: false,
      happiness: 86,
      hunger: 80,
      thirst: 82,
      energy: 90,
      cleanliness: 88,
      health: 100,
      friendship: 55,
      productReady: true,
      productCooldownHours: 0,
      lastProductDay: 1,
      position: [5.2, 1.55, 28.5],
      yaw: -0.9,
    },
  ];
}

export function createDefaultFarmFacility(): FarmFacilityState {
  return {
    barnLevel: 1,
    coopLevel: 1,
    shelterCleanliness: 92,
    feedTroughLevel: 85,
    waterTroughLevel: 85,
    storage: Array(16).fill(null),
    totalProductsCollected: 0,
    totalEarnedCredits: 0,
  };
}
