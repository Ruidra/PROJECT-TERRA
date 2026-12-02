import {
  CharacterProfile,
  NpcDefinition,
  NpcRuntimeState,
  RelationshipStage,
} from '../types/game';

export const SKIN_TONES = [
  { id: 'porcelain', label: 'Fair', hex: '#F3D2BE' },
  { id: 'warm_sand', label: 'Warm Sand', hex: '#E3B998' },
  { id: 'olive', label: 'Olive', hex: '#C89B72' },
  { id: 'bronze', label: 'Bronze', hex: '#A97149' },
  { id: 'espresso', label: 'Deep Umber', hex: '#6F462B' },
  { id: 'ebony', label: 'Rich Ebony', hex: '#4B2E1E' },
];

export const HAIR_COLORS = [
  { id: 'chestnut', label: 'Chestnut', hex: '#3A261B' },
  { id: 'obsidian', label: 'Obsidian', hex: '#1B1D24' },
  { id: 'auburn', label: 'Auburn', hex: '#8C3B2B' },
  { id: 'honey', label: 'Honey Gold', hex: '#C89B4F' },
  { id: 'silver', label: 'Silver Birch', hex: '#CBD5E1' },
  { id: 'teal_dye', label: 'Crystal Teal', hex: '#2DD4BF' },
];

export const OUTFIT_COLORS = [
  { id: 'slate', label: 'Slate Blue', hex: '#3B4D61' },
  { id: 'forest', label: 'Valley Pine', hex: '#2D6A4F' },
  { id: 'amber', label: 'Frontier Amber', hex: '#B45309' },
  { id: 'crimson', label: 'Terracotta', hex: '#9F3A3A' },
  { id: 'indigo', label: 'Starlight', hex: '#3730A3' },
  { id: 'stone', label: 'Warm Linen', hex: '#78716C' },
];

export const DEFAULT_CHARACTER_PROFILE: CharacterProfile = {
  name: 'Pioneer',
  gender: 'female',
  skinTone: '#E3B998',
  faceStyle: 'warm',
  hairStyle: 'ponytail',
  hairColor: '#3A261B',
  outfitStyle: 'pioneer',
  outfitColor: '#3B4D61',
  expression: 'neutral',
};

