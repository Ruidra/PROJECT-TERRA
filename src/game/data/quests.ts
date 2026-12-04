import { CreatureBehaviorRole, CreatureSpeciesId, QuestDefinition, Rarity } from '../types/game';

export interface CreatureSpeciesInfo {
  id: CreatureSpeciesId;
  name: string;
  classification: string;
  behaviorRole: CreatureBehaviorRole;
  rarity: Rarity;
  habitat: string;
  temperament: 'timid' | 'curious' | 'territorial' | 'elusive';
  maxHp: number;
  speed: number;
  damage: number;
  drops: { itemId: string; min: number; max: number }[];
  description: string;
}

export function getBehaviorRoleForClassification(classification: string): CreatureBehaviorRole {
  const c = classification.toLowerCase();
  if (c.includes('predator') || c.includes('prehistoric') || c.includes('territorial') || c.includes('shark')) {
    return 'territorial_charge';
  }
  if (c.includes('forager') || c.includes('omnivore')) {
    return 'forage';
  }
  return 'flee';
}

export const CREATURE_SPECIES: Record<CreatureSpeciesId, CreatureSpeciesInfo> = {
  moss_pika: {
    id: 'moss_pika',
    name: 'Moss Pika',
    classification: 'Small Forest Animal',
    behaviorRole: 'flee',
    rarity: 'common',
    habitat: 'Green Forest & Meadow Trails',
    temperament: 'timid',
    maxHp: 28,
    speed: 4.8,
    damage: 0,
    drops: [
      { itemId: 'fiber', min: 1, max: 3 },
      { itemId: 'berries', min: 1, max: 2 },
    ],
    description:
      'Swift moss-backed burrower with tufted ears. Forages near fallen logs and darts into brush when startled.',
  },
  skyfin_finch: {
    id: 'skyfin_finch',
    name: 'Skyfin Finch',
    classification: 'Terra Avian',
    behaviorRole: 'flee',
    rarity: 'common',
    habitat: 'Green Forest Canopy & Crystal Lake Shore',
    temperament: 'timid',
    maxHp: 20,
    speed: 6.2,
    damage: 0,
    drops: [
      { itemId: 'leaves', min: 1, max: 2 },
      { itemId: 'berries', min: 1, max: 2 },
    ],
    description:
      'Iridescent teal-winged glider that wheels in tight flocks above clearings and lakeside reeds.',
  },
  sylvan_stag: {
    id: 'sylvan_stag',
    name: 'Sylvan Stag',
    classification: 'Deer-like Herbivore',
    behaviorRole: 'flee',
    rarity: 'uncommon',
    habitat: 'Green Forest & Lake Meadows',
    temperament: 'timid',
    maxHp: 65,
    speed: 6.8,
    damage: 0,
    drops: [
      { itemId: 'hide', min: 2, max: 4 },
      { itemId: 'fiber', min: 2, max: 3 },
    ],
    description:
      'Graceful antlered browser whose amber-tipped horns shimmer subtly at twilight.',
  },
  terradon_crusher: {
    id: 'terradon_crusher',
    name: 'Terradon Crusher',
    classification: 'Large Prehistoric Beast',
    behaviorRole: 'territorial_charge',
    rarity: 'rare',
    habitat: 'Misty Mountains & Basalt Ridges',
    temperament: 'territorial',
    maxHp: 150,
    speed: 3.9,
    damage: 18,
    drops: [
      { itemId: 'hide', min: 3, max: 5 },
      { itemId: 'iron_ore', min: 2, max: 4 },
      { itemId: 'stone', min: 3, max: 5 },
    ],
    description:
      'Armored prehistoric quadruped with basalt crest plates. Signals intruders with a heavy ground stomp before charging.',
  },
  astral_lumina: {
    id: 'astral_lumina',
    name: 'Astral Lumina',
    classification: 'Rare Mysterious Alien Creature',
    behaviorRole: 'flee',
    rarity: 'epic',
    habitat: 'Ancient Ruins & Crystal Island',
    temperament: 'elusive',
    maxHp: 95,
    speed: 5.5,
    damage: 12,
    drops: [
      { itemId: 'energy_shard', min: 1, max: 3 },
      { itemId: 'crystal', min: 2, max: 4 },
    ],
    description:
      'Bioluminescent crystalline entity drifting silently between ancient monoliths. Emits harmonic chimes when approached.',
  },
  meadow_fox: {
    id: 'meadow_fox',
    name: 'Meadow Red Fox',
    classification: 'Wild Woodland Forager',
    behaviorRole: 'forage',
    rarity: 'common',
    habitat: 'Green Forest & Homestead Clearing',
    temperament: 'curious',
    maxHp: 42,
    speed: 6.0,
    damage: 0,
    drops: [
      { itemId: 'hide', min: 1, max: 3 },
      { itemId: 'berries', min: 1, max: 2 },
    ],
    description:
      'Nimble russet woodland forager that sniffs out wild berries and keeps a wary watch before dashing away if crowded.',
  },
  wild_boar: {
    id: 'wild_boar',
    name: 'Tusker Valley Boar',
    classification: 'Territorial Forager Beast',
    behaviorRole: 'territorial_charge',
    rarity: 'uncommon',
    habitat: 'Forest Ridges & Ancient Ruins Border',
    temperament: 'territorial',
    maxHp: 85,
    speed: 5.2,
    damage: 13,
    drops: [
      { itemId: 'hide', min: 2, max: 4 },
      { itemId: 'truffle_mushroom', min: 1, max: 2 },
    ],
    description:
      'Bristled tusker that roots through forest moss for truffles and fiercely charges intruders who step inside its clearing.',
  },
  timber_wolf: {
    id: 'timber_wolf',
    name: 'Misty Ridge Wolf',
    classification: 'Apex Pack Predator',
    behaviorRole: 'territorial_charge',
    rarity: 'rare',
    habitat: 'Misty Mountains & Northern Ridge',
    temperament: 'territorial',
    maxHp: 110,
    speed: 6.4,
    damage: 16,
    drops: [
      { itemId: 'hide', min: 2, max: 4 },
      { itemId: 'iron_ore', min: 1, max: 2 },
    ],
    description:
      'Silver-gray mountain predator with glowing amber eyes. Crouches with a low snarl before launching a high-speed lunge.',
  },
  river_otter: {
    id: 'river_otter',
    name: 'Emerald River Otter',
    classification: 'Amphibious Shoreline Forager',
    behaviorRole: 'forage',
    rarity: 'uncommon',
    habitat: 'Emerald River & Crystal Lake Shores',
    temperament: 'curious',
    maxHp: 38,
    speed: 5.4,
    damage: 0,
    drops: [
      { itemId: 'raw_fish', min: 1, max: 2 },
      { itemId: 'fiber', min: 1, max: 2 },
    ],
    description:
      'Playful sleek forager that hunts river trout along pebbles and splashes swiftly into deeper current when startled.',
  },
  river_trout: {
    id: 'river_trout',
    name: 'Crystal River Trout',
    classification: 'Freshwater Aquatic Schooler',
    behaviorRole: 'flee',
    rarity: 'common',
    habitat: 'Emerald River & Crystal Lake Shallows',
    temperament: 'timid',
    maxHp: 16,
    speed: 4.5,
    damage: 0,
    drops: [{ itemId: 'raw_fish', min: 1, max: 2 }],
    description:
      'Glinting emerald-and-silver freshwater fish darting in schools near reeds and river boulders.',
  },
  crystal_shark: {
    id: 'crystal_shark',
    name: 'Razorfin Lake Shark',
    classification: 'Apex Aquatic Predator',
    behaviorRole: 'territorial_charge',
    rarity: 'rare',
    habitat: 'Deep Crystal Lake & Lower Emerald River',
    temperament: 'territorial',
    maxHp: 135,
    speed: 6.6,
    damage: 20,
    drops: [
      { itemId: 'raw_fish', min: 2, max: 4 },
      { itemId: 'shark_fin', min: 1, max: 2 },
    ],
    description:
      'Sleek freshwater shark whose steel-gray dorsal fin slices the surface before charging swimmers who venture into deep water.',
  },
};

