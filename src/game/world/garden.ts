import * as THREE from 'three';
import { CROP_DEFINITIONS, isCropInSeason } from '../data/crops';
import { SEASON_CONFIGS } from '../systems/weatherSystem';
import {
  GardenCropId,
  GardenPlotState,
  PlacedBuilding,
  SeasonCalendarState,
  WeatherSimulationState,
} from '../types/game';
import { groundHeightAt } from './terrain';

export function createStarterGreenhouseBuilding(): PlacedBuilding {
  const gx = 10.8;
  const gz = 16.4;
  return {
    id: 'homestead_greenhouse',
    type: 'greenhouse',
    position: [gx, groundHeightAt(gx, gz), gz],
    rotationY: 0,
    durability: 280,
    maxDurability: 280,
    ownerId: 'local_pioneer_1',
    accessMode: 'shared',
    createdAt: 1,
  };
}

export function createGreenhousePlotsForBuilding(building: PlacedBuilding): GardenPlotState[] {
  const localOffsets: [number, number][] = [
    [-1.45, -1.35],
    [1.45, -1.35],
    [-1.45, 0.85],
    [1.45, 0.85],
  ];
  const cos = Math.cos(building.rotationY || 0);
  const sin = Math.sin(building.rotationY || 0);

  return localOffsets.map(([lx, lz], idx) => {
    const wx = Number((building.position[0] + lx * cos + lz * sin).toFixed(2));
    const wz = Number((building.position[2] - lx * sin + lz * cos).toFixed(2));
    const wy = Math.max(groundHeightAt(wx, wz), building.position[1] + 0.04);
    const isStarterHerb = building.id === 'homestead_greenhouse' && idx === 0;
    return {
      id: `gh_${building.id}_plot_${idx + 1}`,
      position: [wx, wy, wz],
      cropId: isStarterHerb ? 'emerald_herb' : null,
      growthProgress: isStarterHerb ? 40 : 0,
      soilMoisture: isStarterHerb ? 82 : 68,
      wateredToday: isStarterHerb,
      protectedByGreenhouse: true,
      stormDamaged: false,
      plantedDay: isStarterHerb ? 1 : null,
      greenhouseId: building.id,
    };
  });
}

export function createStarterGardenPlots(): GardenPlotState[] {
  const coords: [number, number][] = [
    [9.6, 7.6],
    [11.6, 7.6],
    [9.6, 9.8],
    [11.6, 9.8],
  ];
  const outdoor = coords.map(([x, z], idx) => ({
    id: `homestead_plot_${idx + 1}`,
    position: [x, groundHeightAt(x, z), z] as [number, number, number],
    cropId: idx === 0 ? ('spring_turnip' as const) : null,
    growthProgress: idx === 0 ? 45 : 0,
    soilMoisture: idx === 0 ? 78 : 55,
    wateredToday: idx === 0,
    protectedByGreenhouse: false,
    stormDamaged: false,
    plantedDay: idx === 0 ? 1 : null,
  }));
  const starterGh = createStarterGreenhouseBuilding();
  return [...outdoor, ...createGreenhousePlotsForBuilding(starterGh)];
}

export function isPlotProtectedByGreenhouse(
  plot: GardenPlotState,
  buildings: PlacedBuilding[],
): boolean {
  for (const b of buildings) {
    if (b.type !== 'greenhouse') continue;
    if (plot.greenhouseId && plot.greenhouseId === b.id) return true;
    const dx = plot.position[0] - b.position[0];
    const dz = plot.position[2] - b.position[2];
    if (dx * dx + dz * dz <= 5.6 * 5.6) {
      return true;
    }
  }
  return false;
}

