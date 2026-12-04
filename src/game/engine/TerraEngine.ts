import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FootstepSurface, soundEngine } from '../audio/soundEngine';
import { FARM_ANIMAL_CATALOG } from '../data/animals';
import { CROP_DEFINITIONS } from '../data/crops';
import { BUILDINGS, ITEMS } from '../data/items';
import { LORE_POINTS, REGION_LIST, WORLD_BOUNDARY } from '../data/locations';
import { CREATURE_SPECIES } from '../data/quests';
import { applyPreviewTint, createBuildingModel } from '../models/buildingModels';
import {
  animatePlayerRig,
  applyCharacterCustomization,
  createPlayerRig,
  PlayerVisualRig,
  syncPlayerVisualEquipment,
} from '../models/playerModel';
import { createRapierPhysics, RapierPhysicsContext } from '../physics/rapierWorld';
import { AnimalManager, stepAnimalsSimulation } from '../systems/animalSystem';
import { AquaticCreature, AquaticManager } from '../systems/aquaticSystem';
import { CreatureManager } from '../systems/creatureSystem';
import { createEnvironmentRig, EnvironmentRig } from '../systems/environmentSystem';
import {
  getEquipmentBonuses,
  getWeaponDamage,
} from '../systems/inventorySystem';
import { NpcManager } from '../systems/npcSystem';
import { PartnerManager } from '../systems/partnerSystem';
import { ChildManager } from '../systems/childSystem';
import {
  getPlayerEffectiveMaxStamina,
  stepSurvivalStats,
} from '../systems/survivalSystem';
import {
  applyDayRolloverWeather,
  getRegionalEffectiveWeather,
  SEASON_CONFIGS,
  stepWeatherSimulation,
} from '../systems/weatherSystem';
import {
  AnimalAnimState,
  BuildingType,
  CreatureSpeciesId,
  DomesticPet,
  FarmAnimal,
  FarmFacilityState,
  GameSettings,
  GardenPlotState,
  PartnerActionKind,
  PartnerBehaviorMode,
  PlacedBuilding,
  PlayerPose,
  RegionId,
  SeasonCalendarState,
  SeasonId,
  SleepPeriodOption,
  SurvivalStats,
  TerraSaveData,
  WeatherSimulationState,
  WeatherType,
  WorldInteractionTarget,
} from '../types/game';
import {
  buildFarmyard,
  FARM_BOUNDS,
  FarmyardRig,
  resolveFarmyardCollisions,
  updateFarmyard,
} from '../world/farmyard';
import {
  GardenVisualManager,
  stepGardenPlotsSimulation,
} from '../world/garden';
import {
  buildHomestead,
  HOME_BOUNDS,
  HomesteadRig,
  isPointInsideHomestead,
  resolveHomeCollisions,
  updateHomestead,
} from '../world/homestead';
import {
  applySeasonAndWeatherToWorld,
  buildTerraWorld,
  distanceToRiverCenter,
  groundHeightAt,
  groundSlopeAt,
  HarvestNode,
  isWaterAt,
  walkableSurfaceHeightAt,
  WATER_LEVEL,
  WorldBuildResult,
} from '../world/terrain';

// Pre-allocated scratch vectors to eliminate per-frame GC
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _pPos = new THREE.Vector3();

interface ActiveProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  life: number;
  kind: 'arrow' | 'crystal' | 'plasma';
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface HitRingEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface NodeHitShake {
  node: HarvestNode;
  timer: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: EngineHudSnapshot) => void;
  onDiscoverRegion: (regionId: RegionId) => void;
  onDiscoverCreature: (species: CreatureSpeciesId) => void;
  onHarvestDrops: (drops: { itemId: string; quantity: number }[], hasCrystal: boolean) => void;
  onUseWeaponDurability: (amount: number) => void;
  onPlayerHurt: (damage: number, source: string) => void;
  onDrinkWater: () => void;
  onInteractBuilding: (building: PlacedBuilding) => void;
  onInteractLore: (loreId: string) => void;
  onInteractNpc: (npcId: string, activityLabel: string) => void;
  onInteractPartner: (activityLabel: string, mode: PartnerBehaviorMode) => void;
  onInteractChild: (childId: string) => void;
  onChildMischief: (childId: string, reason: string) => void;
  onClearChildTimeOut: (childId: string) => void;
  onInteractAnimal: (kind: 'pet' | 'farm_animal', id: string) => void;
  onInteractGardenPlot: (plotId: string) => void;
  onQuickPlantGardenPlot?: (plotId: string, hotbarItemUid: string) => boolean;
  onOpenFarmModal: (initialTab?: 'pets' | 'shop' | 'farm' | 'storage') => void;
  onSyncAnimalsRuntime: (
    pets: DomesticPet[],
    farmAnimals: FarmAnimal[],
    farm: FarmFacilityState,
  ) => void;
  onOpenSleepModal: () => void;
  onSleepFade: (opacity: number, label: string) => void;
  onCompleteSleep: (wakeTime: number, dayDelta: number, restGain: number) => void;
  onSyncHomeInside: (inside: boolean, doorOpen: boolean) => void;
  onSyncPartnerRuntime: (
    pos: [number, number, number],
    yaw: number,
    insideHouse: boolean,
    mode: PartnerBehaviorMode,
    currentActivity: string,
  ) => void;
  onPoseChange: (pose: PlayerPose) => void;
  onTogglePause: () => void;
  onHotkeyModal: (
    modal:
      | 'inventory'
      | 'craft'
      | 'build'
      | 'map'
      | 'journal'
      | 'equipment'
      | 'character'
      | 'relationships'
      | 'family'
      | 'animals'
      | 'weather',
  ) => void;
  onHotbarSlot: (index: number) => void;
  onUseActiveHotbarItem?: () => void;
  onPlaceRequested: (
    type: BuildingType,
    pos: [number, number, number],
    rotY: number,
  ) => void;
  onRemoveBuildingRequested: (buildingId: string) => void;
  onSurvivalTick: (
    nextSurvival: SurvivalStats,
    nextTime: number,
    weatherState: WeatherSimulationState,
    seasonState: SeasonCalendarState,
    effectiveWeather: WeatherType,
    gardenPlots: GardenPlotState[],
    dayRollover: boolean,
  ) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'discovery') => void;
}

export interface EngineHudSnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  camYaw: number;
  regionName: string;
  regionId: RegionId | null;
  periodLabel: string;
  worldTime: number;
  weather: WeatherType;
  effectiveWeather: WeatherType;
  season: SeasonId;
  dayOfSeason: number;
  daysPerSeason: number;
  year: number;
  rainIntensity: number;
  windKmh: number;
  wetness: number;
  lightningFlash: number;
  ambientTempC: number;
  interactTarget: WorldInteractionTarget | null;
  buildPreviewValid: boolean;
  buildPreviewReason: string;
  pointerLocked: boolean;
  playerPose: PlayerPose;
  playerInsideHouse: boolean;
  partnerActivity: string;
  partnerMode: PartnerBehaviorMode;
  partnerInsideHouse: boolean;
  onFire: boolean;
  burnSeconds: number;
  inWater: boolean;
  inGreenhouse: boolean;
}

export class TerraEngine {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private world!: WorldBuildResult;
  private env!: EnvironmentRig;
  private physics: RapierPhysicsContext | null = null;
  private playerRig!: PlayerVisualRig;
  private creatureMgr!: CreatureManager;
  private aquaticMgr!: AquaticManager;
  private npcMgr!: NpcManager;
  private homestead!: HomesteadRig;
  private farmyard!: FarmyardRig;
  private gardenMgr!: GardenVisualManager;
  private partnerMgr!: PartnerManager;
  private childMgr!: ChildManager;
  private animalMgr!: AnimalManager;
  private forageSpots: THREE.Vector3[] = [];
  private raycaster = new THREE.Raycaster();

  private isSoftwareGl = false;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private bloomActive = false;
  private frameId = 0;
  private disposed = false;
  private paused = false;
  private titleMode = true;

  // Player state
  private playerPos = new THREE.Vector3(-8, 2, 16);
  private playerVelY = 0;
  private playerYaw = 0;
  private playerPose: PlayerPose = 'standing';
  private playerInsideHouse = false;
  private doorOpen = false;
  private doorAutoCloseTimer = 0;
  private isGrounded = true;
  private wasGrounded = true;
  private maxAirFallVel = 0;
  private wasInWater = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private currentSpeed = 0;
  private footstepTimer = 0;
  private attackCooldown = 0;
  private hurtCooldown = 0;
  private burnTimer = 0;
  private burnTickTimer = 0;
  private burnSparkTimer = 0;
  private roarCooldown = 0;
  private inGreenhouse = false;
  private isSwimming = false;
  private camShake = 0;

  // Scripted 3D Life Sequences (Door transition, Sleep in Bed, Partner Hug/Dance)
  private activeSeq: {
    kind:
      | 'enter_house'
      | 'exit_house'
      | 'sleep_walk'
      | 'sleep_lie'
      | 'sleep_fade'
      | 'sleep_wake'
      | 'partner_hug'
      | 'partner_dance';
    timer: number;
    sleepOption?: SleepPeriodOption;
    targetWakeTime?: number;
    dayDelta?: number;
    restGain?: number;
    sleepApplied?: boolean;
  } | null = null;

  // Camera spherical orbit & smooth look-at target
  private camYaw = Math.PI * 0.15;
  private camPitch = 0.34;
  private camDist = 7.8;
  private effectiveCamDist = 7.8;
  private camLookCurrent = new THREE.Vector3(-8, 3.55, 16);
  private isDraggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private joyVec = { x: 0, y: 0 };
  private mobileSprint = false;
  private touchCamId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;

  // Building placement mode
  private activeBuildType: BuildingType | null = null;
  private buildRotY = 0;
  private buildPreviewGroup: THREE.Group | null = null;
  private buildValid = false;
  private buildReason = '';
  private buildPreviewPos = new THREE.Vector3();
  private buildingMeshes = new Map<string, THREE.Group>();

  // Projectiles, Target Highlight & FX pools
  private projectiles: ActiveProjectile[] = [];
  private particles: BurstParticle[] = [];
  private burstGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  private burstMats = new Map<number, THREE.MeshBasicMaterial>();
  private hitRingGeo = new THREE.RingGeometry(0.22, 0.34, 24);
  private hitRings: HitRingEffect[] = [];
  private nodeHitAnims: NodeHitShake[] = [];
  private targetRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  private targetRingMesh!: THREE.Mesh;

  // Synced save mirror
  private saveRef: TerraSaveData;
  private hudEmitTimer = 0;
  private survivalSyncTimer = 0;
  private animalSimTimer = 0;
  private gardenSimTimer = 0;
  private pendingDayRollover = false;
  private lastRegionId: RegionId = 'green_forest';
  private currentEffectiveWeather: WeatherType = 'clear';
  private lightningFlash = 0;
  private prevPlayerYaw = 0;
  private lastTime = performance.now();
  private elapsed = 0;

  constructor(
    private container: HTMLElement,
    initialSave: TerraSaveData,
    private callbacks: EngineCallbacks,
  ) {
    this.saveRef = initialSave;
    this.playerPos.set(
      initialSave.position[0],
      Math.max(initialSave.position[1], groundHeightAt(initialSave.position[0], initialSave.position[2]) + 0.1),
      initialSave.position[2],
    );
    this.playerYaw = initialSave.yaw;
    this.camYaw = initialSave.yaw;

    this.initScene();
  }