export const QUESTS: QuestDefinition[] = [
  {
    id: 'quest_first_steps',
    title: 'First Steps in the Valley',
    description: 'Survey the Green Forest and gather foundational timber and stone.',
    objectiveText: 'Explore Green Forest & harvest 4 resource nodes',
    xpReward: 60,
    rewardItems: [
      { itemId: 'berries', quantity: 4 },
      { itemId: 'fiber', quantity: 4 },
    ],
  },
  {
    id: 'quest_water_discovery',
    title: 'Water Discovery',
    description: 'Follow the eastern slope to discover Crystal Lake and its waterfall basin.',
    objectiveText: 'Discover Crystal Lake',
    xpReward: 80,
    rewardItems: [{ itemId: 'water_flask', quantity: 2 }],
  },
  {
    id: 'quest_build_workbench',
    title: 'Forge the Bench',
    description: 'Craft and place a Basic Workbench to unlock weapons, armor, and structures.',
    objectiveText: 'Place a Basic Workbench in the world',
    xpReward: 100,
    rewardItems: [
      { itemId: 'wood', quantity: 4 },
      { itemId: 'stone', quantity: 4 },
    ],
  },
  {
    id: 'quest_craft_first_gear',
    title: 'Prepared Explorer',
    description: 'Craft at least 2 items (such as a Stone Sword, Wooden Bow, or Basic Backpack).',
    objectiveText: 'Craft 2 items at any crafting interface',
    xpReward: 110,
    rewardItems: [{ itemId: 'repair_kit', quantity: 1 }],
  },
  {
    id: 'quest_establish_shelter',
    title: 'Home on Terra',
    description: 'Build a Wooden Shelter or Small Wooden House to anchor your expedition.',
    objectiveText: 'Place a Wooden Shelter or Small Wooden House',
    xpReward: 150,
    rewardItems: [{ itemId: 'cooked_ration', quantity: 2 }],
  },
  {
    id: 'quest_lost_research',
    title: 'Lost Research',
    description: 'Locate the Abandoned Research Station northeast of the valley.',
    objectiveText: 'Discover Abandoned Research Station',
    xpReward: 140,
    rewardItems: [{ itemId: 'iron_ore', quantity: 4 }],
  },
  {
    id: 'quest_crystal_discovery',
    title: 'Crystal Resonance',
    description: 'Seek out glowing mineral formations near Crystal Lake or Echo Cave.',
    objectiveText: 'Collect Crystal or Rare Energy Shards',
    xpReward: 160,
    unlockRecipes: ['craft_crystal_buckler'],
    rewardItems: [{ itemId: 'crystal', quantity: 2 }],
  },
  {
    id: 'quest_ancient_mystery',
    title: 'Ancient Mystery',
    description: 'Venture into the southwest Ancient Ruins and study its monoliths.',
    objectiveText: 'Discover Ancient Ruins',
    xpReward: 180,
    unlockRecipes: ['craft_ancient_blade'],
    rewardItems: [{ itemId: 'energy_shard', quantity: 1 }],
  },
  {
    id: 'quest_unlock_research',
    title: 'Frontier Science',
    description: 'Construct a Research Station and unlock a new schematic.',
    objectiveText: 'Unlock any schematic via Research Station',
    xpReward: 220,
    rewardItems: [{ itemId: 'energy_shard', quantity: 2 }],
  },
  {
    id: 'quest_rare_creature',
    title: 'Living Planet',
    description: 'Observe and log 3 unique Terra creatures, including a Rare or Alien species.',
    objectiveText: 'Discover 3 species + 1 Rare/Alien creature',
    xpReward: 250,
    unlockRecipes: ['craft_crystal_bow'],
    rewardItems: [{ itemId: 'healing_salve', quantity: 2 }],
  },
  {
    id: 'quest_upgrade_gear',
    title: 'Master Armorer',
    description: 'Upgrade any weapon or equipment piece at an Advanced Workbench.',
    objectiveText: 'Upgrade 1 item to Lv. 2+',
    xpReward: 280,
    unlockRecipes: ['craft_energy_sword'],
    rewardItems: [{ itemId: 'energy_shard', quantity: 2 }],
  },
];