export function stepGardenPlotsSimulation(
  plots: GardenPlotState[],
  weather: WeatherSimulationState,
  seasonState: SeasonCalendarState,
  buildings: PlacedBuilding[],
  deltaHours: number,
): void {
  if (deltaHours <= 0 || plots.length === 0) return;

  const seasonCfg = SEASON_CONFIGS[seasonState.season];
  const isRaining = weather.rainIntensity > 0.18;
  const isStorm = weather.current === 'thunderstorm' || weather.current === 'heavy_rain';
  const isFreezing =
    weather.current === 'frost' || weather.current === 'snow' || weather.ambientTempC <= 1;

  for (const plot of plots) {
    plot.protectedByGreenhouse = isPlotProtectedByGreenhouse(plot, buildings);

    // Rain automatically waters outdoor plots
    if (isRaining && !plot.protectedByGreenhouse) {
      plot.soilMoisture = Math.min(100, plot.soilMoisture + deltaHours * (16 + weather.rainIntensity * 26));
      if (weather.rainIntensity > 0.35) {
        plot.wateredToday = true;
      }
    } else {
      const cropDrain = plot.cropId ? CROP_DEFINITIONS[plot.cropId].moistureDrainPerHour : 1.5;
      const evap =
        cropDrain *
        seasonCfg.soilEvapMult *
        (plot.protectedByGreenhouse ? 0.65 : 1 + weather.windStrength * 0.25);
      plot.soilMoisture = Math.max(0, plot.soilMoisture - evap * deltaHours);
    }

    if (!plot.cropId || plot.stormDamaged || plot.growthProgress >= 100) continue;

    const cropDef = CROP_DEFINITIONS[plot.cropId];
    const inSeason = isCropInSeason(plot.cropId, seasonState.season, plot.protectedByGreenhouse);

    // Storm risk for exposed sensitive crops
    if (
      isStorm &&
      cropDef.stormSensitive &&
      !plot.protectedByGreenhouse &&
      plot.growthProgress > 15 &&
      plot.growthProgress < 98
    ) {
      const risk = (weather.current === 'thunderstorm' ? 0.045 : 0.015) * deltaHours;
      if (Math.random() < risk) {
        plot.stormDamaged = true;
        continue;
      }
    }

    // Growth calculation: requires moisture and non-freezing (unless frostroot or greenhouse)
    if (plot.soilMoisture < 8) continue;
    if (isFreezing && !plot.protectedByGreenhouse && plot.cropId !== 'frostroot') continue;

    const moistureFactor = plot.soilMoisture >= 40 ? 1.15 : 0.72;
    const seasonFactor = inSeason ? seasonCfg.cropGrowthMult : 0.35;
    const greenhouseBonus = plot.protectedByGreenhouse ? 1.25 : 1.0;
    const hourlyRate = (100 / cropDef.growthHours) * moistureFactor * seasonFactor * greenhouseBonus;

    plot.growthProgress = Math.min(100, plot.growthProgress + hourlyRate * deltaHours);
  }
}

interface PlotMeshNode {
  group: THREE.Group;
  soilMesh: THREE.Mesh;
  soilMat: THREE.MeshStandardMaterial;
  frostCap: THREE.Mesh;
  cropGroup: THREE.Group;
  stemMeshes: THREE.Mesh[];
  fruitMeshes: THREE.Mesh[];
  fruitMat: THREE.MeshStandardMaterial;
  leafMat: THREE.MeshStandardMaterial;
  lastCropKey: string;
}

