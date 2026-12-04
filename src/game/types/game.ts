export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type ItemCategory =
  | 'weapons'
  | 'tools'
  | 'resources'
  | 'equipment'
  | 'food'
  | 'materials'
  | 'special';

export type WeaponKind = 'melee' | 'ranged' | 'utility';

export type EquipmentSlot =
  | 'head'
  | 'body'
  | 'legs'
  | 'feet'
  | 'backpack'
  | 'mainHand'
  | 'secondaryHand';

export type CraftingStationType =
  | 'pocket'
  | 'basic_workbench'
  | 'advanced_workbench'
  | 'research_station'
  | 'repair_station';

export type BuildingType =
  | 'wooden_house'
  | 'storage_box'
  | 'campfire'
  | 'basic_workbench'
  | 'advanced_workbench'
  | 'wooden_shelter'
  | 'research_station'
  | 'repair_station'
  | 'stone_lantern'
  | 'crystal_totem'
  | 'wooden_fence'
  | 'pet_bed'
  | 'pet_house'
  | 'chicken_coop'
  | 'animal_barn'
  | 'feeding_trough'
  | 'garden_plot'
  | 'greenhouse';

export type CreatureBehaviorRole = 'flee' | 'territorial_charge' | 'forage';

export type CreatureSpeciesId =
  | 'moss_pika'
  | 'skyfin_finch'
  | 'sylvan_stag'
  | 'terradon_crusher'
  | 'astral_lumina'
  | 'meadow_fox'
  | 'wild_boar'
  | 'timber_wolf'
  | 'river_otter'
  | 'river_trout'
  | 'crystal_shark';

export interface ItemStats {
  damage?: number;
  attackSpeed?: number;
  range?: number;
  harvestWood?: number;
  harvestStone?: number;
  repairPower?: number;
  defense?: number;
  maxStaminaBonus?: number;
  insulation?: number;
  carryCapacityBonus?: number;
  extraSlots?: number;
  speedBonus?: number;
  hungerRestore?: number;
  thirstRestore?: number;
  healthRestore?: number;
  staminaRestore?: number;
  restRestore?: number;
  tempRestore?: number;
}

export interface ItemDefinition {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: Rarity;
  weight: number;
  maxStack: number;
  maxDurability?: number;
  weaponKind?: WeaponKind;
  equipSlot?: EquipmentSlot;
  placeableBuilding?: BuildingType;
  plantsCropId?: GardenCropId;
  armorSet?: 'protective' | 'explorer' | 'reinforced' | 'energy';
  stats?: ItemStats;
  seasonalBonus?: {
    seasons: SeasonId[];
    label: string;
    extraStats: Partial<ItemStats>;
  };
}

export interface InventoryItemInstance {
  uid: string;
  itemId: string;
  quantity: number;
  durability?: number;
  maxDurability?: number;
  upgradeLevel?: number;
}

export interface EquipmentState {
  head: InventoryItemInstance | null;
  body: InventoryItemInstance | null;
  legs: InventoryItemInstance | null;
  feet: InventoryItemInstance | null;
  backpack: InventoryItemInstance | null;
  mainHand: InventoryItemInstance | null;
  secondaryHand: InventoryItemInstance | null;
}

export interface RecipeIngredient {
  itemId: string;
  quantity: number;
}

export interface CraftingRecipe {
  id: string;
  outputItemId: string;
  outputQuantity: number;
  station: CraftingStationType;
  ingredients: RecipeIngredient[];
  craftDurationSec: number;
  unlockedByDefault: boolean;
  researchCost?: RecipeIngredient[];
  researchXpReward?: number;
  allowedSeasons?: SeasonId[];
  bonusSeasons?: SeasonId[];
  seasonalTag?: string;
}

export interface BuildingDefinition {
  type: BuildingType;
  name: string;
  description: string;
  category: 'station' | 'shelter' | 'storage' | 'utility' | 'decor';
  stationType?: CraftingStationType;
  cost: RecipeIngredient[];
  radius: number;
  height: number;
  providesWarmth?: boolean;
  allowsRest?: boolean;
  maxDurability: number;
}

export interface PlacedBuilding {
  id: string;
  type: BuildingType;
  position: [number, number, number];
  rotationY: number;
  durability: number;
  maxDurability: number;
  ownerId: string;
  accessMode: 'shared' | 'private';
  storageItems?: (InventoryItemInstance | null)[];
  createdAt: number;
}

export interface SurvivalStats {
  enabled: boolean;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  thirst: number;
  temperature: number; // Celsius, 37 ideal
  rest: number;
  wetness: number; // 0..100
}