  private initScene(): void {
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.85;
    this.applyGraphicsPreset(this.saveRef.settings);
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.4;
    pmrem.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.15, 360);
    this.camLookCurrent.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z);

    this.hitRingGeo.rotateX(-Math.PI / 2);
    const targetRingGeo = new THREE.RingGeometry(0.48, 0.64, 28);
    targetRingGeo.rotateX(-Math.PI / 2);
    this.targetRingMesh = new THREE.Mesh(targetRingGeo, this.targetRingMat);
    this.targetRingMesh.visible = false;
    this.scene.add(this.targetRingMesh);

    if (!this.isSoftwareGl) {
      const composer = new EffectComposer(this.renderer);
      const renderPass = new RenderPass(this.scene, this.camera);
      const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.35, 1.12);
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      this.composer = composer;
      this.bloomPass = bloomPass;
    }

    const grassCount =
      this.saveRef.settings.graphicsPreset === 'low'
        ? 350
        : this.saveRef.settings.graphicsPreset === 'medium'
          ? 750
          : this.saveRef.settings.graphicsPreset === 'ultra'
            ? 2100
            : 1350;

    this.world = buildTerraWorld(this.scene, grassCount);
    this.homestead = buildHomestead(this.scene);
    this.farmyard = buildFarmyard(this.scene);
    this.gardenMgr = new GardenVisualManager(this.scene);
    this.gardenMgr.sync(
      this.saveRef.gardenPlots,
      this.saveRef.weatherState,
      this.saveRef.seasonState.season,
    );
    this.currentEffectiveWeather = this.saveRef.weatherState.current;
    this.prevPlayerYaw = this.playerYaw;
    this.env = createEnvironmentRig(this.scene, this.isSoftwareGl);
    this.creatureMgr = new CreatureManager(this.scene);
    this.aquaticMgr = new AquaticManager(this.scene);
    this.forageSpots = this.world.nodes
      .filter((n) => n.kind === 'bush' || n.kind === 'crystal')
      .map((n) => n.position);
    this.npcMgr = new NpcManager(
      this.scene,
      this.world.staticObstacleBoxes,
      this.world.benches,
    );
    this.partnerMgr = new PartnerManager(this.scene, this.saveRef.family.partner);
    this.childMgr = new ChildManager(this.scene, this.saveRef.family.children);
    this.animalMgr = new AnimalManager(
      this.scene,
      this.saveRef.pets,
      this.saveRef.farmAnimals,
    );

    this.playerInsideHouse =
      this.saveRef.home.playerInside ||
      isPointInsideHomestead(this.playerPos.x, this.playerPos.z);
    if (this.playerInsideHouse && !isPointInsideHomestead(this.playerPos.x, this.playerPos.z)) {
      this.playerPos.copy(HOME_BOUNDS.insideEntryPos);
    }

    this.playerRig = createPlayerRig();
    this.playerRig.root.position.copy(this.playerPos);
    applyCharacterCustomization(this.playerRig, this.saveRef.characterProfile);
    syncPlayerVisualEquipment(this.playerRig, this.saveRef.equipment);
    this.scene.add(this.playerRig.root);

    // Sync initial placed buildings & preset after env/bloom are ready
    this.syncBuildings(this.saveRef.buildings);
    this.applyGraphicsPreset(this.saveRef.settings);

    // Initialize Rapier physics asynchronously
    createRapierPhysics(
      [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      this.world.staticObstacleBoxes,
    )
      .then((ctx) => {
        if (this.disposed) {
          ctx.dispose();
          return;
        }
        this.physics = ctx;
        for (const b of this.saveRef.buildings) {
          if (b.type === 'greenhouse') {
            ctx.addGreenhouseCollider(
              b.id,
              b.position[0],
              b.position[1],
              b.position[2],
              b.rotationY,
            );
          } else {
            const def = BUILDINGS[b.type];
            ctx.addBuildingCollider(
              b.id,
              b.position[0],
              b.position[1],
              b.position[2],
              def.radius,
              def.height,
            );
          }
        }
      })
      .catch(() => {
        // Fallback heightmap clamping remains active if WASM init fails
      });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  public applyGraphicsPreset(settings: GameSettings): void {
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.bloomActive = false;
      return;
    }
    const maxDpr =
      settings.graphicsPreset === 'low'
        ? 1
        : settings.graphicsPreset === 'medium'
          ? 1.5
          : settings.graphicsPreset === 'ultra'
            ? 2.25
            : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = settings.graphicsPreset !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.bloomActive =
      (settings.bloomEnabled ?? true) &&
      (settings.graphicsPreset === 'high' || settings.graphicsPreset === 'ultra');
    if (this.bloomPass) {
      this.bloomPass.strength = settings.graphicsPreset === 'ultra' ? 0.24 : 0.17;
      this.bloomPass.radius = 0.35;
      this.bloomPass.threshold = 1.12;
    }
    if (this.env) {
      const sSize =
        settings.graphicsPreset === 'ultra'
          ? 4096
          : settings.graphicsPreset === 'high'
            ? 2048
            : 1024;
      if (this.env.sunLight.shadow.mapSize.width !== sSize) {
        this.env.sunLight.shadow.mapSize.set(sSize, sSize);
        this.env.sunLight.shadow.map?.dispose();
        this.env.sunLight.shadow.map = null;
      }
    }
  }

  public setTitleMode(title: boolean): void {
    this.titleMode = title;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys = {};
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setTalkingNpc(npcId: string | null): void {
    this.npcMgr?.setTalkingNpc(npcId);
  }

  public setTalkingPartner(talking: boolean): void {
    this.partnerMgr?.setTalking(talking);
  }

  public setTalkingChild(childId: string | null): void {
    this.childMgr?.setTalkingChild(childId);
  }

  public triggerAnimalReaction(id: string, anim: AnimalAnimState, durationSec = 2.0): void {
    this.animalMgr?.triggerAnim(id, anim, durationSec);
  }

  public setPlayerPose(pose: PlayerPose): void {
    if (this.playerPose === pose) return;
    this.playerPose = pose;
    this.callbacks.onPoseChange(pose);
  }

  public startSleepSequence(option: SleepPeriodOption): void {
    if (this.activeSeq) return;
    const cur = this.saveRef.worldTime;
    let targetWake = 7.0;
    let dayDelta = 0;

    if (option === 'morning') {
      targetWake = 7.0;
      dayDelta = cur >= 7.0 ? 1 : 0;
    } else if (option === 'afternoon') {
      targetWake = (cur + 2.5) % 24;
      dayDelta = cur + 2.5 >= 24 ? 1 : 0;
    } else if (option === 'night') {
      targetWake = 21.0;
      dayDelta = cur >= 21.0 ? 1 : 0;
    } else {
      targetWake = (cur + 8.0) % 24;
      dayDelta = cur + 8.0 >= 24 ? 1 : 0;
    }

    const q = this.saveRef.home.bedQuality || 2;
    const restGain = q >= 3 ? 100 : q === 2 ? 94 : 74;

    this.setPaused(false);
    this.setPlayerPose('standing');
    this.activeSeq = {
      kind: 'sleep_walk',
      timer: 0,
      sleepOption: option,
      targetWakeTime: targetWake,
      dayDelta,
      restGain,
      sleepApplied: false,
    };

    // Have partner head to bedroom / sleep beside player if at home or sleeping together
    if (
      this.partnerMgr.insideHouse ||
      option === 'morning' ||
      option === 'full_8h' ||
      targetWake < 8
    ) {
      this.partnerMgr.setPersistentMode('sleeping', 'Sleeping in Bedroom');
    }
  }

  public triggerPartnerAction(action: PartnerActionKind): void {
    const p = this.partnerMgr;
    if (!p) return;

    if (action === 'hug') {
      this.setPaused(false);
      p.triggerTimedMode('hugging', 2.4, 'Sharing a Warm Hug');
      this.activeSeq = { kind: 'partner_hug', timer: 0 };
      soundEngine.playHeartMoment();
    } else if (action === 'hold_hands') {
      const next = p.mode === 'hold_hands' ? 'routine' : 'hold_hands';
      p.setPersistentMode(
        next,
        next === 'hold_hands' ? 'Holding Hands Together' : 'Daily Routine',
      );
      soundEngine.playHeartMoment();
    } else if (action === 'toggle_follow') {
      const next = p.mode === 'follow' ? 'routine' : 'follow';
      p.setPersistentMode(
        next,
        next === 'follow' ? 'Exploring Together' : 'Daily Routine',
      );
      soundEngine.playUiClick();
    } else if (action === 'go_home') {
      p.setPersistentMode('routine', 'Returning to Homestead');
      soundEngine.playUiClick();
    } else if (action === 'sit_together') {
      this.setPaused(false);
      if (!this.playerInsideHouse) {
        this.playerInsideHouse = true;
        this.callbacks.onSyncHomeInside(true, this.doorOpen);
      }
      this.playerPos.copy(HOME_BOUNDS.sofaPlayerSeat);
      this.playerYaw = Math.PI;
      this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
      this.setPlayerPose('sitting');
      p.position.copy(HOME_BOUNDS.sofaPartnerSeat);
      p.yaw = Math.PI;
      p.insideHouse = true;
      p.setPersistentMode('sitting', 'Sitting Together on Sofa');
      soundEngine.playHeartMoment();
    } else if (action === 'eat_together') {
      this.setPaused(false);
      if (!this.playerInsideHouse) {
        this.playerInsideHouse = true;
        this.callbacks.onSyncHomeInside(true, this.doorOpen);
      }
      this.playerPos.copy(HOME_BOUNDS.diningPlayerSeat);
      this.playerYaw = Math.PI;
      this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
      this.setPlayerPose('sitting');
      p.position.copy(HOME_BOUNDS.diningPartnerSeat);
      p.yaw = 0;
      p.insideHouse = true;
      p.setPersistentMode('eating', 'Sharing a Meal Together');
      soundEngine.playCraftSuccess();
    } else if (action === 'dance') {
      this.setPaused(false);
      p.triggerTimedMode('dancing', 3.4, 'Dancing Together');
      this.activeSeq = { kind: 'partner_dance', timer: 0 };
      soundEngine.playHeartMoment();
    } else if (action === 'watch_sunset') {
      this.setPaused(false);
      if (this.playerInsideHouse) {
        this.playerInsideHouse = false;
        this.callbacks.onSyncHomeInside(false, this.doorOpen);
      }
      this.playerPos.copy(HOME_BOUNDS.porchSunsetPos);
      this.playerYaw = Math.PI * 0.15;
      this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
      this.setPlayerPose('standing');
      p.position.copy(HOME_BOUNDS.porchPartnerSunsetPos);
      p.yaw = Math.PI * 0.15;
      p.insideHouse = false;
      p.triggerTimedMode('sunset', 5.0, 'Watching the Sky Together');
      soundEngine.playHeartMoment();
    } else if (action === 'sleep_together') {
      if (!this.playerInsideHouse) {
        this.playerInsideHouse = true;
        this.playerPos.copy(HOME_BOUNDS.insideEntryPos);
        this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
        this.callbacks.onSyncHomeInside(true, this.doorOpen);
      }
      p.setPersistentMode('sleeping', 'Sleeping in Bedroom');
      this.startSleepSequence(this.saveRef.worldTime >= 18 || this.saveRef.worldTime < 5 ? 'morning' : 'full_8h');
    }
  }

  public updateSaveState(nextSave: TerraSaveData): void {
    const eqChanged =
      JSON.stringify(nextSave.equipment) !== JSON.stringify(this.saveRef.equipment);
    const profileChanged =
      JSON.stringify(nextSave.characterProfile) !== JSON.stringify(this.saveRef.characterProfile);
    const partnerAppChanged =
      JSON.stringify(nextSave.family.partner.appearance) !==
      JSON.stringify(this.saveRef.family.partner.appearance);
    const buildingsChanged =
      nextSave.buildings.length !== this.saveRef.buildings.length ||
      nextSave.buildings.some((b, i) => b.id !== this.saveRef.buildings[i]?.id);
    const presetChanged =
      nextSave.settings.graphicsPreset !== this.saveRef.settings.graphicsPreset ||
      (nextSave.settings.bloomEnabled ?? true) !== (this.saveRef.settings.bloomEnabled ?? true);
    const gardenChanged =
      nextSave.gardenPlots !== this.saveRef.gardenPlots;
    const reactDayChanged =
      nextSave.dayCount !== this.saveRef.dayCount && !this.pendingDayRollover;
    const dayOrSeasonLenChanged =
      reactDayChanged ||
      nextSave.settings.daysPerSeason !== this.saveRef.settings.daysPerSeason;

    this.saveRef = dayOrSeasonLenChanged
      ? nextSave
      : {
          ...nextSave,
          dayCount: this.saveRef.dayCount,
          weatherState: this.saveRef.weatherState,
          seasonState: this.saveRef.seasonState,
          weather: this.saveRef.weather,
        };
    if (profileChanged) {
      applyCharacterCustomization(this.playerRig, this.saveRef.characterProfile);
    }
    if (partnerAppChanged && this.partnerMgr) {
      this.partnerMgr.rebuildAppearance(this.saveRef.family.partner);
    }
    if (eqChanged) {
      syncPlayerVisualEquipment(this.playerRig, this.saveRef.equipment);
    }
    if (buildingsChanged) {
      this.syncBuildings(this.saveRef.buildings);
    }
    if (presetChanged) {
      this.applyGraphicsPreset(this.saveRef.settings);
    }
    if ((gardenChanged || buildingsChanged) && this.gardenMgr) {
      this.gardenMgr.sync(
        this.saveRef.gardenPlots,
        this.saveRef.weatherState,
        this.saveRef.seasonState.season,
      );
    }
    this.childMgr?.syncFromSave(this.saveRef.family.children);
    this.animalMgr?.syncFromSave(this.saveRef.pets, this.saveRef.farmAnimals);
    soundEngine.applySettings(this.saveRef.settings);
  }

  public syncPlayerSpawnFromSave(save: TerraSaveData): void {
    this.saveRef = save;
    this.playerInsideHouse =
      save.home.playerInside || isPointInsideHomestead(save.position[0], save.position[2]);
    const y = this.playerInsideHouse
      ? HOME_BOUNDS.floorY
      : Math.max(save.position[1], groundHeightAt(save.position[0], save.position[2]) + 0.1);
    this.playerPos.set(save.position[0], y, save.position[2]);
    this.camLookCurrent.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z);
    this.playerYaw = save.yaw;
    this.camYaw = save.yaw;
    this.setPlayerPose('standing');
    this.physics?.setPlayerPosition(this.playerPos.x, y + 0.91, this.playerPos.z);
    if (this.partnerMgr) {
      this.partnerMgr.position.set(...save.family.partner.position);
      this.partnerMgr.yaw = save.family.partner.yaw;
      this.partnerMgr.insideHouse = save.family.partner.insideHouse;
      this.partnerMgr.mode = save.family.partner.mode;
    }
    this.childMgr?.syncFromSave(save.family.children);
    this.animalMgr?.syncFromSave(save.pets, save.farmAnimals);
    applyCharacterCustomization(this.playerRig, save.characterProfile);
    syncPlayerVisualEquipment(this.playerRig, save.equipment);
    this.syncBuildings(save.buildings);
  }

  public getPlayerTransform(): { position: [number, number, number]; yaw: number } {
    return {
      position: [
        Math.round(this.playerPos.x * 100) / 100,
        Math.round(this.playerPos.y * 100) / 100,
        Math.round(this.playerPos.z * 100) / 100,
      ],
      yaw: this.playerYaw,
    };
  }

  public setBuildMode(type: BuildingType | null): void {
    this.activeBuildType = type;
    if (this.buildPreviewGroup) {
      this.scene.remove(this.buildPreviewGroup);
      this.buildPreviewGroup = null;
    }
    if (type) {
      this.buildPreviewGroup = createBuildingModel(type, true);
      applyPreviewTint(this.buildPreviewGroup, true);
      this.scene.add(this.buildPreviewGroup);
    }
  }

  public rotateBuildPreview(): void {
    this.buildRotY += Math.PI / 4;
  }

  public confirmBuildPlacement(): void {
    if (!this.activeBuildType) return;
    if (!this.buildValid) {
      this.callbacks.onToast('Cannot place here', this.buildReason, 'warning');
      return;
    }
    this.callbacks.onPlaceRequested(
      this.activeBuildType,
      [
        Math.round(this.buildPreviewPos.x * 100) / 100,
        Math.round(this.buildPreviewPos.y * 100) / 100,
        Math.round(this.buildPreviewPos.z * 100) / 100,
      ],
      this.buildRotY,
    );
  }

  public dismantleNearestBuilding(): void {
    let best: PlacedBuilding | null = null;
    let bestDist = 5.5;
    for (const b of this.saveRef.buildings) {
      const d = Math.hypot(
        this.playerPos.x - b.position[0],
        this.playerPos.z - b.position[2],
      );
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    if (!best) {
      this.callbacks.onToast('No building nearby', 'Stand within 5m of a structure to dismantle it.', 'info');
      return;
    }
    this.callbacks.onRemoveBuildingRequested(best.id);
  }

  private syncBuildings(buildings: PlacedBuilding[]): void {
    const incomingIds = new Set(buildings.map((b) => b.id));
    for (const [id, mesh] of this.buildingMeshes.entries()) {
      if (!incomingIds.has(id)) {
        this.scene.remove(mesh);
        this.buildingMeshes.delete(id);
        this.physics?.removeBuildingCollider(id);
      }
    }
    for (const b of buildings) {
      if (!this.buildingMeshes.has(b.id)) {
        const mesh = createBuildingModel(b.type, false);
        mesh.position.set(b.position[0], b.position[1], b.position[2]);
        mesh.rotation.y = b.rotationY;
        this.scene.add(mesh);
        this.buildingMeshes.set(b.id, mesh);
        if (b.type === 'greenhouse') {
          this.physics?.addGreenhouseCollider(
            b.id,
            b.position[0],
            b.position[1],
            b.position[2],
            b.rotationY,
          );
        } else {
          const def = BUILDINGS[b.type];
          this.physics?.addBuildingCollider(
            b.id,
            b.position[0],
            b.position[1],
            b.position[2],
            def.radius,
            def.height,
          );
        }
      }
    }
  }

  public extinguishFire(reason: 'water' | 'flask'): void {
    if (this.burnTimer <= 0) return;
    this.burnTimer = 0;
    this.burnTickTimer = 0;
    this.burnSparkTimer = 0;
    soundEngine.playExtinguishSteam();
    this.spawnBurst(
      this.playerPos.clone().add(new THREE.Vector3(0, 1.0, 0)),
      0xe2e8f0,
      14,
    );
    this.callbacks.onToast(
      'Flames Extinguished!',
      reason === 'water'
        ? 'Cool water saved you from the fire.'
        : 'Used Water Flask to douse the flames.',
      'success',
    );
  }

  private isPointInsideGreenhouse(x: number, z: number): boolean {
    for (const b of this.saveRef.buildings) {
      if (b.type !== 'greenhouse') continue;
      const dx = x - b.position[0];
      const dz = z - b.position[2];
      const cos = Math.cos(b.rotationY);
      const sin = Math.sin(b.rotationY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) < 2.82 && Math.abs(lz) < 2.82) {
        return true;
      }
    }
    return false;
  }

  public setMobileInput(joyX: number, joyY: number, sprint: boolean): void {
    this.joyVec.x = joyX;
    this.joyVec.y = joyY;
    this.mobileSprint = sprint;
  }

  public triggerJump(): void {
    if (this.paused || this.titleMode) return;
    if (this.playerPose !== 'standing') {
      this.setPlayerPose('standing');
      return;
    }
    this.jumpBufferTimer = 0.13;
    if (this.isGrounded || this.coyoteTimer > 0) {
      this.executeJump();
    }
  }

  private executeJump(): void {
    this.playerVelY = 7.55;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    soundEngine.playJump();
    const surface = this.getSurfaceKindAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
    this.spawnBurst(this.playerPos, surface === 'water' ? 0xbae6fd : 0xcbd5e1, 4);
  }

  public triggerPrimaryAction(): void {
    if (this.paused || this.titleMode) return;
    if (this.activeBuildType) {
      this.confirmBuildPlacement();
      return;
    }
    if (this.attackCooldown > 0) return;

    const weapon = this.saveRef.equipment.mainHand;
    const def = weapon ? ITEMS[weapon.itemId] : null;
    const atkSpeed = def?.stats?.attackSpeed ?? 1.2;
    this.attackCooldown = 0.55 / atkSpeed;
    this.playerRig.swingTimer = 1;

    // Ranged weapons fire real 3D projectiles
    if (def?.weaponKind === 'ranged') {
      const kind =
        def.id === 'energy_blaster'
          ? 'plasma'
          : def.id === 'crystal_bow'
            ? 'crystal'
            : 'arrow';
      if (kind === 'plasma') soundEngine.playBlaster();
      else soundEngine.playBowRelease(kind === 'crystal');

      const aimDir = new THREE.Vector3();
      this.camera.getWorldDirection(aimDir);
      aimDir.y += 0.04;
      aimDir.normalize();

      const projColor =
        kind === 'plasma' ? 0x2dd4bf : kind === 'crystal' ? 0x38bdf8 : 0xd97706;
      const geo =
        kind === 'plasma'
          ? new THREE.SphereGeometry(0.12, 8, 8)
          : new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6);
      if (kind !== 'plasma') geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ color: projColor });
      const mesh = new THREE.Mesh(geo, mat);
      const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.35, 0));
      mesh.position.copy(origin);
      mesh.lookAt(origin.clone().add(aimDir));
      this.scene.add(mesh);

      this.projectiles.push({
        mesh,
        pos: origin,
        vel: aimDir.multiplyScalar(kind === 'plasma' ? 38 : 28),
        damage: getWeaponDamage(weapon),
        life: 1.8,
        kind,
      });
      this.camShake = Math.max(this.camShake, 0.06);
      this.callbacks.onUseWeaponDurability(1);
      return;
    }

    // Melee or Utility Tool swing
    soundEngine.playSwing(def?.id === 'energy_sword');
    const dmg = getWeaponDamage(weapon);
    const range = def?.stats?.range ?? 3.0;
    const playerForward = new THREE.Vector3(
      Math.sin(this.playerYaw),
      0,
      Math.cos(this.playerYaw),
    );

    // Repair tool interaction on nearby damaged buildings
    if (def?.id === 'repair_tool') {
      for (const b of this.saveRef.buildings) {
        const d = Math.hypot(this.playerPos.x - b.position[0], this.playerPos.z - b.position[2]);
        if (d < 4.2 && b.durability < b.maxDurability) {
          b.durability = Math.min(b.maxDurability, b.durability + (def.stats?.repairPower ?? 35));
          soundEngine.playBuildPlace();
          this.spawnBurst(new THREE.Vector3(...b.position).add(new THREE.Vector3(0, 1, 0)), 0x4ade80, 10);
          this.callbacks.onToast('Structure Repaired', `${BUILDINGS[b.type].name} restored.`, 'success');
          this.callbacks.onUseWeaponDurability(1);
          return;
        }
      }
    }

    // Check creatures in melee cone
    for (const c of this.creatureMgr.creatures) {
      if (c.state === 'dead') continue;
      const toC = c.position.clone().sub(this.playerPos);
      const dist = toC.length();
      if (dist <= range + 0.8) {
        toC.y = 0;
        toC.normalize();
        if (dist < 1.8 || playerForward.dot(toC) > 0.2) {
          this.hitCreature(c, dmg, toC);
          this.callbacks.onUseWeaponDurability(1);
          return;
        }
      }
    }

    // Check fish & sharks in lake/river melee reach
    for (const a of this.aquaticMgr.entities) {
      if (a.state === 'dead') continue;
      const dx = a.position.x - this.playerPos.x;
      const dz = a.position.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= range + 1.35) {
        const dir = new THREE.Vector3(dx, 0, dz).normalize();
        this.hitAquatic(a, dmg, dir);
        this.callbacks.onUseWeaponDurability(1);
        return;
      }
    }

    // Check harvest nodes
    let bestNode: HarvestNode | null = null;
    let bestDist = range + 1.1;
    for (const node of this.world.nodes) {
      if (node.hp <= 0) continue;
      const d = node.position.distanceTo(this.playerPos);
      if (d < bestDist) {
        bestDist = d;
        bestNode = node;
      }
    }
    if (bestNode) {
      this.hitHarvestNode(bestNode, weapon);
      this.callbacks.onUseWeaponDurability(1);
    }
  }

  public triggerInteract(): void {
    if (this.paused || this.titleMode || this.activeSeq) return;
    const target = this.findNearestInteraction();
    if (!target) return;

    if (target.kind === 'house_door') {
      this.doorOpen = true;
      this.doorAutoCloseTimer = 2.2;
      soundEngine.playDoorOpen(true);
      this.setPlayerPose('standing');
      if (this.playerInsideHouse) {
        this.activeSeq = { kind: 'exit_house', timer: 0 };
      } else {
        this.activeSeq = { kind: 'enter_house', timer: 0 };
      }
      return;
    }

    if (target.kind === 'bed') {
      this.callbacks.onOpenSleepModal();
      return;
    }

    if (target.kind === 'sofa') {
      if (this.playerPose === 'sitting') {
        this.setPlayerPose('standing');
      } else {
        this.playerPos.copy(HOME_BOUNDS.sofaPlayerSeat);
        this.playerYaw = Math.PI;
        this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
        this.setPlayerPose('sitting');
        soundEngine.playUiClick();
      }
      return;
    }

    if (target.kind === 'dining_table') {
      if (this.playerPose === 'sitting') {
        this.setPlayerPose('standing');
      } else {
        this.playerPos.copy(HOME_BOUNDS.diningPlayerSeat);
        this.playerYaw = Math.PI;
        this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
        this.setPlayerPose('sitting');
        soundEngine.playUiClick();
      }
      return;
    }

    if (target.kind === 'partner') {
      this.partnerMgr.setTalking(true);
      this.callbacks.onInteractPartner(
        this.partnerMgr.currentActivity,
        this.partnerMgr.mode,
      );
      return;
    }

    if (target.kind === 'child') {
      this.childMgr.setTalkingChild(target.id);
      soundEngine.playUiClick();
      this.callbacks.onInteractChild(target.id);
      return;
    }

    if (target.kind === 'pet') {
      const pet = this.animalMgr.pets.find((p) => p.id === target.id);
      if (pet) {
        soundEngine.playPetSound(pet.data.species);
        this.animalMgr.triggerAnim(pet.id, 'play', 1.8);
      }
      this.callbacks.onInteractAnimal('pet', target.id);
      return;
    }

    if (target.kind === 'farm_animal') {
      const animal = this.animalMgr.farmAnimals.find((f) => f.id === target.id);
      if (animal) {
        soundEngine.playFarmSound(animal.data.species);
        this.animalMgr.triggerAnim(animal.id, 'play', 1.5);
      }
      this.callbacks.onInteractAnimal('farm_animal', target.id);
      return;
    }

    if (target.kind === 'farm_trough') {
      soundEngine.playUiClick();
      this.callbacks.onOpenFarmModal('farm');
      return;
    }

    if (target.kind === 'farm_storage') {
      soundEngine.playUiClick();
      this.callbacks.onOpenFarmModal('storage');
      return;
    }

    if (target.kind === 'fish_catch') {
      const fish =
        this.aquaticMgr.entities.find((e) => e.id === target.id && e.state !== 'dead') ??
        this.aquaticMgr.findCatchableFish(this.playerPos, 6.4);
      if (fish) {
        const drops = this.aquaticMgr.catchFish(fish);
        this.playerRig.swingTimer = 1;
        soundEngine.playFishSplash();
        this.spawnBurst(fish.position.clone().add(new THREE.Vector3(0, 0.35, 0)), 0xbae6fd, 10);
        this.spawnHitRing(fish.position.x, WATER_LEVEL + 0.04, fish.position.z, 0x38bdf8);
        this.callbacks.onDiscoverCreature(fish.species);
        this.callbacks.onHarvestDrops(drops, false);
        this.callbacks.onToast(
          'Caught River Trout!',
          'Added +1 Raw Fish to your pack. Cook it at a Campfire!',
          'success',
        );
      }
      return;
    }

    if (target.kind === 'garden_plot') {
      const plot = this.saveRef.gardenPlots.find((p) => p.id === target.id);
      if (plot && !plot.cropId && !plot.stormDamaged && this.callbacks.onQuickPlantGardenPlot) {
        const selSlot = this.saveRef.hotbar[this.saveRef.activeHotbarIndex];
        if (selSlot && this.callbacks.onQuickPlantGardenPlot(plot.id, selSlot)) {
          this.playerRig.swingTimer = 0.7;
          soundEngine.playCraftSuccess();
          this.spawnBurst(
            new THREE.Vector3(plot.position[0], plot.position[1] + 0.35, plot.position[2]),
            0x4ade80,
            8,
          );
          return;
        }
      }
      soundEngine.playUiClick();
      this.callbacks.onInteractGardenPlot(target.id);
      return;
    }

    if (target.kind === 'npc') {
      const npc = this.npcMgr.npcs.find((n) => n.def.id === target.id);
      if (npc) {
        this.npcMgr.setTalkingNpc(npc.def.id);
        this.callbacks.onInteractNpc(npc.def.id, npc.activityLabel);
      }
    } else if (target.kind === 'bench') {
      if (this.playerPose === 'sitting') {
        this.setPlayerPose('standing');
      } else {
        const bench = this.world.benches.find((b) => b.id === target.id);
        if (bench) {
          this.playerPos.set(bench.position.x, bench.position.y + 0.05, bench.position.z);
          this.playerYaw = bench.rotationY;
          this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
          this.setPlayerPose('sitting');
          soundEngine.playUiClick();
        }
      }
    } else if (target.kind === 'building') {
      const b = this.saveRef.buildings.find((x) => x.id === target.id);
      if (b) this.callbacks.onInteractBuilding(b);
    } else if (target.kind === 'lore') {
      this.callbacks.onInteractLore(target.id);
    } else if (target.kind === 'water') {
      soundEngine.playCraftSuccess();
      this.callbacks.onDrinkWater();
    } else if (target.kind === 'node') {
      const node = this.world.nodes.find((n) => n.id === target.id);
      if (node) {
        this.playerRig.swingTimer = 1;
        this.hitHarvestNode(node, this.saveRef.equipment.mainHand);
      }
    }
  }

  private hitCreature(
    creature: ReturnType<CreatureManager['creatures']['find'] & object>,
    dmg: number,
    dir: THREE.Vector3,
  ): void {
    if (!creature) return;
    soundEngine.playHit('flesh');
    this.camShake = Math.max(this.camShake, 0.12);
    this.spawnBurst(creature.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xf87171, 10);
    this.spawnHitRing(creature.position.x, creature.position.y + 0.12, creature.position.z, 0xf87171);
    const res = this.creatureMgr.damageCreature(creature, dmg, dir);
    const info = CREATURE_SPECIES[creature.species];
    if (res.killed) {
      this.callbacks.onHarvestDrops(res.drops, false);
      this.callbacks.onToast(
        `${info.name} Defeated`,
        res.drops.map((d) => `+${d.quantity} ${ITEMS[d.itemId]?.name}`).join(' · '),
        'success',
      );
    } else {
      this.callbacks.onToast(
        `Hit ${info.name}`,
        `-${dmg} HP (${creature.hp}/${creature.maxHp})`,
        'info',
      );
    }
  }

  private hitAquatic(
    aquatic: AquaticCreature,
    dmg: number,
    dir: THREE.Vector3,
  ): void {
    soundEngine.playFishSplash();
    this.camShake = Math.max(this.camShake, 0.11);
    this.spawnBurst(aquatic.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xbae6fd, 10);
    this.spawnHitRing(aquatic.position.x, WATER_LEVEL + 0.05, aquatic.position.z, 0xf87171);
    const res = this.aquaticMgr.damageAquatic(aquatic, dmg, dir);
    const info = CREATURE_SPECIES[aquatic.species];
    if (res.killed) {
      this.callbacks.onHarvestDrops(res.drops, false);
      this.callbacks.onToast(
        `${info.name} Caught!`,
        res.drops.map((d) => `+${d.quantity} ${ITEMS[d.itemId]?.name}`).join(' · '),
        'success',
      );
    } else {
      this.callbacks.onToast(
        `Hit ${info.name}`,
        `-${dmg} HP (${aquatic.hp}/${aquatic.maxHp})`,
        'info',
      );
    }
  }

  private hitHarvestNode(node: HarvestNode, weapon: TerraSaveData['equipment']['mainHand']): void {
    const def = weapon ? ITEMS[weapon.itemId] : null;
    let mult = 1;
    if (node.kind === 'tree' || node.kind === 'bush') {
      mult = def?.stats?.harvestWood ?? 1;
      soundEngine.playHit('wood');
    } else if (node.kind === 'crystal') {
      mult = def?.stats?.harvestStone ?? 1;
      soundEngine.playHit('crystal');
    } else {
      mult = def?.stats?.harvestStone ?? 1;
      soundEngine.playHit('stone');
    }

    const dmg = Math.round(getWeaponDamage(weapon) * mult);
    node.hp = Math.max(0, node.hp - dmg);
    this.camShake = Math.max(this.camShake, 0.08);
    const pCol =
      node.kind === 'crystal'
        ? 0x38bdf8
        : node.kind === 'tree' || node.kind === 'bush'
          ? 0x4ade80
          : 0x94a3b8;
    this.spawnBurst(node.position.clone().add(new THREE.Vector3(0, 1.0, 0)), pCol, 9);
    this.spawnHitRing(node.position.x, node.position.y + 0.1, node.position.z, pCol);
    const existingHit = this.nodeHitAnims.find((h) => h.node === node);
    if (existingHit) {
      existingHit.timer = 0.28;
    } else {
      this.nodeHitAnims.push({ node, timer: 0.28 });
    }

    if (node.hp <= 0) {
      node.respawnTimer = 40;
      node.mesh.visible = false;
      node.mesh.rotation.z = 0;
      soundEngine.playNodeBreak(node.kind);
      const hasCrystal = node.drops.some(
        (d) => d.itemId === 'crystal' || d.itemId === 'energy_shard',
      );
      this.callbacks.onHarvestDrops(node.drops, hasCrystal);
    }
  }

  private spawnHitRing(x: number, y: number, z: number, colorHex: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.hitRingGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.6);
    this.scene.add(mesh);
    this.hitRings.push({ mesh, mat, life: 0.34, maxLife: 0.34 });
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: number, count: number): void {
    let mat = this.burstMats.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      this.burstMats.set(colorHex, mat);
    }
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.burstGeo, mat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6,
          2 + Math.random() * 4,
          (Math.random() - 0.5) * 6,
        ),
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  private findNearestInteraction(): WorldInteractionTarget | null {
    let best: WorldInteractionTarget | null = null;
    let minD = 4.2;

    // 1. Homestead Front Door (Enter / Exit)
    const doorDist = Math.hypot(
      this.playerPos.x - HOME_BOUNDS.doorX,
      this.playerPos.z - HOME_BOUNDS.doorZ,
    );
    if (doorDist < 2.65) {
      return {
        kind: 'house_door',
        id: 'homestead_door',
        label: this.playerInsideHouse ? 'Exit House' : 'Enter House',
        subLabel: this.playerInsideHouse ? 'Step onto Porch' : this.saveRef.home.name,
        distance: doorDist,
      };
    }

    // 2. Partner Interaction
    if (this.partnerMgr) {
      const dp = this.partnerMgr.position.distanceTo(this.playerPos);
      if (dp < 3.4) {
        minD = dp;
        best = {
          kind: 'partner',
          id: this.saveRef.family.partner.id,
          label: `Interact with ${this.saveRef.family.partner.name}`,
          subLabel: `Partner · ${this.partnerMgr.currentActivity}`,
          distance: dp,
        };
      }
    }

    // 2b. Children Interaction
    if (this.childMgr) {
      for (const ch of this.childMgr.children) {
        const dc = ch.position.distanceTo(this.playerPos);
        if (dc < 3.1 && dc < minD) {
          minD = dc;
          best = {
            kind: 'child',
            id: ch.id,
            label: ch.data.mischiefReason
              ? `Parent ${ch.data.name} (Not Listening!)`
              : `Check on ${ch.data.name}`,
            subLabel: ch.activityLabel,
            distance: dc,
          };
        }
      }
    }

    // 3. Homestead Indoor Furniture (Bed, Sofa, Dining Table)
    if (this.playerInsideHouse) {
      const dBed = Math.hypot(
        this.playerPos.x - HOME_BOUNDS.bedPos.x,
        this.playerPos.z - HOME_BOUNDS.bedPos.z,
      );
      if (dBed < 2.65 && dBed < minD) {
        minD = dBed;
        const q = this.saveRef.home.bedQuality || 2;
        const qLabel = q >= 3 ? 'Luxury Cloud Bed' : q === 2 ? 'Cozy Timber Bed' : 'Basic Bed';
        best = {
          kind: 'bed',
          id: 'homestead_bed',
          label: 'Sleep in Bed',
          subLabel: qLabel,
          distance: dBed,
        };
      }

      const dSofa = Math.hypot(
        this.playerPos.x - HOME_BOUNDS.sofaCenterPos.x,
        this.playerPos.z - HOME_BOUNDS.sofaCenterPos.z,
      );
      if (dSofa < 2.1 && dSofa < minD) {
        minD = dSofa;
        best = {
          kind: 'sofa',
          id: 'homestead_sofa',
          label: this.playerPose === 'sitting' ? 'Stand Up' : 'Sit on Sofa',
          subLabel: 'Living Room',
          distance: dSofa,
        };
      }

      const dDining = Math.hypot(
        this.playerPos.x - HOME_BOUNDS.diningCenterPos.x,
        this.playerPos.z - HOME_BOUNDS.diningCenterPos.z,
      );
      if (dDining < 2.1 && dDining < minD) {
        minD = dDining;
        best = {
          kind: 'dining_table',
          id: 'homestead_dining',
          label: this.playerPose === 'sitting' ? 'Stand Up' : 'Sit at Dining Table',
          subLabel: 'Kitchen & Dining',
          distance: dDining,
        };
      }
    }

    for (const pet of this.animalMgr.pets) {
      const d = pet.position.distanceTo(this.playerPos);
      if (d < 2.8 && d < minD) {
        minD = d;
        best = {
          kind: 'pet',
          id: pet.id,
          label: `Interact with ${pet.data.name}`,
          subLabel: `${pet.data.breed} · ${pet.data.routineLabel}`,
          distance: d,
        };
      }
    }

    for (const animal of this.animalMgr.farmAnimals) {
      const d = animal.position.distanceTo(this.playerPos);
      if (d < 2.9 && d < minD) {
        minD = d;
        const spec = FARM_ANIMAL_CATALOG[animal.data.species];
        const readyTag =
          animal.data.productReady && !animal.data.isYoung ? ' · Product Ready!' : '';
        best = {
          kind: 'farm_animal',
          id: animal.id,
          label:
            animal.data.productReady && !animal.data.isYoung
              ? `Care / Collect ${animal.data.name}`
              : `Care for ${animal.data.name}`,
          subLabel: `${spec.label}${readyTag}`,
          distance: d,
        };
      }
    }

    const dFeedTrough = this.playerPos.distanceTo(FARM_BOUNDS.feedTroughPos);
    const dWaterTrough = this.playerPos.distanceTo(FARM_BOUNDS.waterTroughPos);
    const dTrough = Math.min(dFeedTrough, dWaterTrough);
    if (dTrough < 2.5 && dTrough < minD) {
      minD = dTrough;
      best = {
        kind: 'farm_trough',
        id: 'farm_troughs',
        label: 'Manage Feed & Water Troughs',
        subLabel: `Hay ${Math.round(this.saveRef.farm.feedTroughLevel)}% · Water ${Math.round(this.saveRef.farm.waterTroughLevel)}%`,
        distance: dTrough,
      };
    }

    const dFarmStorage = this.playerPos.distanceTo(FARM_BOUNDS.farmStoragePos);
    if (dFarmStorage < 2.5 && dFarmStorage < minD) {
      minD = dFarmStorage;
      best = {
        kind: 'farm_storage',
        id: 'farm_storage_crate',
        label: 'Open Farm Storage & Market',
        subLabel: 'Animal Supplies & Produce',
        distance: dFarmStorage,
      };
    }

    for (const plot of this.saveRef.gardenPlots) {
      const d = Math.hypot(this.playerPos.x - plot.position[0], this.playerPos.z - plot.position[2]);
      if (d < 2.6 && d < minD) {
        minD = d;
        const cropName = plot.cropId ? CROP_DEFINITIONS[plot.cropId].name : 'Empty Soil Bed';
        const statusStr = plot.stormDamaged
          ? 'Storm Damaged — Repair Needed'
          : plot.cropId
            ? plot.growthProgress >= 99
              ? 'Ready to Harvest!'
              : `${Math.round(plot.growthProgress)}% Grown · Moisture ${Math.round(plot.soilMoisture)}%`
            : `Moisture ${Math.round(plot.soilMoisture)}% · Plant Seeds`;
        const greenhousePrefix = plot.protectedByGreenhouse ? 'Inside Greenhouse · ' : '';
        best = {
          kind: 'garden_plot',
          id: plot.id,
          label: plot.cropId ? `Tend ${cropName}` : plot.protectedByGreenhouse ? 'Plant / Tend Greenhouse Bed' : 'Tend Garden Plot',
          subLabel: `${greenhousePrefix}${statusStr}`,
          distance: d,
        };
      }
    }

    for (const npc of this.npcMgr.npcs) {
      const d = npc.position.distanceTo(this.playerPos);
      if (d < minD) {
        minD = d;
        best = {
          kind: 'npc',
          id: npc.def.id,
          label: `Talk to ${npc.def.name}`,
          subLabel: `${npc.def.role} · ${npc.activityLabel}`,
          distance: d,
        };
      }
    }

    for (const bench of this.world.benches) {
      const d = bench.position.distanceTo(this.playerPos);
      if (d < 2.8 && d < minD) {
        minD = d;
        best = {
          kind: 'bench',
          id: bench.id,
          label: this.playerPose === 'sitting' ? 'Stand Up' : 'Sit on Bench',
          subLabel: 'Plaza Seating',
          distance: d,
        };
      }
    }

    for (const b of this.saveRef.buildings) {
      if (b.type === 'greenhouse') continue;
      const d = Math.hypot(this.playerPos.x - b.position[0], this.playerPos.z - b.position[2]);
      if (d < minD) {
        minD = d;
        const def = BUILDINGS[b.type];
        best = {
          kind: 'building',
          id: b.id,
          label: `Use ${def.name}`,
          subLabel: def.stationType ? 'Crafting Station' : def.allowsRest ? 'Warmth & Rest' : 'Storage',
          distance: d,
          buildingType: b.type,
          stationType: def.stationType,
        };
      }
    }

    for (const lore of LORE_POINTS) {
      const d = Math.hypot(this.playerPos.x - lore.position[0], this.playerPos.z - lore.position[1]);
      if (d < minD) {
        minD = d;
        best = {
          kind: 'lore',
          id: lore.id,
          label: `Inspect ${lore.title}`,
          subLabel: 'Research Archive',
          distance: d,
        };
      }
    }

    // Catch swimming fish in Crystal Lake or Emerald River
    const activeHotbarUid = this.saveRef.hotbar[this.saveRef.activeHotbarIndex];
    const activeHotbarItem = activeHotbarUid
      ? (this.saveRef.equipment.mainHand?.uid === activeHotbarUid
          ? this.saveRef.equipment.mainHand
          : this.saveRef.inventory.find((x) => x?.uid === activeHotbarUid) ?? null)
      : null;
    const hasRod = activeHotbarItem?.itemId === 'fishing_rod';
    const catchFishCandidate = this.aquaticMgr?.findCatchableFish(
      this.playerPos,
      hasRod ? 7.2 : 4.2,
    );
    if (catchFishCandidate && (!best || best.kind === 'water' || best.kind === 'node')) {
      const dFish = Math.hypot(
        this.playerPos.x - catchFishCandidate.position.x,
        this.playerPos.z - catchFishCandidate.position.z,
      );
      best = {
        kind: 'fish_catch',
        id: catchFishCandidate.id,
        label: hasRod ? 'Reel In River Trout' : 'Catch River Trout',
        subLabel: hasRod ? 'Fishing Rod Ready' : 'Water Wildlife · Raw Fish',
        distance: dFish,
      };
    }

    // Crystal Lake & Emerald River drinking / fire-dousing water check
    const distLake = Math.hypot(this.playerPos.x - 42, this.playerPos.z - 24);
    const distRiver = distanceToRiverCenter(this.playerPos.x, this.playerPos.z);
    const waterCheck = isWaterAt(this.playerPos.x, this.playerPos.z);
    const nearWaterEdge =
      waterCheck.inWater ||
      (this.playerPos.y < WATER_LEVEL + 1.5 &&
        ((distLake > 8.5 && distLake < 35) || distRiver < 10.5));
    if (nearWaterEdge && !best) {
      const isRiverSide = waterCheck.kind === 'river' || distRiver < 10.5;
      best = {
        kind: 'water',
        id: isRiverSide ? 'emerald_river_water' : 'crystal_lake_water',
        label: isRiverSide ? 'Drink River Water' : 'Drink Crystal Water',
        subLabel: this.burnTimer > 0 ? 'Step in to extinguish flames!' : 'Restores Thirst',
        distance: 1.0,
      };
    }

    if (!best) {
      for (const node of this.world.nodes) {
        if (node.hp <= 0) continue;
        const d = node.position.distanceTo(this.playerPos);
        if (d < 3.6) {
          minD = d;
          const label =
            node.kind === 'tree'
              ? 'Chop Tree'
              : node.kind === 'iron'
                ? 'Mine Iron Vein'
                : node.kind === 'crystal'
                  ? 'Mine Crystal'
                  : node.kind === 'bush'
                    ? 'Forage Bush'
                    : 'Mine Stone';
          best = {
            kind: 'node',
            id: node.id,
            label,
            subLabel: `${node.hp}/${node.maxHp}`,
            distance: d,
          };
        }
      }
    }

    return best;
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (this.disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 65);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.titleMode) {
      this.updateTitleCamera(dt);
      const season = this.saveRef.seasonState.season;
      const ws = this.saveRef.weatherState;
      const eff = getRegionalEffectiveWeather(
        ws.current,
        season,
        'green_forest',
        this.playerPos.y,
        this.saveRef.worldTime,
      );
      const envInfo = this.env.update(
        dt,
        this.saveRef.worldTime,
        ws,
        season,
        eff,
        this.playerPos,
        this.saveRef.settings.graphicsPreset,
        this.elapsed,
        false,
      );
      const snowCov = eff === 'snow' ? 0.65 : eff === 'frost' ? 0.35 : season === 'winter' ? 0.25 : 0;
      applySeasonAndWeatherToWorld(
        this.world,
        season,
        ws.wetGroundFactor,
        ws.windStrength,
        snowCov,
        this.elapsed,
        dt,
      );
      this.npcMgr.update(
        dt,
        this.elapsed,
        this.saveRef.worldTime,
        this.playerPos,
        this.saveRef.npcStates,
        eff,
        ws.rainIntensity,
      );
      this.partnerMgr.update(
        dt,
        this.elapsed,
        this.saveRef.worldTime,
        this.playerPos,
        this.playerYaw,
        this.playerInsideHouse,
        this.saveRef.family.partner,
        eff,
        ws.rainIntensity,
      );
      this.childMgr.update(
        dt,
        this.elapsed,
        this.saveRef.worldTime,
        this.playerPos,
        eff,
        ws.rainIntensity,
      );
      updateHomestead(
        this.homestead,
        dt,
        this.elapsed,
        false,
        this.saveRef.worldTime,
        false,
        this.saveRef.home.bedQuality || 2,
      );
      this.animalMgr.update(
        dt,
        this.elapsed,
        this.saveRef.worldTime,
        this.playerPos,
        this.playerYaw,
        false,
        ws.rainIntensity > 0.25,
        this.saveRef.farm,
        this.saveRef.buildings,
        eff === 'snow' || eff === 'frost',
        ws.rainIntensity,
      );
      updateFarmyard(this.farmyard, this.saveRef.farm, this.saveRef.worldTime);
      this.animateWorldProps(dt, envInfo.ambientTempC);
      this.renderActivePass();
      this.scheduleNextTick();
      return;
    }

    if (!this.paused) {
      this.stepSimulation(dt);
    }

    this.renderActivePass();
    this.scheduleNextTick();
  }

  private renderActivePass(): void {
    if (this.bloomActive && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private updateTitleCamera(dt: number): void {
    const angle = this.elapsed * 0.12;
    const cx = 10 + Math.cos(angle) * 34;
    const cz = 18 + Math.sin(angle) * 34;
    const cy = Math.max(groundHeightAt(cx, cz) + 8, 13);
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(14, 2.5, 16);
    void dt;
  }

  private stepSimulation(dt: number): void {
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.hurtCooldown > 0) this.hurtCooldown -= dt;
    if (this.roarCooldown > 0) this.roarCooldown -= dt;
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 1.4);

    if (this.doorAutoCloseTimer > 0) {
      this.doorAutoCloseTimer -= dt;
      if (this.doorAutoCloseTimer <= 0 && !this.activeSeq) {
        this.doorOpen = false;
        soundEngine.playDoorOpen(false);
        this.callbacks.onSyncHomeInside(this.playerInsideHouse, false);
      }
    }

    const bonuses = getEquipmentBonuses(this.saveRef.equipment);
    let isSprinting = false;

    if (this.activeSeq) {
      this.stepActiveSequence(dt);
    } else {
      // 1. Movement input (Keyboard + Virtual Joystick)
      const inFwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
        (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) -
        this.joyVec.y;
      const inRight = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
        (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) +
        this.joyVec.x;

      const wantsSprint = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.mobileSprint);
      const isMoving = Math.abs(inFwd) > 0.05 || Math.abs(inRight) > 0.05;
      if (isMoving && this.playerPose !== 'standing') {
        this.setPlayerPose('standing');
      }
      isSprinting = wantsSprint && isMoving && this.saveRef.survival.stamina > 4;

      const baseSpeed = 5.4 * (1 + bonuses.speedBonus);
      const targetSpeed = isMoving ? (isSprinting ? baseSpeed * 1.62 : baseSpeed) : 0;
      this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, targetSpeed, 12, dt);

      _fwd.set(Math.sin(this.camYaw), 0, Math.cos(this.camYaw)).negate();
      _right.set(-_fwd.z, 0, _fwd.x);

      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_fwd, inFwd);
      _moveDir.addScaledVector(_right, inRight);
      if (_moveDir.lengthSq() > 1e-4) {
        _moveDir.normalize();
        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = ((targetYaw - this.playerYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 10);
      }

      if (this.isGrounded) {
        this.coyoteTimer = 0.12;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        this.maxAirFallVel = Math.min(this.maxAirFallVel, this.playerVelY);
      }

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        if ((this.isGrounded || this.coyoteTimer > 0) && this.playerPose === 'standing') {
          this.executeJump();
        }
      }

      // Gravity & Jump
      if (this.isGrounded && this.playerVelY < 0) {
        this.playerVelY = -1.2;
      } else {
        this.playerVelY -= 19.5 * dt;
      }

      const dx = _moveDir.x * this.currentSpeed * dt;
      const dz = _moveDir.z * this.currentSpeed * dt;
      const dy = this.playerVelY * dt;

      if (this.physics) {
        const res = this.physics.stepPlayer({ x: dx, y: dy, z: dz }, dt);
        this.playerPos.set(
          THREE.MathUtils.clamp(res.x, -WORLD_BOUNDARY, WORLD_BOUNDARY),
          res.y,
          THREE.MathUtils.clamp(res.z, -WORLD_BOUNDARY, WORLD_BOUNDARY),
        );
        this.isGrounded = res.grounded;
      } else {
        const nx = THREE.MathUtils.clamp(this.playerPos.x + dx, -WORLD_BOUNDARY, WORLD_BOUNDARY);
        const nz = THREE.MathUtils.clamp(this.playerPos.z + dz, -WORLD_BOUNDARY, WORLD_BOUNDARY);
        const gy = isPointInsideHomestead(nx, nz) ? HOME_BOUNDS.floorY : walkableSurfaceHeightAt(nx, nz);
        let ny = this.playerPos.y + dy;
        if (ny <= gy) {
          ny = gy;
          this.isGrounded = true;
          this.playerVelY = 0;
        } else {
          this.isGrounded = false;
        }
        this.playerPos.set(nx, ny, nz);
      }

      if (this.isGrounded && this.playerVelY < 0) this.playerVelY = 0;

      // Homestead Wall & Furniture Collisions + Indoor Floor Snapping
      if (
        this.playerPos.x >= -3.6 &&
        this.playerPos.x <= 7.6 &&
        this.playerPos.z >= 3.2 &&
        this.playerPos.z <= 12.8
      ) {
        const skipFurniture = this.playerPose !== 'standing';
        const prevX = this.playerPos.x;
        const prevZ = this.playerPos.z;
        resolveHomeCollisions(this.playerPos, 0.36, this.doorOpen, skipFurniture);
        if (isPointInsideHomestead(this.playerPos.x, this.playerPos.z) && this.playerPos.y < HOME_BOUNDS.floorY) {
          this.playerPos.y = HOME_BOUNDS.floorY;
          this.isGrounded = true;
          this.playerVelY = 0;
        }
        if (
          this.physics &&
          (Math.abs(prevX - this.playerPos.x) > 0.002 ||
            Math.abs(prevZ - this.playerPos.z) > 0.002)
        ) {
          this.physics.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
        }
      }

      const nowInside = isPointInsideHomestead(this.playerPos.x, this.playerPos.z);
      if (nowInside !== this.playerInsideHouse) {
        this.playerInsideHouse = nowInside;
        this.callbacks.onSyncHomeInside(nowInside, this.doorOpen);
      }

      // Farmyard fence, barn, coop & trough collisions
      if (
        this.playerPos.x >= -5.5 &&
        this.playerPos.x <= 13.5 &&
        this.playerPos.z >= 19.0 &&
        this.playerPos.z <= 37.0
      ) {
        const fx = this.playerPos.x;
        const fz = this.playerPos.z;
        resolveFarmyardCollisions(this.farmyard, this.playerPos, 0.36);
        if (
          this.physics &&
          (Math.abs(fx - this.playerPos.x) > 0.002 ||
            Math.abs(fz - this.playerPos.z) > 0.002)
        ) {
          this.physics.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
        }
      }

      this.inGreenhouse = !this.playerInsideHouse && this.isPointInsideGreenhouse(this.playerPos.x, this.playerPos.z);

      const waterInfo = !this.playerInsideHouse && !this.inGreenhouse
        ? isWaterAt(this.playerPos.x, this.playerPos.z)
        : { inWater: false, depth: 0, kind: 'none' as const };
      this.isSwimming = waterInfo.inWater && waterInfo.depth > 0.78;
      if (this.isSwimming) {
        const swimY = WATER_LEVEL - 0.56;
        if (this.playerPos.y < swimY + 0.15) {
          this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, swimY, 10, dt);
          this.playerVelY = Math.max(this.playerVelY, 0);
          this.isGrounded = true;
          this.physics?.setPlayerPosition(this.playerPos.x, this.playerPos.y + 0.91, this.playerPos.z);
        }
      }

      const surface = this.getSurfaceKindAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      const inWater = surface === 'water';
      if (inWater && !this.wasInWater) {
        soundEngine.playSplash(0.85);
        this.spawnBurst(this.playerPos, 0xbae6fd, 6);
        this.spawnHitRing(this.playerPos.x, WATER_LEVEL + 0.04, this.playerPos.z, 0xbae6fd);
      }
      this.wasInWater = inWater;

      // Landing impulse, squash, dust & SFX
      if (!this.wasGrounded && this.isGrounded && Math.abs(this.maxAirFallVel) > 2.8) {
        const impact = Math.min(1.4, Math.max(0.42, Math.abs(this.maxAirFallVel) / 10.5));
        this.playerRig.landSquash = impact;
        soundEngine.playLand(impact, surface);
        this.spawnBurst(this.playerPos, surface === 'water' ? 0xbae6fd : 0xcbd5e1, surface === 'water' ? 8 : 5);
        if (surface === 'water') {
          this.spawnHitRing(this.playerPos.x, WATER_LEVEL + 0.04, this.playerPos.z, 0xbae6fd);
        }
        this.maxAirFallVel = 0;
      } else if (this.isGrounded) {
        this.maxAirFallVel = 0;
      }
      this.wasGrounded = this.isGrounded;

      // Surface-aware footstep audio & sprint/water step particles
      if ((this.isGrounded || this.isSwimming) && this.currentSpeed > 1.2) {
        this.footstepTimer -= dt * (isSprinting ? 1.55 : 1.0);
        if (this.footstepTimer <= 0) {
          this.footstepTimer = this.isSwimming ? 0.52 : 0.42;
          soundEngine.playFootstep(isSprinting, surface);
          if (surface === 'water') {
            this.spawnBurst(this.playerPos, 0xbae6fd, 3);
            this.spawnHitRing(this.playerPos.x, WATER_LEVEL + 0.03, this.playerPos.z, 0xbae6fd);
          } else if (isSprinting) {
            this.spawnBurst(this.playerPos, 0xcbd5e1, 2);
          }
        }
      }

      // Campfire Contact Ignition Hazard
      for (const b of this.saveRef.buildings) {
        if (b.type !== 'campfire') continue;
        const dFire = Math.hypot(this.playerPos.x - b.position[0], this.playerPos.z - b.position[2]);
        if (dFire < 1.05 && Math.abs(this.playerPos.y - b.position[1]) < 1.35) {
          const newlyIgnited = this.burnTimer <= 0;
          this.burnTimer = Math.max(this.burnTimer, 7.5);
          if (newlyIgnited) {
            this.burnTickTimer = 0.65;
            soundEngine.playFireIgnite();
            this.spawnBurst(
              this.playerPos.clone().add(new THREE.Vector3(0, 0.9, 0)),
              0xf97316,
              12,
            );
            this.callbacks.onToast(
              'You Caught Fire!',
              'Run into Crystal Lake, Emerald River, or use a Water Flask!',
              'warning',
            );
          }
          break;
        }
      }

      // Water / Heavy Rain Fire Extinguish + Burn Tick
      if (this.burnTimer > 0) {
        const heavyRainOutside =
          !this.playerInsideHouse &&
          !this.inGreenhouse &&
          this.saveRef.weatherState.rainIntensity > 0.72;
        if ((waterInfo.inWater && waterInfo.depth > 0.14) || heavyRainOutside) {
          this.extinguishFire('water');
        } else {
          this.burnTimer = Math.max(0, this.burnTimer - dt);
          this.burnSparkTimer -= dt;
          if (this.burnSparkTimer <= 0) {
            this.burnSparkTimer = 0.18;
            this.spawnBurst(
              this.playerPos.clone().add(new THREE.Vector3(0, 0.95, 0)),
              Math.random() < 0.5 ? 0xf97316 : 0xfacc15,
              3,
            );
          }
          this.burnTickTimer -= dt;
          if (this.burnTickTimer <= 0) {
            this.burnTickTimer = 0.9;
            this.camShake = Math.max(this.camShake, 0.1);
            this.callbacks.onPlayerHurt(4, 'Campfire Burns');
          }
        }
      }
    }

    let yawDelta = ((this.playerYaw - this.prevPlayerYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
    this.prevPlayerYaw = this.playerYaw;
    const turnLean = dt > 0.001 ? THREE.MathUtils.clamp(-(yawDelta / dt) * 0.025, -0.14, 0.14) : 0;

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    animatePlayerRig(
      this.playerRig,
      dt,
      this.currentSpeed,
      this.isGrounded,
      this.elapsed,
      this.playerPose,
      turnLean,
      this.burnTimer > 0,
      this.isSwimming,
    );

    // 2. Third-Person Camera with Smooth Indoor / Outdoor Transition & Dynamic FOV
    const targetCamDist =
      this.activeSeq &&
      (this.activeSeq.kind === 'sleep_lie' ||
        this.activeSeq.kind === 'sleep_fade' ||
        this.activeSeq.kind === 'sleep_wake')
        ? 3.85
        : this.playerInsideHouse || this.inGreenhouse
          ? Math.min(this.camDist, 4.9)
          : this.camDist;
    this.effectiveCamDist = THREE.MathUtils.damp(this.effectiveCamDist, targetCamDist, 6, dt);

    const targetFov =
      this.playerPose === 'sleeping'
        ? 52
        : this.playerInsideHouse || this.inGreenhouse
          ? 56
          : isSprinting
            ? 65.5
            : 60;
    if (Math.abs(this.camera.fov - targetFov) > 0.03) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    _camTarget.set(
      this.playerPos.x,
      this.playerPose === 'sleeping' ? this.playerPos.y + 0.45 : this.playerPos.y + 1.55,
      this.playerPos.z,
    );
    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, _camTarget.x, 18, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, _camTarget.y, 13, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, _camTarget.z, 18, dt);

    const horizDist = Math.cos(this.camPitch) * this.effectiveCamDist;
    const vertDist = Math.sin(this.camPitch) * this.effectiveCamDist;
    _camDesired.set(
      this.camLookCurrent.x + Math.sin(this.camYaw) * horizDist,
      this.camLookCurrent.y + vertDist,
      this.camLookCurrent.z + Math.cos(this.camYaw) * horizDist,
    );

    // Prevent camera from dipping below terrain or clipping above/outside walls indoors
    const camGround = groundHeightAt(_camDesired.x, _camDesired.z) + 0.65;
    if (_camDesired.y < camGround) _camDesired.y = camGround;
    if (this.playerInsideHouse) {
      _camDesired.y = Math.min(_camDesired.y, HOME_BOUNDS.floorY + 3.45);
    } else {
      // Raycast obstacle check against terrain outdoors
      _rayDir.copy(_camDesired).sub(this.camLookCurrent);
      const fullDist = _rayDir.length();
      if (fullDist > 0.1) {
        _rayDir.normalize();
        this.raycaster.set(this.camLookCurrent, _rayDir);
        this.raycaster.far = fullDist;
        const hits = this.raycaster.intersectObject(this.world.terrainMesh, false);
        if (hits.length > 0 && hits[0].distance < fullDist) {
          _camDesired.copy(this.camLookCurrent).addScaledVector(_rayDir, Math.max(1.5, hits[0].distance - 0.35));
        }
      }
    }

    const shakeOffset = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x + shakeOffset, 12, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y + shakeOffset, 12, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 12, dt);
    this.camera.lookAt(this.camLookCurrent);

    // 3. Building Preview Update
    if (this.activeBuildType && this.buildPreviewGroup) {
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const px = this.playerPos.x + forwardX * 4.5;
      const pz = this.playerPos.z + forwardZ * 4.5;
      const py = groundHeightAt(px, pz);
      this.buildPreviewPos.set(px, py, pz);
      this.buildPreviewGroup.position.copy(this.buildPreviewPos);
      this.buildPreviewGroup.rotation.y = this.buildRotY;

      const def = BUILDINGS[this.activeBuildType];
      const slope = groundSlopeAt(px, pz);
      let valid = true;
      let reason = '';
      if (py < WATER_LEVEL + 0.2) {
        valid = false;
        reason = 'Cannot build underwater';
      } else if (slope > 0.65) {
        valid = false;
        reason = 'Terrain is too steep';
      } else if (
        isPointInsideHomestead(px, pz) ||
        (Math.abs(px - 2.0) < 6.4 && Math.abs(pz - 8.2) < 5.9)
      ) {
        valid = false;
        reason = 'Too close to Homestead Cottage';
      } else {
        for (const b of this.saveRef.buildings) {
          const bDef = BUILDINGS[b.type];
          const d = Math.hypot(px - b.position[0], pz - b.position[2]);
          if (d < def.radius + bDef.radius + 0.3) {
            valid = false;
            reason = 'Overlaps existing structure';
            break;
          }
        }
      }
      if (valid !== this.buildValid) {
        applyPreviewTint(this.buildPreviewGroup, valid);
      }
      this.buildValid = valid;
      this.buildReason = reason;
    }

    // 4. Projectiles & Particles
    this.stepProjectiles(dt);
    this.stepParticles(dt);

    // 5. Day/Night + Seasons & Weather + Survival + Creatures + NPCs + Garden + Region Discovery
    const rawTime = this.saveRef.worldTime + dt * 0.08;
    const nextTime = rawTime % 24;
    if (rawTime >= 24) {
      this.pendingDayRollover = true;
      this.survivalSyncTimer = 99;
      const prevDay = this.saveRef.dayCount;
      const newDay = prevDay + 1;
      const roll = applyDayRolloverWeather(
        this.saveRef.weatherState,
        prevDay,
        newDay,
        this.saveRef.settings.daysPerSeason,
      );
      this.saveRef.dayCount = newDay;
      this.saveRef.seasonState = roll.seasonState;
      this.saveRef.weatherState = roll.weatherState;
      this.saveRef.weather = roll.weatherState.current;
      if (roll.seasonChanged) {
        const sName = SEASON_CONFIGS[roll.seasonState.season].name;
        this.callbacks.onToast(
          `Season Changed: ${sName}`,
          `Year ${roll.seasonState.year} · ${SEASON_CONFIGS[roll.seasonState.season].tagline}`,
          'discovery',
        );
      }
    }

    // Region Discovery check first so regional microclimates react immediately
    let activeRegion: typeof REGION_LIST[number] | null = null;
    for (const reg of REGION_LIST) {
      const d = Math.hypot(this.playerPos.x - reg.center[0], this.playerPos.z - reg.center[1]);
      if (d < reg.radius) {
        activeRegion = reg;
        this.lastRegionId = reg.id;
        if (!this.saveRef.discoveredLocations.includes(reg.id)) {
          this.callbacks.onDiscoverRegion(reg.id);
        }
        break;
      }
    }

    const weatherRes = stepWeatherSimulation(
      this.saveRef.weatherState,
      this.saveRef.seasonState,
      this.saveRef.dayCount,
      nextTime,
      this.lastRegionId,
      this.playerPos.y,
      dt,
    );
    const nextWeatherState = weatherRes.next;
    const effectiveWeather = weatherRes.effectiveWeather;
    this.currentEffectiveWeather = effectiveWeather;

    const isIndoors = this.playerInsideHouse || this.inGreenhouse;
    const envInfo = this.env.update(
      dt,
      nextTime,
      nextWeatherState,
      this.saveRef.seasonState.season,
      effectiveWeather,
      this.playerPos,
      this.saveRef.settings.graphicsPreset,
      this.elapsed,
      isIndoors,
    );
    if (envInfo.didStrikeLightning) {
      soundEngine.playThunder();
      this.lightningFlash = 1.0;
    } else {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.5);
    }

    const snowCover =
      effectiveWeather === 'snow'
        ? 0.68
        : effectiveWeather === 'frost'
          ? 0.35
          : this.saveRef.seasonState.season === 'winter'
            ? 0.25
            : 0;
    applySeasonAndWeatherToWorld(
      this.world,
      this.saveRef.seasonState.season,
      nextWeatherState.wetGroundFactor,
      nextWeatherState.windStrength,
      snowCover,
      this.elapsed,
      dt,
    );

    this.animateWorldProps(dt, envInfo.ambientTempC);
    soundEngine.setTimeOfDay(nextTime);
    soundEngine.setWeatherAudio(
      nextWeatherState.rainIntensity,
      nextWeatherState.windStrength,
      isIndoors,
    );

    this.npcMgr.update(
      dt,
      this.elapsed,
      nextTime,
      this.playerPos,
      this.saveRef.npcStates,
      effectiveWeather,
      nextWeatherState.rainIntensity,
    );
    this.partnerMgr.update(
      dt,
      this.elapsed,
      nextTime,
      this.playerPos,
      this.playerYaw,
      this.playerInsideHouse,
      this.saveRef.family.partner,
      effectiveWeather,
      nextWeatherState.rainIntensity,
    );
    this.childMgr.update(
      dt,
      this.elapsed,
      nextTime,
      this.playerPos,
      effectiveWeather,
      nextWeatherState.rainIntensity,
      (childId, reason) => this.callbacks.onChildMischief(childId, reason),
      (childId) => this.callbacks.onClearChildTimeOut(childId),
    );
    const doorOpenedByPartner = this.partnerMgr.doorTriggerTimer > 0;
    updateHomestead(
      this.homestead,
      dt,
      this.elapsed,
      this.playerInsideHouse,
      nextTime,
      this.doorOpen || doorOpenedByPartner,
      this.saveRef.home.bedQuality || 2,
    );
    this.animalMgr.update(
      dt,
      this.elapsed,
      nextTime,
      this.playerPos,
      this.playerYaw,
      this.playerInsideHouse,
      nextWeatherState.rainIntensity > 0.25,
      this.saveRef.farm,
      this.saveRef.buildings,
      effectiveWeather === 'snow' || effectiveWeather === 'frost',
      nextWeatherState.rainIntensity,
    );
    updateFarmyard(this.farmyard, this.saveRef.farm, nextTime);

    this.gardenSimTimer += dt;
    if (this.gardenSimTimer >= 0.8) {
      const gardenHours = this.gardenSimTimer * 0.08;
      this.gardenSimTimer = 0;
      stepGardenPlotsSimulation(
        this.saveRef.gardenPlots,
        nextWeatherState,
        this.saveRef.seasonState,
        this.saveRef.buildings,
        gardenHours,
      );
      this.gardenMgr.sync(
        this.saveRef.gardenPlots,
        nextWeatherState,
        this.saveRef.seasonState.season,
      );
    }

    this.animalSimTimer += dt;
    if (this.animalSimTimer >= 1.2) {
      const stepHours = this.animalSimTimer * 0.08;
      this.animalSimTimer = 0;
      const isNightNow = nextTime >= 20.5 || nextTime < 6.0;
      const stepped = stepAnimalsSimulation(
        this.saveRef.pets.map((p) => {
          const live = this.animalMgr.pets.find((a) => a.id === p.id);
          return live
            ? {
                ...p,
                position: [
                  Math.round(live.position.x * 100) / 100,
                  Math.round(live.position.y * 100) / 100,
                  Math.round(live.position.z * 100) / 100,
                ],
                yaw: live.yaw,
              }
            : p;
        }),
        this.saveRef.farmAnimals.map((f) => {
          const live = this.animalMgr.farmAnimals.find((a) => a.id === f.id);
          return live
            ? {
                ...f,
                position: [
                  Math.round(live.position.x * 100) / 100,
                  Math.round(live.position.y * 100) / 100,
                  Math.round(live.position.z * 100) / 100,
                ],
                yaw: live.yaw,
              }
            : f;
        }),
        this.saveRef.farm,
        stepHours,
        this.saveRef.dayCount,
        isNightNow,
        envInfo.ambientTempC,
      );
      this.saveRef.pets = stepped.pets;
      this.saveRef.farmAnimals = stepped.farmAnimals;
      this.saveRef.farm = stepped.farm;
      this.callbacks.onSyncAnimalsRuntime(stepped.pets, stepped.farmAnimals, stepped.farm);
    }

    this.creatureMgr.update(
      dt,
      this.elapsed,
      this.playerPos,
      (species) => this.callbacks.onDiscoverCreature(species),
      (dmg, src) => {
        if (this.hurtCooldown <= 0) {
          this.hurtCooldown = 1.1;
          this.camShake = 0.25;
          const armorDef = getEquipmentBonuses(this.saveRef.equipment).defense;
          const finalDmg = Math.max(2, Math.round(dmg * (100 / (100 + armorDef * 2.5))));
          this.callbacks.onPlayerHurt(finalDmg, src);
        }
      },
      this.forageSpots,
      (_species, pos) => {
        if (this.roarCooldown <= 0 && pos.distanceTo(this.playerPos) < 22) {
          this.roarCooldown = 1.6;
          soundEngine.playBeastRoar();
        }
      },
    );

    const swimmerInDeepWater = !this.playerInsideHouse && !this.inGreenhouse && isWaterAt(this.playerPos.x, this.playerPos.z).depth > 0.28;
    this.aquaticMgr.update(
      dt,
      this.elapsed,
      this.playerPos,
      swimmerInDeepWater,
      (species) => this.callbacks.onDiscoverCreature(species),
      (dmg, src) => {
        if (this.hurtCooldown <= 0) {
          this.hurtCooldown = 1.1;
          this.camShake = 0.3;
          soundEngine.playFishSplash();
          const armorDef = getEquipmentBonuses(this.saveRef.equipment).defense;
          const finalDmg = Math.max(3, Math.round(dmg * (100 / (100 + armorDef * 2.5))));
          this.callbacks.onPlayerHurt(finalDmg, src);
        }
      },
      (pos) => {
        if (this.roarCooldown <= 0 && pos.distanceTo(this.playerPos) < 24) {
          this.roarCooldown = 1.6;
          soundEngine.playBeastRoar();
          this.spawnHitRing(pos.x, WATER_LEVEL + 0.05, pos.z, 0xf87171);
        }
      },
    );

    // Respawn harvested nodes
    for (const node of this.world.nodes) {
      if (node.hp <= 0 && node.respawnTimer > 0) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.hp = node.maxHp;
          node.mesh.visible = true;
        }
      }
    }

    // Survival step & throttled sync
    this.survivalSyncTimer += dt;
    const maxStam = getPlayerEffectiveMaxStamina(this.saveRef);
    const hasLantern = this.saveRef.equipment.secondaryHand?.itemId === 'field_lantern';
    const nextSurv = stepSurvivalStats(
      { ...this.saveRef.survival, maxStamina: maxStam },
      dt,
      isSprinting,
      envInfo.ambientTempC,
      this.playerPos,
      this.saveRef.buildings,
      bonuses.insulation,
      hasLantern,
      nextWeatherState.rainIntensity,
      nextWeatherState.windStrength,
      this.playerInsideHouse,
      this.inGreenhouse,
    );
    if (this.playerPose === 'sitting') {
      nextSurv.rest = Math.min(100, nextSurv.rest + dt * 1.4);
      nextSurv.stamina = Math.min(nextSurv.maxStamina, nextSurv.stamina + dt * 10);
    } else if (this.playerPose === 'sleeping') {
      nextSurv.rest = Math.min(100, nextSurv.rest + dt * 3.5);
      nextSurv.health = Math.min(nextSurv.maxHealth, nextSurv.health + dt * 1.5);
    }

    this.saveRef.survival = nextSurv;
    this.saveRef.worldTime = nextTime;
    this.saveRef.weather = effectiveWeather;
    this.saveRef.weatherState = nextWeatherState;

    if (this.survivalSyncTimer >= 0.35) {
      this.survivalSyncTimer = 0;
      const rolled = this.pendingDayRollover;
      this.pendingDayRollover = false;
      this.callbacks.onSurvivalTick(
        nextSurv,
        nextTime,
        nextWeatherState,
        this.saveRef.seasonState,
        effectiveWeather,
        this.saveRef.gardenPlots.map((p) => ({ ...p })),
        rolled,
      );
      this.callbacks.onSyncPartnerRuntime(
        [
          Math.round(this.partnerMgr.position.x * 100) / 100,
          Math.round(this.partnerMgr.position.y * 100) / 100,
          Math.round(this.partnerMgr.position.z * 100) / 100,
        ],
        this.partnerMgr.yaw,
        this.partnerMgr.insideHouse,
        this.partnerMgr.mode,
        this.partnerMgr.currentActivity,
      );
    }

    // Update in-world 3D Interaction Target Highlight Ring
    const nearestTarget = this.findNearestInteraction();
    this.updateTargetRing(nearestTarget);

    // HUD throttled update (~10 Hz)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.1) {
      this.hudEmitTimer = 0;
      this.callbacks.onHudUpdate({
        x: Math.round(this.playerPos.x),
        y: Math.round(this.playerPos.y),
        z: Math.round(this.playerPos.z),
        yaw: this.playerYaw,
        camYaw: this.camYaw,
        regionName: this.playerInsideHouse
          ? this.saveRef.home.name
          : activeRegion
            ? activeRegion.name
            : 'Green Valley Trail',
        regionId: activeRegion ? activeRegion.id : null,
        periodLabel: envInfo.periodLabel,
        worldTime: nextTime,
        weather: nextWeatherState.current,
        effectiveWeather: this.currentEffectiveWeather,
        season: this.saveRef.seasonState.season,
        dayOfSeason: this.saveRef.seasonState.dayOfSeason,
        daysPerSeason: this.saveRef.seasonState.daysPerSeason,
        year: this.saveRef.seasonState.year,
        rainIntensity: nextWeatherState.rainIntensity,
        windKmh: Math.round(nextWeatherState.windStrength * 45),
        wetness: Math.round(nextSurv.wetness ?? 0),
        lightningFlash: Math.max(this.lightningFlash, envInfo.lightningIntensity),
        ambientTempC: Math.round(envInfo.ambientTempC),
        interactTarget: nearestTarget,
        buildPreviewValid: this.buildValid,
        buildPreviewReason: this.buildReason,
        pointerLocked: document.pointerLockElement === this.renderer.domElement,
        playerPose: this.playerPose,
        playerInsideHouse: this.playerInsideHouse,
        partnerActivity: this.partnerMgr.currentActivity,
        partnerMode: this.partnerMgr.mode,
        partnerInsideHouse: this.partnerMgr.insideHouse,
        onFire: this.burnTimer > 0,
        burnSeconds: Math.ceil(this.burnTimer),
        inWater: this.wasInWater || this.isSwimming,
        inGreenhouse: this.inGreenhouse,
      });
    }
  }

  private getSurfaceKindAt(x: number, z: number, y: number): FootstepSurface {
    if (this.playerInsideHouse || this.inGreenhouse) return 'wood';
    const onBridge = x >= 21.4 && x <= 34.4 && Math.abs(z - 24) <= 1.35;
    if (onBridge) return 'wood';
    const w = isWaterAt(x, z);
    if (w.inWater && y < WATER_LEVEL + 0.32) {
      return 'water';
    }
    const inPlaza = Math.hypot(x - 14, z + 8) < 7.6;
    const inRuins = Math.hypot(x + 58, z - 56) < 8.8;
    const inLab = Math.hypot(x - 56, z + 54) < 5.5;
    if (inPlaza || inRuins || inLab || groundSlopeAt(x, z) > 0.52 || y > 10.2) {
      return 'stone';
    }
    return 'grass';
  }

  private updateTargetRing(target: WorldInteractionTarget | null): void {
    if (!target || this.activeBuildType || this.activeSeq) {
      this.targetRingMesh.visible = false;
      return;
    }

    let tx: number | null = null;
    let ty = 0;
    let tz: number | null = null;
    let ringColor = 0xfbbf24;

    if (target.kind === 'house_door') {
      tx = HOME_BOUNDS.doorX;
      tz = HOME_BOUNDS.doorZ;
      ty = HOME_BOUNDS.floorY + 0.04;
    } else if (target.kind === 'bed') {
      tx = HOME_BOUNDS.bedPos.x;
      tz = HOME_BOUNDS.bedPos.z;
      ty = HOME_BOUNDS.floorY + 0.04;
    } else if (target.kind === 'sofa') {
      tx = HOME_BOUNDS.sofaCenterPos.x;
      tz = HOME_BOUNDS.sofaCenterPos.z;
      ty = HOME_BOUNDS.floorY + 0.04;
    } else if (target.kind === 'dining_table') {
      tx = HOME_BOUNDS.diningCenterPos.x;
      tz = HOME_BOUNDS.diningCenterPos.z;
      ty = HOME_BOUNDS.floorY + 0.04;
    } else if (target.kind === 'partner') {
      tx = this.partnerMgr.position.x;
      tz = this.partnerMgr.position.z;
      ty = this.partnerMgr.position.y + 0.04;
      ringColor = 0xf472b6;
    } else if (target.kind === 'child') {
      const ch = this.childMgr.children.find((c) => c.id === target.id);
      if (ch) {
        tx = ch.position.x;
        tz = ch.position.z;
        ty = ch.position.y + 0.04;
        ringColor = ch.data.mischiefReason ? 0xf43f5e : 0xfbbf24;
      }
    } else if (target.kind === 'pet') {
      const pet = this.animalMgr.pets.find((p) => p.id === target.id);
      if (pet) {
        tx = pet.position.x;
        tz = pet.position.z;
        ty = pet.position.y + 0.04;
        ringColor = 0x34d399;
      }
    } else if (target.kind === 'farm_animal') {
      const fa = this.animalMgr.farmAnimals.find((a) => a.id === target.id);
      if (fa) {
        tx = fa.position.x;
        tz = fa.position.z;
        ty = fa.position.y + 0.04;
        ringColor = 0x34d399;
      }
    } else if (target.kind === 'farm_trough') {
      tx = FARM_BOUNDS.feedTroughPos.x;
      tz = FARM_BOUNDS.feedTroughPos.z;
      ty = groundHeightAt(tx, tz) + 0.05;
      ringColor = 0x34d399;
    } else if (target.kind === 'farm_storage') {
      tx = FARM_BOUNDS.farmStoragePos.x;
      tz = FARM_BOUNDS.farmStoragePos.z;
      ty = groundHeightAt(tx, tz) + 0.05;
    } else if (target.kind === 'garden_plot') {
      const plot = this.saveRef.gardenPlots.find((p) => p.id === target.id);
      if (plot) {
        tx = plot.position[0];
        tz = plot.position[2];
        ty = groundHeightAt(tx, tz) + 0.06;
        ringColor = 0x4ade80;
      }
    } else if (target.kind === 'npc') {
      const npc = this.npcMgr.npcs.find((n) => n.def.id === target.id);
      if (npc) {
        tx = npc.position.x;
        tz = npc.position.z;
        ty = npc.position.y + 0.04;
      }
    } else if (target.kind === 'bench') {
      const bench = this.world.benches.find((b) => b.id === target.id);
      if (bench) {
        tx = bench.position.x;
        tz = bench.position.z;
        ty = bench.position.y + 0.04;
      }
    } else if (target.kind === 'building') {
      const b = this.saveRef.buildings.find((x) => x.id === target.id);
      if (b) {
        tx = b.position[0];
        tz = b.position[2];
        ty = groundHeightAt(tx, tz) + 0.05;
        ringColor = 0x2dd4bf;
      }
    } else if (target.kind === 'lore') {
      const lore = LORE_POINTS.find((l) => l.id === target.id);
      if (lore) {
        tx = lore.position[0];
        tz = lore.position[1];
        ty = groundHeightAt(tx, tz) + 0.05;
        ringColor = 0xc084fc;
      }
    } else if (target.kind === 'fish_catch') {
      const f = this.aquaticMgr.entities.find((e) => e.id === target.id);
      if (f) {
        tx = f.position.x;
        tz = f.position.z;
        ty = WATER_LEVEL + 0.05;
        ringColor = 0x38bdf8;
      }
    } else if (target.kind === 'node') {
      const node = this.world.nodes.find((n) => n.id === target.id);
      if (node) {
        tx = node.position.x;
        tz = node.position.z;
        ty = node.position.y + 0.06;
        ringColor = node.kind === 'crystal' ? 0x38bdf8 : 0x4ade80;
      }
    }

    if (tx === null || tz === null) {
      this.targetRingMesh.visible = false;
      return;
    }

    this.targetRingMesh.visible = true;
    this.targetRingMesh.position.set(tx, ty, tz);
    const pulse = 1 + Math.sin(this.elapsed * 4.8) * 0.08;
    this.targetRingMesh.scale.setScalar(pulse);
    this.targetRingMesh.rotation.y = this.elapsed * 0.7;
    this.targetRingMat.color.setHex(ringColor);
  }

  private stepActiveSequence(dt: number): void {
    const seq = this.activeSeq;
    if (!seq) return;
    seq.timer += dt;

    if (seq.kind === 'enter_house' || seq.kind === 'exit_house') {
      const entering = seq.kind === 'enter_house';
      const target = entering ? HOME_BOUNDS.insideEntryPos : HOME_BOUNDS.outsideEntryPos;
      const dx = target.x - this.playerPos.x;
      const dz = target.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.16 && seq.timer < 1.35) {
        this.currentSpeed = 3.2;
        const step = Math.min(dist, this.currentSpeed * dt);
        const nx = this.playerPos.x + (dx / dist) * step;
        const nz = this.playerPos.z + (dz / dist) * step;
        const ny = isPointInsideHomestead(nx, nz) ? HOME_BOUNDS.floorY : groundHeightAt(nx, nz);
        this.playerPos.set(nx, ny, nz);
        this.playerYaw = Math.atan2(dx, dz);
        this.physics?.setPlayerPosition(nx, ny + 0.91, nz);
      } else {
        this.currentSpeed = 0;
        this.playerPos.copy(target);
        this.physics?.setPlayerPosition(target.x, target.y + 0.91, target.z);
        this.playerInsideHouse = entering;
        this.doorOpen = false;
        soundEngine.playDoorOpen(false);
        this.callbacks.onSyncHomeInside(entering, false);
        this.activeSeq = null;
      }
      return;
    }

    if (seq.kind === 'sleep_walk') {
      const target = HOME_BOUNDS.bedStandPos;
      const dx = target.x - this.playerPos.x;
      const dz = target.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.18 && seq.timer < 2.2) {
        this.currentSpeed = 3.0;
        const step = Math.min(dist, this.currentSpeed * dt);
        this.playerPos.set(
          this.playerPos.x + (dx / dist) * step,
          HOME_BOUNDS.floorY,
          this.playerPos.z + (dz / dist) * step,
        );
        this.playerYaw = Math.atan2(dx, dz);
      } else {
        this.currentSpeed = 0;
        seq.kind = 'sleep_lie';
        seq.timer = 0;
        soundEngine.playSleepLullaby();
        this.setPlayerPose('sleeping');
        if (this.partnerMgr.mode === 'sleeping') {
          this.partnerMgr.snapToSleepInBed();
        }
      }
      return;
    }

    if (seq.kind === 'sleep_lie') {
      this.currentSpeed = 0;
      this.playerPos.lerp(HOME_BOUNDS.playerSleepPos, Math.min(1, dt * 6));
      this.playerYaw = 0;
      this.camYaw = THREE.MathUtils.lerp(this.camYaw, Math.PI * 0.34, dt * 3);
      this.camPitch = THREE.MathUtils.lerp(this.camPitch, 0.3, dt * 3);
      if (seq.timer >= 1.15) {
        seq.kind = 'sleep_fade';
        seq.timer = 0;
      }
      return;
    }

    if (seq.kind === 'sleep_fade') {
      this.currentSpeed = 0;
      this.playerPos.copy(HOME_BOUNDS.playerSleepPos);
      this.playerYaw = 0;
      const fadeIn = Math.min(1, seq.timer / 0.85);
      const fadeOut = seq.timer > 1.35 ? Math.max(0, 1 - (seq.timer - 1.35) / 0.85) : 1;
      const opacity = seq.timer <= 1.35 ? fadeIn : fadeOut;
      const wakeTime = seq.targetWakeTime ?? 7;
      const h = Math.floor(wakeTime);
      const m = Math.floor((wakeTime % 1) * 60);
      this.callbacks.onSleepFade(
        opacity,
        `Resting until ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}...`,
      );

      if (seq.timer >= 1.0 && !seq.sleepApplied) {
        seq.sleepApplied = true;
        this.callbacks.onCompleteSleep(
          wakeTime,
          seq.dayDelta ?? 0,
          seq.restGain ?? 92,
        );
        soundEngine.setTimeOfDay(wakeTime);
        soundEngine.playMorningWake(wakeTime);
      }

      if (seq.timer >= 2.2) {
        this.callbacks.onSleepFade(0, '');
        seq.kind = 'sleep_wake';
        seq.timer = 0;
        this.setPlayerPose('standing');
        if (this.partnerMgr.mode === 'sleeping') {
          this.partnerMgr.setPersistentMode('routine', 'Waking Up Refreshed');
        }
      }
      return;
    }

    if (seq.kind === 'sleep_wake') {
      this.currentSpeed = 0;
      this.playerPos.lerp(HOME_BOUNDS.bedStandPos, Math.min(1, dt * 5));
      if (seq.timer >= 0.75) {
        this.playerPos.copy(HOME_BOUNDS.bedStandPos);
        this.physics?.setPlayerPosition(
          this.playerPos.x,
          this.playerPos.y + 0.91,
          this.playerPos.z,
        );
        this.activeSeq = null;
      }
      return;
    }

    if (seq.kind === 'partner_hug') {
      this.currentSpeed = 0;
      const dx = this.partnerMgr.position.x - this.playerPos.x;
      const dz = this.partnerMgr.position.z - this.playerPos.z;
      this.playerYaw = Math.atan2(dx, dz);
      this.playerRig.leftArmPivot.rotation.x = THREE.MathUtils.damp(
        this.playerRig.leftArmPivot.rotation.x,
        -1.05,
        10,
        dt,
      );
      this.playerRig.rightArmPivot.rotation.x = THREE.MathUtils.damp(
        this.playerRig.rightArmPivot.rotation.x,
        -1.05,
        10,
        dt,
      );
      if (seq.timer >= 2.2) {
        this.activeSeq = null;
      }
      return;
    }

    if (seq.kind === 'partner_dance') {
      this.currentSpeed = 0;
      this.playerYaw += dt * 1.9;
      this.playerRig.leftArmPivot.rotation.x = -0.85 + Math.sin(this.elapsed * 3.5) * 0.35;
      this.playerRig.rightArmPivot.rotation.x = -0.85 - Math.sin(this.elapsed * 3.5) * 0.35;
      if (seq.timer >= 3.2) {
        this.activeSeq = null;
      }
    }
  }

  private animateWorldProps(_dt: number, _temp: number): void {
    // Subtle water ripple & waterfall shimmer + campfire flames + rotating station crystals
    this.world.waterMesh.position.y = WATER_LEVEL + Math.sin(this.elapsed * 1.4) * 0.04;
    this.world.riverMesh.position.y = WATER_LEVEL + Math.sin(this.elapsed * 1.7 + 0.8) * 0.035;
    const wfMat = this.world.waterfallMesh.material as THREE.MeshStandardMaterial;
    wfMat.opacity = 0.65 + Math.sin(this.elapsed * 6) * 0.08;

    for (const group of this.buildingMeshes.values()) {
      const flame = group.getObjectByName('campfire_flame');
      if (flame) {
        flame.scale.set(
          1 + Math.sin(this.elapsed * 14) * 0.12,
          1 + Math.cos(this.elapsed * 18) * 0.18,
          1 + Math.sin(this.elapsed * 14) * 0.12,
        );
      }
      const crystal = group.getObjectByName('station_crystal');
      if (crystal) {
        crystal.rotation.y = this.elapsed * 1.1;
      }
    }
  }

  private stepProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.kind !== 'plasma') {
        p.vel.y -= 9.5 * dt;
      }
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let hit = false;
      for (const c of this.creatureMgr.creatures) {
        if (c.state === 'dead') continue;
        const cPos = _pPos.copy(c.position).setY(c.position.y + 0.9);
        if (cPos.distanceTo(p.pos) < 1.35) {
          this.hitCreature(c, p.damage, p.vel.clone().setY(0).normalize());
          hit = true;
          break;
        }
      }

      if (!hit) {
        for (const a of this.aquaticMgr.entities) {
          if (a.state === 'dead') continue;
          const aPos = _pPos.copy(a.position).setY(a.position.y + 0.35);
          if (aPos.distanceTo(p.pos) < 1.35) {
            this.hitAquatic(a, p.damage, p.vel.clone().setY(0).normalize());
            hit = true;
            break;
          }
        }
      }

      if (!hit) {
        for (const node of this.world.nodes) {
          if (node.hp <= 0) continue;
          const nPos = _pPos.copy(node.position).setY(node.position.y + 1.0);
          if (nPos.distanceTo(p.pos) < node.colliderRadius + 0.7) {
            this.hitHarvestNode(node, this.saveRef.equipment.mainHand);
            hit = true;
            break;
          }
        }
      }

      if (hit || p.life <= 0 || p.pos.y <= groundHeightAt(p.pos.x, p.pos.z)) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private stepParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 12 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.hitRings.length - 1; i >= 0; i--) {
      const r = this.hitRings[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(0.6 + t * 2.2);
      r.mat.opacity = (1 - t) * 0.8;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mat.dispose();
        this.hitRings.splice(i, 1);
      }
    }

    for (let i = this.nodeHitAnims.length - 1; i >= 0; i--) {
      const anim = this.nodeHitAnims[i];
      anim.timer -= dt;
      if (anim.timer <= 0 || anim.node.hp <= 0) {
        anim.node.mesh.rotation.z = 0;
        this.nodeHitAnims.splice(i, 1);
      } else {
        anim.node.mesh.rotation.z = Math.sin(anim.timer * 48) * 0.075 * (anim.timer / 0.28);
      }
    }
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer?.setSize(w, h);
      this.bloomPass?.resolution.set(w, h);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      soundEngine.unlock(this.saveRef.settings);

      if (e.code === 'Escape') {
        if (this.activeBuildType) {
          this.setBuildMode(null);
          return;
        }
        this.callbacks.onTogglePause();
        return;
      }

      if (this.titleMode) return;

      this.keys[e.code] = true;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.triggerJump();
      } else if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat) {
        this.triggerInteract();
      } else if (e.code === 'KeyR' && !e.repeat && this.activeBuildType) {
        this.rotateBuildPreview();
      } else if (e.code === 'KeyX' && !e.repeat && !this.paused) {
        this.dismantleNearestBuilding();
      } else if (e.code === 'KeyI' && !e.repeat) {
        this.callbacks.onHotkeyModal('inventory');
      } else if (e.code === 'KeyC' && !e.repeat) {
        this.callbacks.onHotkeyModal('craft');
      } else if (e.code === 'KeyB' && !e.repeat) {
        this.callbacks.onHotkeyModal('build');
      } else if (e.code === 'KeyM' && !e.repeat) {
        this.callbacks.onHotkeyModal('map');
      } else if (e.code === 'KeyJ' && !e.repeat) {
        this.callbacks.onHotkeyModal('journal');
      } else if (e.code === 'KeyK' && !e.repeat) {
        this.callbacks.onHotkeyModal('equipment');
      } else if (e.code === 'KeyP' && !e.repeat) {
        this.callbacks.onHotkeyModal('character');
      } else if (e.code === 'KeyL' && !e.repeat) {
        this.callbacks.onHotkeyModal('relationships');
      } else if (e.code === 'KeyH' && !e.repeat) {
        this.callbacks.onHotkeyModal('family');
      } else if (e.code === 'KeyN' && !e.repeat) {
        this.callbacks.onHotkeyModal('animals');
      } else if (e.code === 'KeyV' && !e.repeat) {
        this.callbacks.onHotkeyModal('weather');
      } else if (e.code === 'KeyG' && !e.repeat && !this.paused) {
        this.callbacks.onUseActiveHotbarItem?.();
      } else if (/^Digit[1-6]$/.test(e.code) && !e.repeat) {
        this.callbacks.onHotbarSlot(Number(e.code.replace('Digit', '')) - 1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    const onBlur = () => {
      this.keys = {};
      this.isDraggingCam = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (this.paused || this.titleMode) return;
      soundEngine.unlock(this.saveRef.settings);
      if (e.button === 0) {
        this.triggerPrimaryAction();
        this.isDraggingCam = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      } else if (e.button === 2) {
        this.isDraggingCam = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (this.paused || this.titleMode) return;
      const sens = 0.0042 * (this.saveRef.settings.cameraSensitivity || 1);
      if (document.pointerLockElement === canvas) {
        this.camYaw -= e.movementX * sens;
        this.camPitch = THREE.MathUtils.clamp(
          this.camPitch + e.movementY * sens,
          0.06,
          1.18,
        );
      } else if (this.isDraggingCam) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.camYaw -= dx * sens * 1.2;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * 1.2, 0.06, 1.18);
      }
    };

    const onMouseUp = () => {
      this.isDraggingCam = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (this.paused || this.titleMode) return;
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.005, 4.2, 15.5);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onTouchStart = (e: TouchEvent) => {
      soundEngine.unlock(this.saveRef.settings);
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.clientX >= window.innerWidth * 0.35 && this.touchCamId === null) {
          this.touchCamId = t.identifier;
          this.lastTouchX = t.clientX;
          this.lastTouchY = t.clientY;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const sens = 0.0055 * (this.saveRef.settings.cameraSensitivity || 1);
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.touchCamId) {
          const dx = t.clientX - this.lastTouchX;
          const dy = t.clientY - this.lastTouchY;
          this.lastTouchX = t.clientX;
          this.lastTouchY = t.clientY;
          this.camYaw -= dx * sens;
          this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, 0.06, 1.18);
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.touchCamId) {
          this.touchCamId = null;
        }
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd);

    this.cleanupEvents = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
    };
  }

  private cleanupEvents = () => {};

  public requestPointerLock(): void {
    this.renderer.domElement.requestPointerLock?.();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupEvents();
    this.physics?.dispose();
    this.env?.dispose();
    this.childMgr?.dispose();
    this.gardenMgr?.dispose();
    this.composer?.dispose();
    this.burstGeo.dispose();
    this.hitRingGeo.dispose();
    this.targetRingMesh?.geometry.dispose();
    this.targetRingMat.dispose();
    for (const mat of this.burstMats.values()) mat.dispose();
    this.burstMats.clear();
    for (const r of this.hitRings) {
      this.scene.remove(r.mesh);
      r.mat.dispose();
    }
    this.hitRings = [];
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    }
    this.projectiles = [];
    for (const d of this.world.disposables) d.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