export class GardenVisualManager {
  private readonly scene: THREE.Scene;
  private readonly nodes = new Map<string, PlotMeshNode>();
  private readonly frameMat: THREE.MeshStandardMaterial;
  private readonly frostMat: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.frameMat = new THREE.MeshStandardMaterial({ color: 0x714b2d, roughness: 0.9 });
    this.frostMat = new THREE.MeshStandardMaterial({
      color: 0xe2eef8,
      roughness: 0.85,
      transparent: true,
      opacity: 0.72,
    });
  }

  private createPlotVisual(plot: GardenPlotState): PlotMeshNode {
    const group = new THREE.Group();
    group.position.set(plot.position[0], plot.position[1], plot.position[2]);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 1.56), this.frameMat);
    frame.position.y = 0.12;
    frame.castShadow = true;
    frame.receiveShadow = true;

    const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c402c, roughness: 0.96 });
    const soilMesh = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.26, 1.34), soilMat);
    soilMesh.position.y = 0.13;
    soilMesh.receiveShadow = true;

    const frostCap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 1.36), this.frostMat);
    frostCap.position.y = 0.27;
    frostCap.visible = false;

    const cropGroup = new THREE.Group();
    cropGroup.position.y = 0.26;

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.78 });
    const fruitMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

    const stemMeshes: THREE.Mesh[] = [];
    const fruitMeshes: THREE.Mesh[] = [];
    const offsets: [number, number][] = [
      [-0.36, -0.36],
      [0.36, -0.36],
      [-0.36, 0.36],
      [0.36, 0.36],
    ];
    for (const [ox, oz] of offsets) {
      const stem = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 6), leafMat);
      stem.position.set(ox, 0.22, oz);
      stem.castShadow = true;
      cropGroup.add(stem);
      stemMeshes.push(stem);

      const fruit = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), fruitMat);
      fruit.position.set(ox, 0.28, oz);
      fruit.castShadow = true;
      fruit.visible = false;
      cropGroup.add(fruit);
      fruitMeshes.push(fruit);
    }

    group.add(frame, soilMesh, frostCap, cropGroup);
    this.scene.add(group);

    return {
      group,
      soilMesh,
      soilMat,
      frostCap,
      cropGroup,
      stemMeshes,
      fruitMeshes,
      fruitMat,
      leafMat,
      lastCropKey: '',
    };
  }

  public sync(
    plots: GardenPlotState[],
    weather: WeatherSimulationState,
    season: SeasonCalendarState['season'],
  ): void {
    const activeIds = new Set<string>();
    const drySoilHex = 0x735238;
    const wetSoilHex = 0x2e1d12;
    const showFrost =
      (weather.current === 'frost' || weather.current === 'snow' || season === 'winter') &&
      weather.ambientTempC <= 2;

    for (const plot of plots) {
      activeIds.add(plot.id);
      let node = this.nodes.get(plot.id);
      if (!node) {
        node = this.createPlotVisual(plot);
        this.nodes.set(plot.id, node);
      }
      node.group.position.set(plot.position[0], plot.position[1], plot.position[2]);

      // Moisture soil shading (no allocations)
      const moistureT = Math.max(0, Math.min(1, plot.soilMoisture / 100));
      const dr = 0x73 / 255;
      const dg = 0x52 / 255;
      const db = 0x38 / 255;
      const wr = 0x2e / 255;
      const wg = 0x1d / 255;
      const wb = 0x12 / 255;
      node.soilMat.color.setRGB(
        dr + (wr - dr) * moistureT,
        dg + (wg - dg) * moistureT,
        db + (wb - db) * moistureT,
      );
      node.soilMat.roughness = 0.96 - moistureT * 0.28;

      node.frostCap.visible = showFrost && !plot.protectedByGreenhouse;

      if (!plot.cropId) {
        node.cropGroup.visible = false;
        continue;
      }

      node.cropGroup.visible = true;
      const def = CROP_DEFINITIONS[plot.cropId];
      const stage = plot.growthProgress >= 99 ? 3 : plot.growthProgress >= 50 ? 2 : 1;
      const cropKey = `${plot.cropId}_${stage}_${plot.stormDamaged ? 1 : 0}`;
      if (node.lastCropKey !== cropKey) {
        node.lastCropKey = cropKey;
        if (plot.stormDamaged) {
          node.leafMat.color.setHex(0x856846);
          node.fruitMat.color.setHex(0x6b4c35);
        } else {
          node.leafMat.color.setHex(def.colorHex);
          node.fruitMat.color.setHex(def.accentHex);
        }

        const stemScale = plot.stormDamaged ? 0.48 : stage === 1 ? 0.45 : stage === 2 ? 0.85 : 1.05;
        for (let i = 0; i < node.stemMeshes.length; i++) {
          const s = node.stemMeshes[i];
          s.scale.set(stemScale, stemScale, stemScale);
          s.rotation.z = plot.stormDamaged ? 0.55 : 0;
          const f = node.fruitMeshes[i];
          f.visible = !plot.stormDamaged && stage >= 2;
          const fScale = stage === 3 ? 1.15 : 0.65;
          f.scale.set(fScale, fScale, fScale);
        }
      }
    }

    for (const [id, node] of this.nodes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(node.group);
        this.nodes.delete(id);
      }
    }
  }

  public dispose(): void {
    for (const node of this.nodes.values()) {
      this.scene.remove(node.group);
      node.soilMat.dispose();
      node.leafMat.dispose();
      node.fruitMat.dispose();
    }
    this.nodes.clear();
    this.frameMat.dispose();
    this.frostMat.dispose();
  }
}

export function harvestCropYield(cropId: GardenCropId): number {
  const def = CROP_DEFINITIONS[cropId];
  return (
    def.harvestYieldMin +
    Math.floor(Math.random() * (def.harvestYieldMax - def.harvestYieldMin + 1))
  );
}