export interface CreatureDiscoveryRecord {
  speciesId: CreatureSpeciesId;
  discoveredAt: number;
  sightings: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  objectiveText: string;
  xpReward: number;
  unlockRecipes?: string[];
  rewardItems?: RecipeIngredient[];
}

export interface QuestProgress {
  completedIds: string[];
  claimedIds: string[];
  harvestedNodes: number;
  craftedCount: number;
  builtCount: number;
  upgradedCount: number;
  discoveredRareCrystal: boolean;
}

export interface ActiveCraftTask {
  recipeId: string;
  station: CraftingStationType;
  startedAt: number;
  durationMs: number;
}

export interface NotificationToast {
  id: string;
  title: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning' | 'discovery';
  createdAt: number;
}

export type RegionId =
  | 'green_forest'
  | 'crystal_lake'
  | 'misty_mountains'
  | 'research_station'
  | 'ancient_ruins';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherType =
  | 'clear'
  | 'sunny'
  | 'cloudy'
  | 'light_rain'
  | 'heavy_rain'
  | 'thunderstorm'
  | 'fog'
  | 'windy'
  | 'frost'
  | 'snow';

export interface ForecastDay {
  dayOffset: number; // 0 = today, 1 = tomorrow...
  dayCount: number;
  dayOfSeason: number;
  season: SeasonId;
  weather: WeatherType;
  highTempC: number;
  lowTempC: number;
  rainChance: number; // 0..100
  windKmh: number;
}

export interface SeasonCalendarState {
  season: SeasonId;
  dayOfSeason: number; // 1..daysPerSeason
  year: number;
  daysPerSeason: number;
  seasonStartDay: number;
}

export interface WeatherSimulationState {
  current: WeatherType;
  target: WeatherType;
  transitionProgress: number; // 0..1
  transitionDurationSec: number;
  patternTimerSec: number;
  rainIntensity: number; // 0..1
  windStrength: number; // 0..1
  cloudCoverage: number; // 0..1
  visibilityKm: number; // 0.3..18
  ambientTempC: number;
  wetGroundFactor: number; // 0..1
  lightningCooldownSec: number;
  forecast: ForecastDay[];
}

export type GardenCropId =
  | 'spring_turnip'
  | 'sunberry'
  | 'autumn_pumpkin'
  | 'frostroot'
  | 'emerald_herb'
  | 'starfruit_melon';

export interface GardenPlotState {
  id: string;
  position: [number, number, number];
  cropId: GardenCropId | null;
  growthProgress: number; // 0..100
  soilMoisture: number; // 0..100
  wateredToday: boolean;
  protectedByGreenhouse: boolean;
  stormDamaged: boolean;
  plantedDay: number | null;
  greenhouseId?: string;
}

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';

export interface GameSettings {
  graphicsPreset: GraphicsPreset;
  bloomEnabled?: boolean;
  cameraSensitivity: number; // 0.4 .. 2.0
  masterVolume: number; // 0 .. 1
  musicVolume: number; // 0 .. 1
  sfxVolume: number; // 0 .. 1
  weatherVolume: number; // 0 .. 1
  muted: boolean;
  survivalEnabled: boolean;
  daysPerSeason: number; // 4 .. 12
  mobileControlsMode: 'auto' | 'on' | 'off';
}

export interface RegionDefinition {
  id: RegionId;
  name: string;
  subtitle: string;
  description: string;
  center: [number, number]; // x, z
  radius: number;
  color: string;
  xpReward: number;
}

export type CharacterGender = 'female' | 'male';
export type FaceStyle = 'warm' | 'keen' | 'gentle' | 'bright';
export type HairStyle =
  | 'short_crop'
  | 'long_waves'
  | 'ponytail'
  | 'curly_bob'
  | 'ranger_sweep';
export type OutfitStyle = 'pioneer' | 'meadow' | 'artisan' | 'nomad';
export type CharacterExpression = 'neutral' | 'happy' | 'focused' | 'tired';
export type PlayerPose = 'standing' | 'sitting' | 'sleeping';

export interface CharacterProfile {
  name: string;
  gender: CharacterGender;
  skinTone: string;
  faceStyle: FaceStyle;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  outfitColor: string;
  expression: CharacterExpression;
}

export type RelationshipStage =
  | 'stranger'
  | 'acquaintance'
  | 'friend'
  | 'close_friend'
  | 'partner'
  | 'spouse';

export type NpcMood = 'joyful' | 'content' | 'busy' | 'tired';

export type NpcAccessory =
  | 'none'
  | 'glasses'
  | 'sunhat'
  | 'apron'
  | 'satchel'
  | 'stethoscope'
  | 'cap';

