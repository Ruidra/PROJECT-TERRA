import { RegionDefinition, RegionId } from '../types/game';

export const WORLD_BOUNDARY = 148;

export const REGIONS: Record<RegionId, RegionDefinition> = {
  green_forest: {
    id: 'green_forest',
    name: 'Green Forest',
    subtitle: 'Emerald Canopy & Valley Trails',
    description:
      'Sun-dappled ancient conifers, wild berry thickets, and mossy footpaths teeming with gentle Terra wildlife.',
    center: [-22, 8],
    radius: 44,
    color: '#34D399',
    xpReward: 40,
  },
  crystal_lake: {
    id: 'crystal_lake',
    name: 'Crystal Lake',
    subtitle: 'Basin Falls & Mineral Island',
    description:
      'Glacial spring waters fed by highland cascades, framing an islet rich with resonant azure crystals.',
    center: [42, 24],
    radius: 38,
    color: '#38BDF8',
    xpReward: 60,
  },
  misty_mountains: {
    id: 'misty_mountains',
    name: 'Misty Mountains',
    subtitle: 'Highland Ridges & Echo Cave',
    description:
      'Steep basalt switchbacks leading to veiled lookout peaks, iron veins, and a sheltered mineral cavern.',
    center: [-18, -68],
    radius: 46,
    color: '#94A3B8',
    xpReward: 80,
  },
  research_station: {
    id: 'research_station',
    name: 'Abandoned Research Station',
    subtitle: 'Outpost Meridian-04',
    description:
      'Weathered expedition prefabs left behind by Terra Survey Team IV, housing dormant terminals and field logs.',
    center: [56, -54],
    radius: 34,
    color: '#F59E0B',
    xpReward: 90,
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    name: 'Ancient Ruins',
    subtitle: 'Sunken Obelisk Courtyard',
    description:
      'Carved monoliths pulsing with dormant alien geometry and rare energy shards guarded by elusive Astral Lumina.',
    center: [-58, 56],
    radius: 36,
    color: '#C084FC',
    xpReward: 100,
  },
};

export const REGION_LIST: RegionDefinition[] = Object.values(REGIONS);

export interface LorePoint {
  id: string;
  title: string;
  region: RegionId;
  position: [number, number]; // x, z
  content: string;
  xpReward: number;
}

export const LORE_POINTS: LorePoint[] = [
  {
    id: 'lore_research_log_1',
    title: 'Surveyor Terminal — Log #042',
    region: 'research_station',
    position: [56, -52],
    content:
      'Day 114: The mineral crystals around Crystal Lake oscillate in harmony with the southwest obelisks. Avoid disturbing the Terradons on the northern ridge—our energy shields are packed in Crate B.',
    xpReward: 45,
  },
  {
    id: 'lore_ruins_tablet',
    title: 'Carved Monolith Inscription',
    region: 'ancient_ruins',
    position: [-58, 56],
    content:
      'Geometric star-glyphs depict five harmonic spires encircling the Green Valley. When struck by resonant crystal light, the shards hum at 432 Hz.',
    xpReward: 55,
  },
  {
    id: 'lore_cave_marker',
    title: 'Highland Miner Cairn',
    region: 'misty_mountains',
    position: [-20, -76],
    content:
      'Rich iron and crystal seams run deep inside Echo Cave. Bring a Mining Tool and a Field Lantern before climbing after dusk.',
    xpReward: 45,
  },
];
