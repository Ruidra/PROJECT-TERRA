import { FarmAnimalSpeciesId, PetSpeciesId } from '../types/game';

export interface PetCatalogEntry {
  species: PetSpeciesId;
  label: string;
  adoptCost: number;
  description: string;
  favoriteFoodIds: string[];
  breeds: { name: string; colorHex: string; accentHex: string }[];
  personalities: string[];
}

export const PET_CATALOG: Record<PetSpeciesId, PetCatalogEntry> = {
  dog: {
    species: 'dog',
    label: 'Dog',
    adoptCost: 45,
    description: 'Loyal trail companion who loves walks, fetching balls, and greeting you at the porch.',
    favoriteFoodIds: ['pet_kibble', 'animal_treat', 'cooked_ration'],
    breeds: [
      { name: 'Golden Shepherd', colorHex: '#D49A4A', accentHex: '#F3E1C0' },
      { name: 'Border Collie', colorHex: '#252932', accentHex: '#F8FAFC' },
      { name: 'Terra Husky', colorHex: '#64748B', accentHex: '#E2E8F0' },
    ],
    personalities: ['Loyal & Alert', 'Playful & Energetic', 'Gentle Trail Guide'],
  },
  cat: {
    species: 'cat',
    label: 'Cat',
    adoptCost: 40,
    description: 'Clever homestead companion who basks in sunny windows, chases feather wands, and purrs softly.',
    favoriteFoodIds: ['pet_kibble', 'animal_treat'],
    breeds: [
      { name: 'Ginger Tabby', colorHex: '#D9772B', accentHex: '#FDE68A' },
      { name: 'Tuxedo Shorthair', colorHex: '#1E242E', accentHex: '#F1F5F9' },
      { name: 'Silver Misty', colorHex: '#94A3B8', accentHex: '#CBD5E1' },
    ],
    personalities: ['Curious & Graceful', 'Cozy Hearth Napper', 'Affectionate & Calm'],
  },
  rabbit: {
    species: 'rabbit',
    label: 'Rabbit',
    adoptCost: 30,
    description: 'Soft floppy-eared bunny who hops happily around the garden and nibbles fresh greens.',
    favoriteFoodIds: ['berries', 'leaves', 'animal_treat'],
    breeds: [
      { name: 'Cream Lop', colorHex: '#EADBC8', accentHex: '#A67C52' },
      { name: 'Snow Hare', colorHex: '#F8FAFC', accentHex: '#FDA4AF' },
      { name: 'Cinnamon Dutch', colorHex: '#8C583A', accentHex: '#F1F5F9' },
    ],
    personalities: ['Shy & Sweet', 'Bouncy Explorer', 'Garden Snuggler'],
  },
  parrot: {
    species: 'parrot',
    label: 'Parrot',
    adoptCost: 55,
    description: 'Colorful tropical bird who whistles melodies, perches near your camp, and learns playful tricks.',
    favoriteFoodIds: ['bird_seed', 'berries', 'animal_treat'],
    breeds: [
      { name: 'Scarlet Macaw', colorHex: '#DC2626', accentHex: '#38BDF8' },
      { name: 'Emerald Conure', colorHex: '#16A34A', accentHex: '#FBBF24' },
      { name: 'Cobalt Sunwing', colorHex: '#2563EB', accentHex: '#F59E0B' },
    ],
    personalities: ['Chatty & Bright', 'Musical Whistler', 'Bold Flier'],
  },
  songbird: {
    species: 'songbird',
    label: 'Small Pet Bird',
    adoptCost: 22,
    description: 'Cheerful little finch or canary whose morning chirps brighten the entire Homestead.',
    favoriteFoodIds: ['bird_seed', 'berries'],
    breeds: [
      { name: 'Sun Canary', colorHex: '#FACC15', accentHex: '#FEF08A' },
      { name: 'Azure Finch', colorHex: '#38BDF8', accentHex: '#E0F2FE' },
      { name: 'Peach Blossom', colorHex: '#FB7185', accentHex: '#FFE4E6' },
    ],
    personalities: ['Cheerful Singer', 'Gentle Flutterer', 'Morning Herald'],
  },
  fox: {
    species: 'fox',
    label: 'Tame Fox',
    adoptCost: 65,
    description: 'Clever velvet-tailed woodland fox who trots eagerly behind you and scouts forest clearings.',
    favoriteFoodIds: ['berries', 'raw_fish', 'animal_treat'],
    breeds: [
      { name: 'Amber Woodland', colorHex: '#D96B27', accentHex: '#F8FAFC' },
      { name: 'Silver Frost', colorHex: '#94A3B8', accentHex: '#E2E8F0' },
      { name: 'Arctic Pearl', colorHex: '#F1F5F9', accentHex: '#CBD5E1' },
    ],
    personalities: ['Clever & Nimble', 'Playful Pouncer', 'Curious Scout'],
  },
  turtle: {
    species: 'turtle',
    label: 'Pond Tortoise',
    adoptCost: 38,
    description: 'Calm patterned tortoise who sunbathes by the porch and loves crisp leafy greens.',
    favoriteFoodIds: ['leaves', 'spring_turnip', 'berries'],
    breeds: [
      { name: 'Mossback Pond', colorHex: '#3F6212', accentHex: '#A3E635' },
      { name: 'Sunburst Shell', colorHex: '#92400E', accentHex: '#FBBF24' },
    ],
    personalities: ['Wise & Steady', 'Sunbeam Lounger', 'Gentle Listener'],
  },
};

