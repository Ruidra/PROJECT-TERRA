import { createInitialNpcStates, DEFAULT_CHARACTER_PROFILE } from '../data/npcs';
import { RECIPES } from '../data/recipes';
import {
  CreatureDiscoveryRecord,
  CreatureSpeciesId,
  GameSettings,
  PartnerState,
  TerraSaveData,
} from '../types/game';
import {
  BASE_INVENTORY_SLOTS,
  createItemInstance,
  ensureInventorySize,
} from './inventorySystem';

const SAVE_STORAGE_KEY = 'project_terra_save_v2';
const SETTINGS_STORAGE_KEY = 'project_terra_settings_v1';
export const CURRENT_SAVE_VERSION = 4;

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsPreset:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: coarse)').matches
      ? 'medium'
      : 'high',
  cameraSensitivity: 1.0,
  masterVolume: 0.75,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  muted: false,
  survivalEnabled: true,
  mobileControlsMode: 'auto',
};

export function createInitialSaveData(): TerraSaveData {
  const axe = createItemInstance('woodcutting_axe', 1, 1);
  const pick = createItemInstance('mining_tool', 1, 1);
  const berries = createItemInstance('berries', 4);
  const flask = createItemInstance('water_flask', 2);
  const wood = createItemInstance('wood', 4);
  const stone = createItemInstance('stone', 4);

  const inventory = ensureInventorySize(
    [pick, berries, flask, wood, stone],
    BASE_INVENTORY_SLOTS,
  );

  const unlockedDefaults = RECIPES.filter((r) => r.unlockedByDefault).map((r) => r.id);

  const emptyCreatures = {} as Record<CreatureSpeciesId, CreatureDiscoveryRecord>;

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
    weather: 'clear',
    xp: 0,
    level: 1,
    inventory,
    hotbar: [axe.uid, pick.uid, berries.uid, flask.uid, null, null],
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
    settings: loadStandaloneSettings(),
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
    return {
      ...fallback,
      ...parsed,
      version: CURRENT_SAVE_VERSION,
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
          ? parsed.family.children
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
      survival: { ...fallback.survival, ...(parsed.survival ?? {}) },
      questProgress: { ...fallback.questProgress, ...(parsed.questProgress ?? {}) },
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      discoveredLocations: Array.isArray(parsed.discoveredLocations)
        ? parsed.discoveredLocations
        : fallback.discoveredLocations,
      discoveredCreatures: parsed.discoveredCreatures ?? fallback.discoveredCreatures,
      buildings: Array.isArray(parsed.buildings) ? parsed.buildings : fallback.buildings,
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : fallback.inventory,
      hotbar: Array.isArray(parsed.hotbar) ? parsed.hotbar : fallback.hotbar,
      unlockedRecipes: Array.isArray(parsed.unlockedRecipes)
        ? parsed.unlockedRecipes
        : fallback.unlockedRecipes,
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