export type NpcWorkStyle =
  | 'garden'
  | 'craft'
  | 'research'
  | 'fish'
  | 'cook'
  | 'heal'
  | 'scout'
  | 'archive';

export type NpcActivityState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'work'
  | 'talk'
  | 'greet'
  | 'sleep';

export interface NpcAppearance {
  gender: CharacterGender;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitColor: string;
  accentColor: string;
  pantsColor?: string;
  accessory?: NpcAccessory;
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  personality: string;
  bio: string;
  ageGroup: 'adult' | 'elder';
  canRomance: boolean;
  workStyle: NpcWorkStyle;
  appearance: NpcAppearance;
  homePos: [number, number];
  workPos: [number, number];
  plazaPos: [number, number];
  workLabel: string;
  favoriteItems: string[];
  interests: string[];
  greetings: string[];
  workLines: string[];
  friendLines: string[];
  partnerLines: string[];
}

export interface NpcRuntimeState {
  id: string;
  friendship: number; // 0..100
  relationshipStage: RelationshipStage;
  mood: NpcMood;
  memories: string[];
  talkCount: number;
  giftedCount: number;
  lastInteractionDay: number;
}

// ============================================================
// Stage 2-7 Architecture: Family, Baby, Child Growth, Home & Civilization
// ============================================================

export type ChildGrowthStage =
  | 'baby'
  | 'toddler'
  | 'young_child'
  | 'older_child'
  | 'teenager';

export interface BabyNeeds {
  hunger: number; // 0..100
  sleep: number; // 0..100
  comfort: number; // 0..100
  happiness: number; // 0..100
  attention: number; // 0..100
}

export interface FamilyChildMember {
  id: string;
  name: string;
  gender: CharacterGender;
  stage: ChildGrowthStage;
  ageDays: number;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitColor: string;
  personality: string;
  mood: NpcMood;
  needs: BabyNeeds;
  skills: {
    curiosity: number;
    creativity: number;
    kindness: number;
  };
  favoriteToy: string;
  carried: boolean;
  obedience?: number; // 0..100
  mischiefReason?: string | null;
  timeOutUntilTime?: number | null;
  choresCompleted?: number;
}

export interface FamilyPhotoRecord {
  id: string;
  title: string;
  members: string[];
  locationName: string;
  dayCount: number;
  createdAt: number;
}

export type PartnerBehaviorMode =
  | 'routine'
  | 'follow'
  | 'hold_hands'
  | 'sitting'
  | 'eating'
  | 'dancing'
  | 'hugging'
  | 'sunset'
  | 'sleeping'
  | 'cooking';

export type PartnerActionKind =
  | 'talk'
  | 'hug'
  | 'hold_hands'
  | 'sit_together'
  | 'eat_together'
  | 'dance'
  | 'watch_sunset'
  | 'sleep_together'
  | 'toggle_follow'
  | 'go_home';

export type SleepPeriodOption = 'morning' | 'afternoon' | 'night' | 'full_8h';

export interface PartnerState {
  id: string;
  name: string;
  gender: CharacterGender;
  personality: string;
  bio: string;
  relationship: number; // 0..100
  happiness: number; // 0..100
  mood: NpcMood;
  mode: PartnerBehaviorMode;
  position: [number, number, number];
  yaw: number;
  insideHouse: boolean;
  currentActivity: string;
  appearance: NpcAppearance;
  favoriteItems: string[];
  memories: string[];
  talkCount: number;
  lastInteractionDay: number;
}

export interface FamilyState {
  spouseNpcId: string | null;
  marriedDay: number | null;
  partner: PartnerState;
  children: FamilyChildMember[];
  photos: FamilyPhotoRecord[];
  agingDaysPerStage: number;
}

export type HouseRoomId =
  | 'living_room'
  | 'kitchen'
  | 'master_bedroom'
  | 'child_bedroom'
  | 'nursery'
  | 'bathroom'
  | 'dining_room'
  | 'garden'
  | 'garage'
  | 'storage_room';

export interface FurniturePlacement {
  id: string;
  kind: string;
  room: HouseRoomId;
  position: [number, number, number];
  rotationY: number;
}

export interface FamilyHomeState {
  owned: boolean;
  houseLevel: number;
  bedQuality: number; // 1 = Basic, 2 = Cozy Timber, 3 = Luxury Cloud
  name: string;
  doorOpen: boolean;
  playerInside: boolean;
  lightsOn: boolean;
  furniture: FurniturePlacement[];
}

export type JobProfession =
  | 'unemployed'
  | 'farmer'
  | 'shopkeeper'
  | 'doctor'
  | 'teacher'
  | 'builder'
  | 'engineer'
  | 'scientist'
  | 'mechanic';