export const NPCS: NpcDefinition[] = [
  {
    id: 'npc_elena',
    name: 'Elena Vance',
    role: 'Village Botanist & Farmer',
    personality: 'Warm, nurturing, attentive to Terra’s soil',
    bio: 'Cultivates the Green Valley community garden and studies how native berries thrive near crystal runoff.',
    ageGroup: 'adult',
    canRomance: true,
    workStyle: 'garden',
    appearance: {
      gender: 'female',
      skinTone: '#E3B998',
      hairStyle: 'long_waves',
      hairColor: '#8C3B2B',
      outfitColor: '#2D6A4F',
      accentColor: '#D99B43',
      pantsColor: '#3B4232',
      accessory: 'sunhat',
    },
    homePos: [20, -2],
    workPos: [8, -16],
    plazaPos: [14, -8],
    workLabel: 'Tending Valley Garden',
    favoriteItems: ['berries', 'leaves', 'healing_salve'],
    interests: ['Botany', 'Organic Farming', 'Morning Rain'],
    greetings: [
      'Good to see you out and about! The soil here responds wonderfully to morning mist.',
      'I just checked the berry beds—fresh sprouts are coming up faster than expected.',
    ],
    workLines: [
      'If you ever build your own garden, keep wood and leaves handy for compost.',
      'Moss Pikas love nibbling the outer leaves, though they bolt the moment anyone walks near.',
    ],
    friendLines: [
      'Honestly, talking with you makes the long harvest shifts feel effortless.',
      'I saved a bundle of hardy seeds in case you ever want to expand your homestead.',
    ],
    partnerLines: [
      'Whenever you walk into the plaza, the whole valley feels a little warmer.',
      'I’ve been picturing a sunlit porch with herb planters—maybe somewhere we share together.',
    ],
  },
  {
    id: 'npc_marcus',
    name: 'Marcus Thorne',
    role: 'Master Carpenter & Builder',
    personality: 'Steady, practical, proud of honest craftsmanship',
    bio: 'Built the first timber cottages in Green Valley and helps settlers reinforce shelters against highland winds.',
    ageGroup: 'adult',
    canRomance: true,
    workStyle: 'craft',
    appearance: {
      gender: 'male',
      skinTone: '#A97149',
      hairStyle: 'short_crop',
      hairColor: '#1B1D24',
      outfitColor: '#7C4D2D',
      accentColor: '#94A3B8',
      pantsColor: '#2E3440',
      accessory: 'apron',
    },
    homePos: [22, -16],
    workPos: [22, -11],
    plazaPos: [16, -6],
    workLabel: 'Framing Timber',
    favoriteItems: ['wood', 'iron_ore', 'repair_kit'],
    interests: ['Architecture', 'Joinery', 'Sturdy Cabins'],
    greetings: [
      'Morning! Measure twice, cut once—that’s how a shelter survives a Misty Mountain gale.',
      'Your footwork looks solid. Been swinging a woodcutting axe lately?',
    ],
    workLines: [
      'Good timber is everywhere in Green Forest, and stone from the ridges locks foundations tight.',
      'If your tools wear down, keep Repair Kits stocked or set up a Repair Station.',
    ],
    friendLines: [
      'You’ve got a real builder’s eye. I’d trust your joints in a storm any day.',
      'Stop by the workshop anytime—there’s always a spare seat by the hearth.',
    ],
    partnerLines: [
      'Building cabins is my trade, but building a life alongside you means far more.',
      'Whenever you want to raise a proper family house, say the word and I’ll help frame every beam.',
    ],
  },
  {
    id: 'npc_aria',
    name: 'Aria Lin',
    role: 'Crystal Researcher',
    personality: 'Curious, sharp-witted, fascinated by ancient harmonics',
    bio: 'Catalogs Terra’s azure crystals and studies the faint resonance linking Crystal Lake to the Ancient Ruins.',
    ageGroup: 'adult',
    canRomance: true,
    workStyle: 'research',
    appearance: {
      gender: 'female',
      skinTone: '#F3D2BE',
      hairStyle: 'ponytail',
      hairColor: '#1B1D24',
      outfitColor: '#1E3A5F',
      accentColor: '#38BDF8',
      pantsColor: '#1E293B',
      accessory: 'glasses',
    },
    homePos: [6, -4],
    workPos: [26, -6],
    plazaPos: [13, -10],
    workLabel: 'Calibrating Crystal Lens',
    favoriteItems: ['crystal', 'energy_shard', 'field_lantern'],
    interests: ['Xenogeology', 'Acoustics', 'Stargazing'],
    greetings: [
      'Wait—listen closely. Can you hear that faint hum from the eastern lake island?',
      'Hey! Have you charted the Abandoned Research Station northeast of here yet?',
    ],
    workLines: [
      'A Research Station lets you decode crystal schematics for high-tier bows and exo-suits.',
      'The Astral Lumina near the southwest ruins only appear when the air feels calm.',
    ],
    friendLines: [
      'Most folks tune out my harmonic frequency rambles, so I really appreciate your curiosity.',
      'Here’s a tip: Rare Energy Shards are safest to harvest once you’ve got reinforced gear.',
    ],
    partnerLines: [
      'Out of every phenomenon on Terra, you’re still my favorite discovery.',
      'I’d love to spend our evenings stargazing from a quiet balcony together.',
    ],
  },
  {
    id: 'npc_jonas',
    name: 'Jonas Reed',
    role: 'Lakeside Fisher & Boatwright',
    personality: 'Laid-back, observant, full of lake lore',
    bio: 'Keeps watch over the Crystal Lake shoreline and crafts cedar skiffs for calm-water crossings.',
    ageGroup: 'adult',
    canRomance: true,
    workStyle: 'fish',
    appearance: {
      gender: 'male',
      skinTone: '#C89B72',
      hairStyle: 'ranger_sweep',
      hairColor: '#C89B4F',
      outfitColor: '#3B4D61',
      accentColor: '#F59E0B',
      pantsColor: '#374151',
      accessory: 'cap',
    },
    homePos: [25, 2],
    workPos: [28, 14],
    plazaPos: [17, -9],
    workLabel: 'Mending Nets at Lake',
    favoriteItems: ['water_flask', 'cooked_ration', 'fiber'],
    interests: ['Fishing', 'Wooden Boats', 'Waterfall Acoustics'],
    greetings: [
      'Breeze off Crystal Lake is crisp today. You can drink straight from the clean shallows if you get parched.',
      'Seen any Skyfin Finches diving near the waterfall? Means the fish are active.',
    ],
    workLines: [
      'The small island in the middle of Crystal Lake holds bright mineral clusters.',
      'Weaving plant fiber into tight cordage is half the secret to a durable bow or fishing line.',
    ],
    friendLines: [
      'You’ve got calm energy—the kind that doesn’t spook the Sylvan Stags.',
      'When the sun sets orange over the water, there’s nowhere better in the valley.',
    ],
    partnerLines: [
      'I used to think the lake was the quietest place in the world, until walking beside you felt even more peaceful.',
      'Anytime you want to build by the water, count me in.',
    ],
  },
  {
    id: 'npc_clara',
    name: 'Clara Mercer',
    role: 'Village Baker & Market Keeper',
    personality: 'Generous, cheerful, keeps everyone fed and smiling',
    bio: 'Runs the Green Valley Hearth Stall, turning wild berries and rations into hearty meals.',
    ageGroup: 'adult',
    canRomance: true,
    workStyle: 'cook',
    appearance: {
      gender: 'female',
      skinTone: '#6F462B',
      hairStyle: 'curly_bob',
      hairColor: '#1B1D24',
      outfitColor: '#9F3A3A',
      accentColor: '#FDE68A',
      pantsColor: '#4A362C',
      accessory: 'apron',
    },
    homePos: [10, -2],
    workPos: [12, -8],
    plazaPos: [15, -7],
    workLabel: 'Tending Hearth Market',
    favoriteItems: ['berries', 'cooked_ration', 'wood'],
    interests: ['Baking', 'Festivals', 'Hospitality'],
    greetings: [
      'Welcome to the plaza! Never explore on an empty stomach—carry berries or cooked rations.',
      'The hearth smells wonderful today! How are your supplies holding up?',
    ],
    workLines: [
      'A simple Campfire keeps you warm at night and lets you prepare nourishing rations.',
      'Once our village market expands, settlers will trade goods right here in the square.',
    ],
    friendLines: [
      'You always brighten the market whenever you drop by!',
      'Remember to rest near a shelter or campfire if you’ve been trekking through the mountains.',
    ],
    partnerLines: [
      'I always set aside the warmest loaf just in case you stop by.',
      'Sharing dinner at our own table every evening sounds like a dream.',
    ],
  },
  {
    id: 'npc_samira',
    name: 'Dr. Samira Patel',
    role: 'Valley Medic & Herbalist',
    personality: 'Composed, compassionate, deeply reliable',
    bio: 'Maintains the Valley Clinic and formulates herbal salves from forest foliage.',
    ageGroup: 'adult',
    canRomance: true,
    workStyle: 'heal',
    appearance: {
      gender: 'female',
      skinTone: '#A97149',
      hairStyle: 'ponytail',
      hairColor: '#1B1D24',
      outfitColor: '#E2E8F0',
      accentColor: '#2DD4BF',
      pantsColor: '#334155',
      accessory: 'stethoscope',
    },
    homePos: [4, -12],
    workPos: [6, -12],
    plazaPos: [12, -10],
    workLabel: 'Organizing Clinic Remedies',
    favoriteItems: ['healing_salve', 'leaves', 'water_flask'],
    interests: ['Herbal Medicine', 'First Aid', 'Wellness'],
    greetings: [
      'Hello there. Stay hydrated and watch your footing near the northern cliffs.',
      'I’m cataloging new restorative herbs—Terra’s flora is remarkably gentle.',
    ],
    workLines: [
      'You can craft Herbal Salve right from your pocket menu using Leaves, Berries, and Fiber.',
      'Cold nights in Misty Mountains drop your temperature—wear insulated gear or light a campfire.',
    ],
    friendLines: [
      'It’s reassuring knowing someone as capable as you is watching over the valley.',
      'Don’t forget to slow down and rest when your stamina wears thin.',
    ],
    partnerLines: [
      'I spend my days caring for everyone here—let me take care of you too.',
      'Home feels much steadier when you’re in it.',
    ],
  },
  {
    id: 'npc_leo',
    name: 'Leo Sterling',
    role: 'Highland Scout & Cartographer',
    personality: 'Adventurous, upbeat, always mapping new trails',
    bio: 'Scouts the Misty Mountain switchbacks and warns newcomers about territorial Terradons.',
    ageGroup: 'adult',
    canRomance: true,
    workStyle: 'scout',
    appearance: {
      gender: 'male',
      skinTone: '#F3D2BE',
      hairStyle: 'ranger_sweep',
      hairColor: '#8C3B2B',
      outfitColor: '#78716C',
      accentColor: '#10B981',
      pantsColor: '#3F4238',
      accessory: 'satchel',
    },
    homePos: [4, -20],
    workPos: [-4, -30],
    plazaPos: [18, -8],
    workLabel: 'Mapping Northern Ridge',
    favoriteItems: ['stone_sword', 'wooden_bow', 'cooked_ration'],
    interests: ['Mountaineering', 'Cartography', 'Wildlife Tracking'],
    greetings: [
      'Hey trailblazer! The view from Echo Cave up north is worth every step.',
      'Watch out near the basalt ridges—Terradon Crushers stomp before they charge.',
    ],
    workLines: [
      'Press M anytime to inspect your Survey Map. Exploring new regions fills in the valleys.',
      'A Crystal Bow gives you serious reach if you need to keep distance from highland beasts.',
    ],
    friendLines: [
      'You cover ground faster than anyone else in the settlement!',
      'Let’s compare trail notes sometime over a campfire.',
    ],
    partnerLines: [
      'Every trail I chart somehow leads back to where you are.',
      'Whether we climb mountains or build a quiet cabin, I’m glad we’re a team.',
    ],
  },
  {
    id: 'npc_nora',
    name: 'Nora Vale',
    role: 'Village Archivist & Storyteller',
    personality: 'Thoughtful, poetic, remembers every milestone',
    bio: 'Preserves the valley’s history, leads evening lantern gatherings, and studies the southwest ruins.',
    ageGroup: 'elder',
    canRomance: false,
    workStyle: 'archive',
    appearance: {
      gender: 'female',
      skinTone: '#E3B998',
      hairStyle: 'curly_bob',
      hairColor: '#CBD5E1',
      outfitColor: '#3730A3',
      accentColor: '#F59E0B',
      pantsColor: '#2B2B40',
      accessory: 'glasses',
    },
    homePos: [18, -14],
    workPos: [15, -13],
    plazaPos: [15, -9],
    workLabel: 'Archiving Valley Chronicles',
    favoriteItems: ['crystal', 'berries', 'wood'],
    interests: ['Ancient History', 'Festivals', 'Oral Storytelling'],
    greetings: [
      'Greetings, young pioneer. Every stone in this valley carries a quiet story.',
      'Evening lantern hour brings everyone together—community makes a planet feel like home.',
    ],
    workLines: [
      'The southwest Ancient Ruins hold inscriptions older than any settlement on Terra.',
      'Keep your Exploration Journal close; every creature and landmark matters.',
    ],
    friendLines: [
      'You’ve brought new warmth and purpose to Green Valley. Everyone speaks kindly of you.',
      'When you build a home and gather friends around, the valley truly comes alive.',
    ],
    partnerLines: [],
  },
];