export interface FarmAnimalCatalogEntry {
  species: FarmAnimalSpeciesId;
  label: string;
  buyPrice: number;
  sellPrice: number;
  productItemId: string | null;
  productLabel: string;
  productIntervalHours: number;
  matureAgeDays: number;
  variants: { name: string; colorHex: string; accentHex: string }[];
  shelterType: 'coop' | 'barn';
}

export const FARM_ANIMAL_CATALOG: Record<FarmAnimalSpeciesId, FarmAnimalCatalogEntry> = {
  chicken: {
    species: 'chicken',
    label: 'Chicken',
    buyPrice: 28,
    sellPrice: 20,
    productItemId: 'fresh_egg',
    productLabel: 'Fresh Eggs',
    productIntervalHours: 10,
    matureAgeDays: 2,
    shelterType: 'coop',
    variants: [
      { name: 'Plymouth Amber', colorHex: '#D99B52', accentHex: '#DC2626' },
      { name: 'Snow Leghorn', colorHex: '#F8FAFC', accentHex: '#EF4444' },
      { name: 'Speckled Hen', colorHex: '#78563E', accentHex: '#F59E0B' },
    ],
  },
  duck: {
    species: 'duck',
    label: 'Duck',
    buyPrice: 34,
    sellPrice: 24,
    productItemId: 'fresh_egg',
    productLabel: 'Fresh Duck Eggs',
    productIntervalHours: 12,
    matureAgeDays: 2,
    shelterType: 'coop',
    variants: [
      { name: 'Pekin Cream', colorHex: '#F8FAFC', accentHex: '#F59E0B' },
      { name: 'Mallard Emerald', colorHex: '#0F766E', accentHex: '#78350F' },
    ],
  },
  cow: {
    species: 'cow',
    label: 'Cow',
    buyPrice: 95,
    sellPrice: 72,
    productItemId: 'fresh_milk',
    productLabel: 'Fresh Milk',
    productIntervalHours: 14,
    matureAgeDays: 4,
    shelterType: 'barn',
    variants: [
      { name: 'Holstein Patch', colorHex: '#F8FAFC', accentHex: '#1E293B' },
      { name: 'Jersey Caramel', colorHex: '#B47B4E', accentHex: '#FDE68A' },
    ],
  },
  goat: {
    species: 'goat',
    label: 'Goat',
    buyPrice: 65,
    sellPrice: 48,
    productItemId: 'fresh_milk',
    productLabel: 'Rich Goat Milk',
    productIntervalHours: 13,
    matureAgeDays: 3,
    shelterType: 'barn',
    variants: [
      { name: 'Alpine Sable', colorHex: '#CBD5E1', accentHex: '#475569' },
      { name: 'Nubian Tan', colorHex: '#A1623B', accentHex: '#F5EFE6' },
    ],
  },
  sheep: {
    species: 'sheep',
    label: 'Sheep',
    buyPrice: 70,
    sellPrice: 52,
    productItemId: 'soft_wool',
    productLabel: 'Soft Wool',
    productIntervalHours: 18,
    matureAgeDays: 3,
    shelterType: 'barn',
    variants: [
      { name: 'Meadow Cloud', colorHex: '#F1F5F9', accentHex: '#334155' },
      { name: 'Highland Charcoal', colorHex: '#64748B', accentHex: '#1E293B' },
    ],
  },
  pig: {
    species: 'pig',
    label: 'Pig',
    buyPrice: 68,
    sellPrice: 50,
    productItemId: 'truffle_mushroom',
    productLabel: 'Valley Truffles',
    productIntervalHours: 16,
    matureAgeDays: 3,
    shelterType: 'barn',
    variants: [
      { name: 'Rosy Tamworth', colorHex: '#F9A8D4', accentHex: '#BE185D' },
      { name: 'Spotted Berkshire', colorHex: '#FBCFE8', accentHex: '#475569' },
    ],
  },
  horse: {
    species: 'horse',
    label: 'Horse',
    buyPrice: 145,
    sellPrice: 110,
    productItemId: null,
    productLabel: 'Companion Steed & Farm Prestige',
    productIntervalHours: 24,
    matureAgeDays: 5,
    shelterType: 'barn',
    variants: [
      { name: 'Chestnut Bay', colorHex: '#8C4A27', accentHex: '#271A14' },
      { name: 'Silver Dapple', colorHex: '#94A3B8', accentHex: '#F8FAFC' },
      { name: 'Palomino Gold', colorHex: '#D99B43', accentHex: '#FEF3C7' },
    ],
  },
  alpaca: {
    species: 'alpaca',
    label: 'Alpaca',
    buyPrice: 115,
    sellPrice: 86,
    productItemId: 'soft_wool',
    productLabel: 'Fine Fleece Wool',
    productIntervalHours: 14,
    matureAgeDays: 4,
    shelterType: 'barn',
    variants: [
      { name: 'Cloud Cream', colorHex: '#F5EFE6', accentHex: '#D6B89C' },
      { name: 'Cinnamon Suri', colorHex: '#B47449', accentHex: '#FEF3C7' },
      { name: 'Midnight Fleece', colorHex: '#334155', accentHex: '#94A3B8' },
    ],
  },
  goose: {
    species: 'goose',
    label: 'Goose',
    buyPrice: 44,
    sellPrice: 32,
    productItemId: 'fresh_egg',
    productLabel: 'Large Goose Eggs',
    productIntervalHours: 11,
    matureAgeDays: 2,
    shelterType: 'coop',
    variants: [
      { name: 'Embden Snow', colorHex: '#F8FAFC', accentHex: '#F97316' },
      { name: 'Toulouse Slate', colorHex: '#64748B', accentHex: '#F59E0B' },
    ],
  },
};