export interface JobState {
  profession: JobProfession;
  rank: number;
  shiftsCompleted: number;
  lastPaidDay: number;
}

export interface CivilizationProgressState {
  tier: number;
  population: number;
  unlockedDistricts: string[];
  communityFunds: number;
  eventsAttended: number;
}

export interface VehicleOwnershipState {
  ownedVehicleIds: string[];
  activeVehicleId: string | null;
}

export type PetSpeciesId = 'dog' | 'cat' | 'rabbit' | 'parrot' | 'songbird' | 'fox' | 'turtle';

export type FarmAnimalSpeciesId =
  | 'chicken'
  | 'cow'
  | 'goat'
  | 'sheep'
  | 'duck'
  | 'pig'
  | 'horse'
  | 'alpaca'
  | 'goose';

export type PetCommandKind = 'sit' | 'stay' | 'spin' | 'follow';

export type AnimalAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'sleep'
  | 'eat'
  | 'drink'
  | 'play'
  | 'follow';

export type AnimalHealthStatus = 'healthy' | 'tired' | 'hungry' | 'unwell';

export interface DomesticPet {
  id: string;
  species: PetSpeciesId;
  breed: string;
  name: string;
  colorHex: string;
  accentHex: string;
  ageDays: number;
  happiness: number; // 0..100
  hunger: number; // 0..100
  thirst: number; // 0..100
  energy: number; // 0..100
  health: number; // 0..100
  healthStatus: AnimalHealthStatus;
  friendship: number; // 0..100
  personality: string;
  routineLabel: string;
  mode: 'routine' | 'follow' | 'walk' | 'sit' | 'stay' | 'sleep';
  trainedLevel: number;
  learnedCommands: PetCommandKind[];
  position: [number, number, number];
  yaw: number;
}

export interface FarmAnimal {
  id: string;
  species: FarmAnimalSpeciesId;
  name: string;
  variant: string;
  colorHex: string;
  accentHex: string;
  ageDays: number;
  isYoung: boolean;
  happiness: number; // 0..100
  hunger: number; // 0..100
  thirst: number; // 0..100
  energy: number; // 0..100
  cleanliness: number; // 0..100
  health: number; // 0..100
  friendship: number; // 0..100
  productReady: boolean;
  productCooldownHours: number;
  lastProductDay: number;
  position: [number, number, number];
  yaw: number;
}

export interface FarmFacilityState {
  barnLevel: number;
  coopLevel: number;
  shelterCleanliness: number; // 0..100
  feedTroughLevel: number; // 0..100
  waterTroughLevel: number; // 0..100
  storage: (InventoryItemInstance | null)[];
  totalProductsCollected: number;
  totalEarnedCredits: number;
}

export interface TerraSaveData {
  version: number;
  playerId: string;
  playerName: string;
  characterProfile: CharacterProfile;
  credits: number;
  position: [number, number, number];
  yaw: number;
  worldTime: number; // 0..24 hours
  dayCount: number;
  weather: WeatherType;
  xp: number;
  level: number;
  inventory: (InventoryItemInstance | null)[];
  hotbar: (string | null)[]; // item uids in inventory or mainHand
  activeHotbarIndex: number;
  equipment: EquipmentState;
  unlockedRecipes: string[];
  buildings: PlacedBuilding[];
  survival: SurvivalStats;
  discoveredLocations: RegionId[];
  discoveredCreatures: Record<CreatureSpeciesId, CreatureDiscoveryRecord>;
  npcStates: Record<string, NpcRuntimeState>;
  family: FamilyState;
  home: FamilyHomeState;
  pets: DomesticPet[];
  farmAnimals: FarmAnimal[];
  farm: FarmFacilityState;
  seasonState: SeasonCalendarState;
  weatherState: WeatherSimulationState;
  gardenPlots: GardenPlotState[];
  job: JobState;
  civilization: CivilizationProgressState;
  vehicles: VehicleOwnershipState;
  questProgress: QuestProgress;
  settings: GameSettings;
  savedAt: number;
}

export interface WorldInteractionTarget {
  kind:
    | 'node'
    | 'building'
    | 'creature'
    | 'water'
    | 'drop'
    | 'lore'
    | 'npc'
    | 'bench'
    | 'house_door'
    | 'bed'
    | 'dining_table'
    | 'sofa'
    | 'partner'
    | 'pet'
    | 'farm_animal'
    | 'farm_trough'
    | 'farm_storage'
    | 'garden_plot'
    | 'fish_catch'
    | 'child';
  id: string;
  label: string;
  subLabel?: string;
  distance: number;
  buildingType?: BuildingType;
  stationType?: CraftingStationType;
}