export function computeRelationshipStage(
  friendship: number,
  current: RelationshipStage,
  canRomance: boolean,
): RelationshipStage {
  if (current === 'spouse') return 'spouse';
  if (current === 'partner' && canRomance && friendship >= 70) return 'partner';
  if (friendship >= 60) return 'close_friend';
  if (friendship >= 35) return 'friend';
  if (friendship >= 15) return 'acquaintance';
  return 'stranger';
}

export function getRelationshipLabel(stage: RelationshipStage): string {
  switch (stage) {
    case 'stranger':
      return 'Stranger';
    case 'acquaintance':
      return 'Acquaintance';
    case 'friend':
      return 'Friend';
    case 'close_friend':
      return 'Close Friend';
    case 'partner':
      return 'Partner';
    case 'spouse':
      return 'Spouse';
  }
}

export function createInitialNpcStates(): Record<string, NpcRuntimeState> {
  const map: Record<string, NpcRuntimeState> = {};
  for (const n of NPCS) {
    map[n.id] = {
      id: n.id,
      friendship: 12,
      relationshipStage: 'stranger',
      mood: 'content',
      memories: [`First met in the Green Valley.`],
      talkCount: 0,
      giftedCount: 0,
      lastInteractionDay: 0,
    };
  }
  return map;
}

export function getNpcInterestsLine(npc: NpcDefinition, talkCount: number): string {
  const topic = npc.interests[talkCount % npc.interests.length] ?? npc.interests[0] ?? 'Valley life';
  return `I love talking about ${topic}. ${npc.bio}`;
}