export interface AnimalShopEntry {
  itemId: string;
  buyPrice: number;
  sellPrice: number;
  kind: 'food' | 'toy' | 'product';
}

export const ANIMAL_SHOP_CATALOG: AnimalShopEntry[] = [
  { itemId: 'pet_kibble', buyPrice: 8, sellPrice: 4, kind: 'food' },
  { itemId: 'bird_seed', buyPrice: 6, sellPrice: 3, kind: 'food' },
  { itemId: 'animal_treat', buyPrice: 10, sellPrice: 5, kind: 'food' },
  { itemId: 'fresh_hay', buyPrice: 9, sellPrice: 4, kind: 'food' },
  { itemId: 'pet_ball', buyPrice: 16, sellPrice: 8, kind: 'toy' },
  { itemId: 'feather_wand', buyPrice: 18, sellPrice: 9, kind: 'toy' },
  { itemId: 'chew_bone', buyPrice: 15, sellPrice: 7, kind: 'toy' },
];

export const ANIMAL_PRODUCT_SELL_VALUES: Record<string, number> = {
  fresh_egg: 12,
  fresh_milk: 18,
  soft_wool: 24,
  truffle_mushroom: 32,
  hearty_omelet: 30,
  warm_cheese_bread: 36,
  raw_fish: 16,
  grilled_fish: 28,
  shark_fin: 65,
};
