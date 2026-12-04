import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimalFarmModal, FarmModalTab } from './components/AnimalFarmModal';
import { BuildingModal } from './components/BuildingModal';
import { CharacterModal } from './components/CharacterModal';
import { CraftingModal } from './components/CraftingModal';
import { EquipmentModal } from './components/EquipmentModal';
import {
  ChildDisciplineAction,
  ChildNurtureAction,
  FamilyModal,
} from './components/FamilyModal';
import { GameHUD } from './components/GameHUD';
import { InventoryModal } from './components/InventoryModal';
import { JournalModal } from './components/JournalModal';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { PartnerModal } from './components/PartnerModal';
import { PauseModal } from './components/PauseModal';
import { RelationshipsModal } from './components/RelationshipsModal';
import { SeasonWeatherModal } from './components/SeasonWeatherModal';
import { SleepModal } from './components/SleepModal';
import { StorageModal } from './components/StorageModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import { soundEngine } from './game/audio/soundEngine';
import {
  ANIMAL_PRODUCT_SELL_VALUES,
  ANIMAL_SHOP_CATALOG,
  FARM_ANIMAL_CATALOG,
  PET_CATALOG,
} from './game/data/animals';
import { CROP_DEFINITIONS, CROP_LIST } from './game/data/crops';
import { BUILDINGS, ITEMS } from './game/data/items';
import { LORE_POINTS, REGIONS } from './game/data/locations';
import { computeRelationshipStage, getNpcInterestsLine, NPCS } from './game/data/npcs';
import { CREATURE_SPECIES, QUESTS } from './game/data/quests';
import { EngineHudSnapshot, TerraEngine } from './game/engine/TerraEngine';
import { authorityAdapter } from './game/multiplayer/syncArchitecture';
import { stepAnimalsSimulation } from './game/systems/animalSystem';
import {
  executeCraft,
  getRepairCost,
  getUpgradeCost,
} from './game/systems/craftingSystem';
import {
  addExistingInstanceToInventory,
  addItemToInventory,
  createUid,
  ensureInventorySize,
  getTotalSlots,
  removeItemsFromInventory,
  sortInventory,
  swapInventorySlots,
} from './game/systems/inventorySystem';
import {
  clearSavedGame,
  createInitialSaveData,
  hasSavedGame,
  loadSavedGame,
  saveGame,
  saveStandaloneSettings,
} from './game/systems/saveSystem';
import {
  applyXpAndLevel,
  computeFoodSurvivalEffects,
  evaluateQuests,
} from './game/systems/survivalSystem';
import {
  applyDayRolloverWeather,
  computeSeasonFromTotalDay,
  generateForecast,
  SEASON_CONFIGS,
} from './game/systems/weatherSystem';
import {
  ActiveCraftTask,
  BuildingType,
  CharacterGender,
  ChildGrowthStage,
  CraftingRecipe,
  CraftingStationType,
  CreatureSpeciesId,
  DomesticPet,
  EquipmentSlot,
  FamilyChildMember,
  FamilyPhotoRecord,
  FarmAnimal,
  FarmAnimalSpeciesId,
  GameSettings,
  GardenCropId,
  GardenPlotState,
  NotificationToast,
  PartnerActionKind,
  PartnerBehaviorMode,
  PetCommandKind,
  PetSpeciesId,
  PlacedBuilding,
  PlayerPose,
  RegionId,
  SleepPeriodOption,
  TerraSaveData,
} from './game/types/game';
import {
  createGreenhousePlotsForBuilding,
  harvestCropYield,
  stepGardenPlotsSimulation,
} from './game/world/garden';

type ActiveModal =
  | null
  | 'inventory'
  | 'craft'
  | 'build'
  | 'map'
  | 'journal'
  | 'equipment'
  | 'weapons'
  | 'character'
  | 'relationships'
  | 'family'
  | 'animals'
  | 'weather'
  | 'pause'
  | 'storage';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<TerraEngine | null>(null);

  const [save, setSave] = useState<TerraSaveData>(() => {
    return loadSavedGame() ?? createInitialSaveData();
  });
  const saveRef = useRef<TerraSaveData>(save);
  saveRef.current = save;

  const [inTitle, setInTitle] = useState(true);
  const [hasSaveFlag, setHasSaveFlag] = useState(() => hasSavedGame());
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [craftStation, setCraftStation] = useState<CraftingStationType>('pocket');
  const [activeStorageId, setActiveStorageId] = useState<string | null>(null);
  const [activeRestBuilding, setActiveRestBuilding] = useState<PlacedBuilding | null>(null);
  const [activeLoreId, setActiveLoreId] = useState<string | null>(null);
  const [activeNpcChat, setActiveNpcChat] = useState<{ id: string; activityLabel: string } | null>(null);
  const activeNpcChatRef = useRef<{ id: string; activityLabel: string } | null>(null);
  activeNpcChatRef.current = activeNpcChat;
  const [sleepModalOpen, setSleepModalOpen] = useState(false);
  const sleepModalOpenRef = useRef(false);
  sleepModalOpenRef.current = sleepModalOpen;
  const [sleepFade, setSleepFade] = useState<{ opacity: number; label: string }>({
    opacity: 0,
    label: '',
  });
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const partnerModalOpenRef = useRef(false);
  partnerModalOpenRef.current = partnerModalOpen;
  const [partnerLiveStatus, setPartnerLiveStatus] = useState<{
    activity: string;
    mode: PartnerBehaviorMode;
  }>({
    activity: save.family.partner.currentActivity,
    mode: save.family.partner.mode,
  });
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [playerPose, setPlayerPose] = useState<PlayerPose>('standing');
  const [animalModalContext, setAnimalModalContext] = useState<{
    tab: FarmModalTab;
    petId: string | null;
    farmId: string | null;
  }>({ tab: 'pets', petId: null, farmId: null });
  const [selectedGardenPlotId, setSelectedGardenPlotId] = useState<string | null>(null);
  const [activeBuildType, setActiveBuildType] = useState<BuildingType | null>(null);
  const [activeCraft, setActiveCraft] = useState<ActiveCraftTask | null>(null);
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [hud, setHud] = useState<EngineHudSnapshot>({
    x: -8,
    y: 2,
    z: 16,
    yaw: 0,
    camYaw: save.yaw,
    regionName: 'Green Forest',
    regionId: 'green_forest',
    periodLabel: 'Morning',
    worldTime: save.worldTime,
    weather: save.weather,
    effectiveWeather: save.weatherState.current,
    season: save.seasonState.season,
    dayOfSeason: save.seasonState.dayOfSeason,
    daysPerSeason: save.seasonState.daysPerSeason,
    year: save.seasonState.year,
    rainIntensity: save.weatherState.rainIntensity,
    windKmh: Math.round(save.weatherState.windStrength * 45),
    wetness: Math.round(save.survival.wetness ?? 0),
    lightningFlash: 0,
    ambientTempC: save.weatherState.ambientTempC,
    interactTarget: null,
    buildPreviewValid: true,
    buildPreviewReason: '',
    pointerLocked: false,
    playerPose: 'standing',
    playerInsideHouse: save.home.playerInside,
    partnerActivity: save.family.partner.currentActivity,
    partnerMode: save.family.partner.mode,
    partnerInsideHouse: save.family.partner.insideHouse,
    onFire: false,
    burnSeconds: 0,
    inWater: false,
    inGreenhouse: false,
  });

  const toastTimersRef = useRef<number[]>([]);
  const craftTimerRef = useRef<number | null>(null);
  const useActiveHotbarRef = useRef<() => void>(() => {});

  useEffect(() => {
    return () => {
      for (const tid of toastTimersRef.current) {
        window.clearTimeout(tid);
      }
      toastTimersRef.current = [];
      if (craftTimerRef.current !== null) {
        window.clearTimeout(craftTimerRef.current);
        craftTimerRef.current = null;
      }
    };
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      detail?: string,
      tone: NotificationToast['tone'] = 'info',
    ) => {
      const id = createUid('toast');
      setToasts((prev) => [...prev.slice(-4), { id, title, detail, tone, createdAt: Date.now() }]);
      const tid = window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        toastTimersRef.current = toastTimersRef.current.filter((x) => x !== tid);
      }, 3800);
      toastTimersRef.current.push(tid);
    },
    [],
  );

  const commitSave = useCallback(
    (updater: (prev: TerraSaveData) => TerraSaveData, persist = true) => {
      setSave((prev) => {
        let next = updater(prev);
        const evalRes = evaluateQuests(next);
        if (evalRes.newlyCompleted.length > 0) {
          next = {
            ...next,
            questProgress: {
              ...next.questProgress,
              completedIds: [
                ...next.questProgress.completedIds,
                ...evalRes.newlyCompleted,
              ],
            },
          };
          for (const qId of evalRes.newlyCompleted) {
            const q = QUESTS.find((x) => x.id === qId);
            if (q) {
              pushToast('Mission Complete', `${q.title} — Claim in Journal`, 'discovery');
              soundEngine.playDiscovery();
            }
          }
        }
        saveRef.current = next;
        engineRef.current?.updateSaveState(next);
        if (persist) {
          saveGame(next);
          setHasSaveFlag(true);
        }
        return next;
      });
    },
    [pushToast],
  );

  useEffect(() => {
    const checkTouch = () => {
      setIsTouchDevice(
        window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768,
      );
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  // Initialize isolated Three.js + Rapier engine once
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new TerraEngine(mountRef.current, saveRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onDiscoverRegion: (regionId: RegionId) => {
        const reg = REGIONS[regionId];
        soundEngine.playDiscovery();
        pushToast(`Discovered: ${reg.name}`, `${reg.subtitle} (+${reg.xpReward} XP)`, 'discovery');
        commitSave((prev) => {
          if (prev.discoveredLocations.includes(regionId)) return prev;
          const lvl = applyXpAndLevel(prev.xp, prev.level, reg.xpReward);
          return {
            ...prev,
            xp: lvl.xp,
            level: lvl.level,
            discoveredLocations: [...prev.discoveredLocations, regionId],
          };
        });
      },
      onDiscoverCreature: (species: CreatureSpeciesId) => {
        const info = CREATURE_SPECIES[species];
        commitSave((prev) => {
          const existing = prev.discoveredCreatures[species];
          if (existing) {
            if (Date.now() - existing.discoveredAt < 15000) return prev;
            return {
              ...prev,
              discoveredCreatures: {
                ...prev.discoveredCreatures,
                [species]: { ...existing, sightings: existing.sightings + 1 },
              },
            };
          }
          soundEngine.playDiscovery();
          pushToast(`Creature Logged: ${info.name}`, `${info.classification} added to Journal`, 'discovery');
          const lvl = applyXpAndLevel(prev.xp, prev.level, 35);
          return {
            ...prev,
            xp: lvl.xp,
            level: lvl.level,
            discoveredCreatures: {
              ...prev.discoveredCreatures,
              [species]: { speciesId: species, discoveredAt: Date.now(), sightings: 1 },
            },
          };
        });
      },
      onHarvestDrops: (drops, hasCrystal) => {
        commitSave((prev) => {
          const maxSlots = getTotalSlots(prev.equipment);
          let inv = prev.inventory;
          const summary: string[] = [];
          for (const d of drops) {
            const res = addItemToInventory(inv, d.itemId, d.quantity, maxSlots);
            inv = res.nextInventory;
            if (res.added > 0) summary.push(`+${res.added} ${ITEMS[d.itemId]?.name}`);
          }
          if (summary.length > 0) {
            pushToast('Resources Collected', summary.join(' · '), 'success');
          } else {
            pushToast('Backpack Full', 'Free up space or equip a Backpack.', 'warning');
          }
          const lvl = applyXpAndLevel(prev.xp, prev.level, 12);
          return {
            ...prev,
            xp: lvl.xp,
            level: lvl.level,
            inventory: inv,
            questProgress: {
              ...prev.questProgress,
              harvestedNodes: prev.questProgress.harvestedNodes + 1,
              discoveredRareCrystal: prev.questProgress.discoveredRareCrystal || hasCrystal,
            },
          };
        });
      },
      onUseWeaponDurability: (amount) => {
        commitSave((prev) => {
          const mh = prev.equipment.mainHand;
          if (!mh || mh.durability === undefined) return prev;
          const nextDur = Math.max(0, mh.durability - amount);
          if (nextDur === 0 && mh.durability > 0) {
            pushToast('Equipment Worn', `${ITEMS[mh.itemId]?.name} needs repair!`, 'warning');
          }
          return {
            ...prev,
            equipment: {
              ...prev.equipment,
              mainHand: { ...mh, durability: nextDur },
            },
          };
        }, false);
      },
      onPlayerHurt: (damage, source) => {
        commitSave((prev) => {
          const nextHp = prev.survival.health - damage;
          if (nextHp <= 0) {
            pushToast('Exhausted in the Wild', `Returned to Starter Camp from ${source}`, 'warning');
            engineRef.current?.syncPlayerSpawnFromSave({
              ...prev,
              position: [-8, 3, 16],
            });
            return {
              ...prev,
              position: [-8, 3, 16],
              survival: { ...prev.survival, health: 75, stamina: 100 },
            };
          }
          pushToast(`Hit by ${source}`, `-${damage} Health`, 'warning');
          return {
            ...prev,
            survival: { ...prev.survival, health: nextHp },
          };
        }, false);
      },
      onDrinkWater: () => {
        commitSave((prev) => ({
          ...prev,
          survival: {
            ...prev.survival,
            thirst: Math.min(100, prev.survival.thirst + 35),
          },
        }), false);
        pushToast('Hydrated', 'Drank fresh Crystal Lake water (+35 Thirst)', 'success');
      },
      onInteractBuilding: (b) => {
        const def = BUILDINGS[b.type];
        if (def.stationType) {
          setCraftStation(def.stationType);
          setActiveModal('craft');
          engineRef.current?.setPaused(true);
        } else if (b.type === 'storage_box') {
          setActiveStorageId(b.id);
          setActiveModal('storage');
          engineRef.current?.setPaused(true);
        } else if (def.allowsRest) {
          setActiveRestBuilding(b);
          engineRef.current?.setPaused(true);
        }
      },
      onInteractLore: (loreId) => {
        setActiveLoreId(loreId);
        engineRef.current?.setPaused(true);
      },
      onInteractNpc: (npcId, activityLabel) => {
        setActiveNpcChat({ id: npcId, activityLabel });
        engineRef.current?.setPaused(true);
      },
      onInteractPartner: (activityLabel, mode) => {
        setPartnerLiveStatus({ activity: activityLabel, mode });
        setPartnerModalOpen(true);
        engineRef.current?.setPaused(true);
      },
      onInteractChild: (childId) => {
        setSelectedChildId(childId);
        setActiveModal('family');
        engineRef.current?.setPaused(true);
      },
      onChildMischief: (childId, reason) => {
        commitSave((prev) => {
          const target = prev.family.children.find((c) => c.id === childId);
          if (!target || target.mischiefReason) return prev;
          pushToast(`${target.name} Needs Guidance`, reason, 'warning');
          return {
            ...prev,
            family: {
              ...prev.family,
              children: prev.family.children.map((c) =>
                c.id === childId
                  ? {
                      ...c,
                      mood: 'tired',
                      obedience: Math.max(25, (c.obedience ?? 82) - 5),
                      mischiefReason: reason,
                    }
                  : c,
              ),
            },
          };
        });
      },
      onClearChildTimeOut: (childId) => {
        commitSave((prev) => {
          const target = prev.family.children.find((c) => c.id === childId);
          if (!target || target.timeOutUntilTime == null) return prev;
          pushToast(
            'Time-Out Finished',
            `${target.name} calmed down and is ready to listen again.`,
            'success',
          );
          return {
            ...prev,
            family: {
              ...prev.family,
              children: prev.family.children.map((c) =>
                c.id === childId
                  ? {
                      ...c,
                      timeOutUntilTime: null,
                      mood: 'content',
                      obedience: Math.min(100, (c.obedience ?? 82) + 4),
                    }
                  : c,
              ),
            },
          };
        });
      },
      onInteractAnimal: (kind, id) => {
        setAnimalModalContext({
          tab: kind === 'pet' ? 'pets' : 'farm',
          petId: kind === 'pet' ? id : null,
          farmId: kind === 'farm_animal' ? id : null,
        });
        setActiveModal('animals');
        engineRef.current?.setPaused(true);
      },
      onInteractGardenPlot: (plotId) => {
        setSelectedGardenPlotId(plotId);
        setActiveModal('weather');
        engineRef.current?.setPaused(true);
      },
      onQuickPlantGardenPlot: (plotId, hotbarUid) => {
        const cur = saveRef.current;
        const plot = cur.gardenPlots.find((p) => p.id === plotId);
        const slotItem = cur.inventory.find((x) => x?.uid === hotbarUid);
        if (!plot || plot.cropId || plot.stormDamaged || !slotItem) return false;
        const itemDef = ITEMS[slotItem.itemId];
        const cropId = itemDef?.plantsCropId;
        if (!cropId) return false;
        const cropDef = CROP_DEFINITIONS[cropId];
        commitSave((prev) => {
          const rem = removeItemsFromInventory(prev.inventory, [{ itemId: slotItem.itemId, quantity: 1 }]);
          if (!rem.ok) return prev;
          return {
            ...prev,
            inventory: rem.nextInventory,
            gardenPlots: prev.gardenPlots.map((p) =>
              p.id === plotId
                ? {
                    ...p,
                    cropId,
                    growthProgress: 0,
                    stormDamaged: false,
                    plantedDay: prev.dayCount,
                  }
                : p,
            ),
          };
        });
        pushToast(
          plot.protectedByGreenhouse ? 'Planted in Greenhouse!' : 'Crop Planted!',
          `Sowed ${cropDef.name} directly from hotbar.`,
          'success',
        );
        return true;
      },
      onOpenFarmModal: (initialTab = 'farm') => {
        setAnimalModalContext({ tab: initialTab, petId: null, farmId: null });
        setActiveModal('animals');
        engineRef.current?.setPaused(true);
      },
      onSyncAnimalsRuntime: (pets, farmAnimals, farm) => {
        setSave((prev) => {
          const next = { ...prev, pets, farmAnimals, farm };
          saveRef.current = next;
          return next;
        });
      },
      onOpenSleepModal: () => {
        setSleepModalOpen(true);
        engineRef.current?.setPaused(true);
      },
      onSleepFade: (opacity, label) => {
        setSleepFade({ opacity, label });
      },
      onCompleteSleep: (wakeTime, dayDelta, restGain) => {
        commitSave((prev) => {
          const hpBoost = prev.home.bedQuality >= 3 ? 35 : prev.home.bedQuality === 2 ? 22 : 12;
          const sleptHours =
            dayDelta * 24 + wakeTime - prev.worldTime > 0
              ? dayDelta * 24 + wakeTime - prev.worldTime
              : 8;
          const nextDay = prev.dayCount + dayDelta;
          const roll =
            dayDelta > 0
              ? applyDayRolloverWeather(
                  prev.weatherState,
                  prev.dayCount,
                  nextDay,
                  prev.settings.daysPerSeason,
                )
              : {
                  seasonState: prev.seasonState,
                  weatherState: prev.weatherState,
                  seasonChanged: false,
                };
          if (roll.seasonChanged) {
            const sName = SEASON_CONFIGS[roll.seasonState.season].name;
            pushToast(`New Season: ${sName}`, SEASON_CONFIGS[roll.seasonState.season].tagline, 'discovery');
          }
          const nextPlots = prev.gardenPlots.map((p) => ({ ...p }));
          stepGardenPlotsSimulation(
            nextPlots,
            roll.weatherState,
            roll.seasonState,
            prev.buildings,
            Math.max(2, sleptHours),
          );
          const steppedAnimals = stepAnimalsSimulation(
            prev.pets,
            prev.farmAnimals,
            prev.farm,
            Math.max(2, sleptHours),
            nextDay,
            false,
            roll.weatherState.ambientTempC,
          );
          const STAGE_ORDER: ChildGrowthStage[] = [
            'baby',
            'toddler',
            'young_child',
            'older_child',
            'teenager',
          ];
          const daysPerStage = Math.max(1, prev.family.agingDaysPerStage || 4);
          const nextChildren =
            dayDelta > 0
              ? prev.family.children.map((child) => {
                  const nextAge = child.ageDays + dayDelta;
                  const targetStageIdx = Math.min(
                    STAGE_ORDER.length - 1,
                    Math.floor(nextAge / daysPerStage),
                  );
                  const curIdx = STAGE_ORDER.indexOf(child.stage);
                  const nextStage =
                    targetStageIdx > curIdx ? STAGE_ORDER[targetStageIdx] : child.stage;
                  if (nextStage !== child.stage) {
                    pushToast(
                      `Milestone! ${child.name} Grew Up`,
                      `${child.name} is now a ${nextStage.replace('_', ' ')}!`,
                      'discovery',
                    );
                  }
                  return {
                    ...child,
                    ageDays: nextAge,
                    stage: nextStage,
                    timeOutUntilTime: null,
                    needs: {
                      ...child.needs,
                      sleep: 100,
                      comfort: Math.min(100, child.needs.comfort + 20),
                    },
                  };
                })
              : prev.family.children;
          return {
            ...prev,
            worldTime: wakeTime,
            dayCount: nextDay,
            weather: roll.weatherState.current,
            weatherState: roll.weatherState,
            seasonState: roll.seasonState,
            gardenPlots: nextPlots,
            pets: steppedAnimals.pets,
            farmAnimals: steppedAnimals.farmAnimals,
            farm: steppedAnimals.farm,
            family: {
              ...prev.family,
              children: nextChildren,
            },
            survival: {
              ...prev.survival,
              rest: Math.max(prev.survival.rest, restGain),
              stamina: prev.survival.maxStamina,
              health: Math.min(prev.survival.maxHealth, prev.survival.health + hpBoost),
              temperature: 37.0,
              wetness: 0,
            },
          };
        });
        pushToast('Well Rested', `Woke up refreshed · Rest at ${restGain}%`, 'success');
      },
      onSyncHomeInside: (inside, doorOpen) => {
        commitSave((prev) => ({
          ...prev,
          home: {
            ...prev.home,
            playerInside: inside,
            doorOpen,
          },
        }));
      },
      onSyncPartnerRuntime: (pos, yaw, insideHouse, mode, currentActivity) => {
        setPartnerLiveStatus({ activity: currentActivity, mode });
        setSave((prev) => {
          const next: TerraSaveData = {
            ...prev,
            family: {
              ...prev.family,
              partner: {
                ...prev.family.partner,
                position: pos,
                yaw,
                insideHouse,
                mode,
                currentActivity,
              },
            },
          };
          saveRef.current = next;
          return next;
        });
      },
      onPoseChange: (pose) => {
        setPlayerPose(pose);
      },
      onTogglePause: () => {
        if (partnerModalOpenRef.current) {
          setPartnerModalOpen(false);
          engineRef.current?.setTalkingPartner(false);
          engineRef.current?.setPaused(false);
          return;
        }
        if (sleepModalOpenRef.current) {
          setSleepModalOpen(false);
          engineRef.current?.setPaused(false);
          return;
        }
        if (activeNpcChatRef.current) {
          setActiveNpcChat(null);
          engineRef.current?.setTalkingNpc(null);
          engineRef.current?.setPaused(false);
          return;
        }
        setActiveModal((cur) => {
          if (cur) {
            if (cur === 'family') {
              setSelectedChildId(null);
              engineRef.current?.setTalkingChild(null);
            }
            engineRef.current?.setPaused(false);
            return null;
          }
          engineRef.current?.setPaused(true);
          return 'pause';
        });
      },
      onHotkeyModal: (m) => {
        setActiveModal((cur) => {
          if (cur === m) {
            engineRef.current?.setPaused(false);
            return null;
          }
          if (m === 'craft') setCraftStation('pocket');
          if (m === 'animals') {
            setAnimalModalContext({ tab: 'pets', petId: null, farmId: null });
          }
          if (m === 'weather') {
            setSelectedGardenPlotId(null);
          }
          engineRef.current?.setPaused(true);
          return m;
        });
      },
      onHotbarSlot: (idx) => {
        handleSelectHotbar(idx);
      },
      onUseActiveHotbarItem: () => {
        useActiveHotbarRef.current();
      },
      onPlaceRequested: (type, pos, rotY) => {
        handlePlaceBuilding(type, pos, rotY);
      },
      onRemoveBuildingRequested: (bId) => {
        handleRemoveBuilding(bId);
      },
      onSurvivalTick: (
        nextSurvival,
        nextTime,
        nextWeatherState,
        nextSeasonState,
        effectiveWeather,
        gardenPlots,
        dayRollover,
      ) => {
        setSave((prev) => ({
          ...prev,
          survival: nextSurvival,
          worldTime: nextTime,
          weather: effectiveWeather,
          weatherState: nextWeatherState,
          seasonState: nextSeasonState,
          gardenPlots,
          dayCount: dayRollover ? prev.dayCount + 1 : prev.dayCount,
        }));
      },
      onToast: (title, detail, tone) => pushToast(title, detail, tone),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep engine pause synchronized with modal state
  useEffect(() => {
    const anyOverlay =
      inTitle ||
      activeModal !== null ||
      activeRestBuilding !== null ||
      activeLoreId !== null ||
      activeNpcChat !== null ||
      sleepModalOpen ||
      partnerModalOpen;
    engineRef.current?.setPaused(anyOverlay);
  }, [
    inTitle,
    activeModal,
    activeRestBuilding,
    activeLoreId,
    activeNpcChat,
    sleepModalOpen,
    partnerModalOpen,
  ]);

  const handleSelectHotbar = useCallback(
    (idx: number) => {
      commitSave((prev) => {
        const uid = prev.hotbar[idx];
        const next = { ...prev, activeHotbarIndex: idx };
        if (!uid) return next;
        if (prev.equipment.mainHand?.uid === uid) return next;

        const invIdx = prev.inventory.findIndex((x) => x?.uid === uid);
        if (invIdx === -1) return next;
        const item = prev.inventory[invIdx]!;
        const def = ITEMS[item.itemId];
        if (!def) return next;

        if (def.equipSlot === 'mainHand') {
          const inv = [...prev.inventory];
          inv[invIdx] = prev.equipment.mainHand;
          soundEngine.playUiClick();
          return {
            ...next,
            inventory: inv,
            equipment: { ...prev.equipment, mainHand: item },
          };
        }
        return next;
      }, false);
    },
    [commitSave],
  );

  const handleEquipInventoryIndex = (invIdx: number) => {
    commitSave((prev) => {
      const inst = prev.inventory[invIdx];
      if (!inst) return prev;
      const def = ITEMS[inst.itemId];
      if (!def?.equipSlot) return prev;

      const slot = def.equipSlot;
      const inv = [...prev.inventory];
      const previousEquipped = prev.equipment[slot];
      inv[invIdx] = previousEquipped;
      const nextEq = { ...prev.equipment, [slot]: inst };
      const resized = ensureInventorySize(inv, getTotalSlots(nextEq));
      soundEngine.playUiClick();
      pushToast('Equipped', def.name, 'info');
      return { ...prev, inventory: resized, equipment: nextEq };
    });
  };

  const handleUnequipSlot = (slot: EquipmentSlot) => {
    commitSave((prev) => {
      const cur = prev.equipment[slot];
      if (!cur) return prev;
      const nextEq = { ...prev.equipment, [slot]: null };
      const maxSlots = getTotalSlots(nextEq);
      const res = addExistingInstanceToInventory(prev.inventory, cur, maxSlots);
      if (!res.placed) {
        pushToast('Backpack Full', 'Cannot unequip without an open inventory slot.', 'warning');
        return prev;
      }
      soundEngine.playUiClick();
      return { ...prev, inventory: res.nextInventory, equipment: nextEq };
    });
  };

  const handleUseInventoryItem = (invIdx: number) => {
    const inst = saveRef.current.inventory[invIdx];
    if (!inst) return;
    const def = ITEMS[inst.itemId];
    if (!def) return;

    if (def.placeableBuilding) {
      setActiveBuildType(def.placeableBuilding);
      engineRef.current?.setBuildMode(def.placeableBuilding);
      setActiveModal(null);
      pushToast('Placement Mode', `Positioning ${def.name} (R to rotate, Click to place)`, 'info');
      return;
    }

    if (def.id === 'repair_kit') {
      const mh = saveRef.current.equipment.mainHand;
      if (!mh || mh.durability === undefined || mh.durability >= (mh.maxDurability ?? 100)) {
        pushToast('No Damage', 'Equip a worn weapon or tool in Main Hand to repair.', 'info');
        return;
      }
      commitSave((prev) => {
        const inv = [...prev.inventory];
        const cur = inv[invIdx];
        if (!cur) return prev;
        inv[invIdx] = cur.quantity > 1 ? { ...cur, quantity: cur.quantity - 1 } : null;
        const eqMh = prev.equipment.mainHand!;
        const maxD = eqMh.maxDurability ?? 100;
        const nextD = Math.min(maxD, (eqMh.durability ?? maxD) + (def.stats?.repairPower ?? 65));
        soundEngine.playCraftSuccess();
        pushToast('Gear Repaired', `${ITEMS[eqMh.itemId]?.name} durability ${nextD}/${maxD}`, 'success');
        return {
          ...prev,
          inventory: inv,
          equipment: { ...prev.equipment, mainHand: { ...eqMh, durability: nextD } },
        };
      });
      return;
    }

    if (def.category === 'food') {
      if (def.id === 'water_flask') {
        engineRef.current?.extinguishFire('flask');
      }
      commitSave((prev) => {
        const inv = [...prev.inventory];
        const cur = inv[invIdx];
        if (!cur) return prev;
        inv[invIdx] = cur.quantity > 1 ? { ...cur, quantity: cur.quantity - 1 } : null;
        const st = prev.survival;
        const fx = computeFoodSurvivalEffects(def, prev.seasonState.season);
        soundEngine.playCraftSuccess();
        pushToast(
          fx.bonusApplied ? `${def.name} (${fx.bonusLabel})` : 'Consumed',
          fx.bonusApplied ? 'Seasonal cooking bonus applied!' : def.name,
          fx.bonusApplied ? 'discovery' : 'success',
        );
        return {
          ...prev,
          inventory: inv,
          survival: {
            ...st,
            hunger: Math.min(100, st.hunger + fx.hungerRestore),
            thirst: Math.min(100, st.thirst + fx.thirstRestore),
            health: Math.min(st.maxHealth, st.health + fx.healthRestore),
            stamina: Math.min(st.maxStamina, st.stamina + fx.staminaRestore),
            rest: Math.min(100, st.rest + fx.restRestore),
            temperature: Math.max(35.8, Math.min(37.8, st.temperature + fx.tempRestore)),
          },
        };
      });
    }
  };

  const handleUseActiveHotbarItem = () => {
    const curSave = saveRef.current;
    const uid = curSave.hotbar[curSave.activeHotbarIndex];
    if (!uid) return;
    const invIdx = curSave.inventory.findIndex((x) => x?.uid === uid);
    if (invIdx !== -1) {
      handleUseInventoryItem(invIdx);
    }
  };
  useActiveHotbarRef.current = handleUseActiveHotbarItem;

  const handleStartCraft = (recipe: CraftingRecipe) => {
    if (activeCraft) return;
    const task: ActiveCraftTask = {
      recipeId: recipe.id,
      station: craftStation,
      startedAt: Date.now(),
      durationMs: Math.round(recipe.craftDurationSec * 1000),
    };
    setActiveCraft(task);
    soundEngine.playUiClick();

    if (craftTimerRef.current !== null) {
      window.clearTimeout(craftTimerRef.current);
    }
    craftTimerRef.current = window.setTimeout(() => {
      craftTimerRef.current = null;
      setActiveCraft(null);
      commitSave((prev) => {
        const maxSlots = getTotalSlots(prev.equipment);
        const res = executeCraft(
          recipe,
          prev.inventory,
          prev.unlockedRecipes,
          maxSlots,
          task.station,
          prev.seasonState.season,
        );
        if (!res.ok) {
          pushToast('Crafting Cancelled', res.reason ?? 'Missing materials', 'warning');
          return prev;
        }
        const outName = ITEMS[recipe.outputItemId]?.name ?? 'Item';
        soundEngine.playCraftSuccess();
        pushToast('Crafted Successfully', `${outName} x${recipe.outputQuantity}`, 'success');
        const lvl = applyXpAndLevel(prev.xp, prev.level, 25);
        return {
          ...prev,
          xp: lvl.xp,
          level: lvl.level,
          inventory: res.nextInventory,
          questProgress: {
            ...prev.questProgress,
            craftedCount: prev.questProgress.craftedCount + 1,
          },
        };
      });
    }, task.durationMs);
  };

  const handleUnlockResearch = (recipe: CraftingRecipe) => {
    const cost = recipe.researchCost ?? [];
    commitSave((prev) => {
      const rem = removeItemsFromInventory(prev.inventory, cost);
      if (!rem.ok) {
        pushToast('Insufficient Research Materials', 'Gather more crystals or shards.', 'warning');
        return prev;
      }
      soundEngine.playDiscovery();
      const outName = ITEMS[recipe.outputItemId]?.name ?? 'Schematic';
      pushToast('Schematic Unlocked', `${outName} is now craftable at Advanced Workbench!`, 'discovery');
      const lvl = applyXpAndLevel(prev.xp, prev.level, recipe.researchXpReward ?? 60);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: rem.nextInventory,
        unlockedRecipes: [...prev.unlockedRecipes, recipe.id],
      };
    });
  };

  const handleUpgradeItem = (
    location: 'inventory' | EquipmentSlot,
    key: number | EquipmentSlot,
  ) => {
    commitSave((prev) => {
      const inst =
        location === 'inventory'
          ? prev.inventory[key as number]
          : prev.equipment[key as EquipmentSlot];
      if (!inst) return prev;
      const curLv = inst.upgradeLevel ?? 1;
      if (curLv >= 5) return prev;

      const cost = getUpgradeCost(inst);
      const rem = removeItemsFromInventory(prev.inventory, cost);
      if (!rem.ok) {
        pushToast('Insufficient Materials', 'Need Iron Ore / Crystals to upgrade.', 'warning');
        return prev;
      }
      const nextLv = curLv + 1;
      const def = ITEMS[inst.itemId];
      const nextMaxDur = def?.maxDurability
        ? Math.round(def.maxDurability * (1 + (nextLv - 1) * 0.2))
        : inst.maxDurability;
      const upgraded = {
        ...inst,
        upgradeLevel: nextLv,
        maxDurability: nextMaxDur,
        durability: nextMaxDur,
      };

      soundEngine.playCraftSuccess();
      pushToast('Gear Upgraded', `${def?.name} reached Lv.${nextLv}`, 'success');

      const nextInv = [...rem.nextInventory];
      const nextEq = { ...prev.equipment };
      if (location === 'inventory') nextInv[key as number] = upgraded;
      else nextEq[key as EquipmentSlot] = upgraded;

      return {
        ...prev,
        inventory: nextInv,
        equipment: nextEq,
        questProgress: {
          ...prev.questProgress,
          upgradedCount: prev.questProgress.upgradedCount + 1,
        },
      };
    });
  };

  const handleRepairItem = (
    location: 'inventory' | EquipmentSlot,
    key: number | EquipmentSlot,
    useKit: boolean,
  ) => {
    commitSave((prev) => {
      const inst =
        location === 'inventory'
          ? prev.inventory[key as number]
          : prev.equipment[key as EquipmentSlot];
      if (!inst || inst.maxDurability === undefined) return prev;
      const cost = useKit ? [{ itemId: 'repair_kit', quantity: 1 }] : getRepairCost(inst);
      const rem = removeItemsFromInventory(prev.inventory, cost);
      if (!rem.ok) {
        pushToast('Cannot Repair', 'Missing repair materials or Repair Kit.', 'warning');
        return prev;
      }
      const repaired = { ...inst, durability: inst.maxDurability };
      const nextInv = [...rem.nextInventory];
      const nextEq = { ...prev.equipment };
      if (location === 'inventory') nextInv[key as number] = repaired;
      else nextEq[key as EquipmentSlot] = repaired;
      soundEngine.playCraftSuccess();
      pushToast('Repaired', `${ITEMS[inst.itemId]?.name} restored to 100%`, 'success');
      return { ...prev, inventory: nextInv, equipment: nextEq };
    });
  };

  const handlePlaceBuilding = (
    type: BuildingType,
    pos: [number, number, number],
    rotY: number,
  ) => {
    const def = BUILDINGS[type];
    commitSave((prev) => {
      // Check if player has a crafted building item OR raw resources
      const craftedItem = Object.values(ITEMS).find((it) => it.placeableBuilding === type);
      let nextInv = prev.inventory;
      if (craftedItem && prev.inventory.some((x) => x?.itemId === craftedItem.id)) {
        const rem = removeItemsFromInventory(prev.inventory, [{ itemId: craftedItem.id, quantity: 1 }]);
        nextInv = rem.nextInventory;
      } else {
        const rem = removeItemsFromInventory(prev.inventory, def.cost);
        if (!rem.ok) {
          pushToast('Missing Resources', `Cannot build ${def.name}.`, 'warning');
          return prev;
        }
        nextInv = rem.nextInventory;
      }

      const building: PlacedBuilding = {
        id: createUid('bld'),
        type,
        position: pos,
        rotationY: rotY,
        durability: def.maxDurability,
        maxDurability: def.maxDurability,
        ownerId: prev.playerId,
        accessMode: 'shared',
        storageItems: type === 'storage_box' ? Array(16).fill(null) : undefined,
        createdAt: Date.now(),
      };

      void authorityAdapter.dispatchIntent({
        type: 'PLACE_BUILDING',
        playerId: prev.playerId,
        building,
      });

      soundEngine.playBuildPlace();
      pushToast('Structure Built', `${def.name} placed in the Green Valley`, 'success');
      const lvl = applyXpAndLevel(prev.xp, prev.level, 30);

      setActiveBuildType(null);
      engineRef.current?.setBuildMode(null);

      const addedPlots: GardenPlotState[] =
        type === 'garden_plot'
          ? [
              ...prev.gardenPlots,
              {
                id: `plot_${building.id}`,
                position: pos,
                cropId: null,
                growthProgress: 0,
                soilMoisture: 60,
                wateredToday: false,
                protectedByGreenhouse: false,
                stormDamaged: false,
                plantedDay: null,
              },
            ]
          : type === 'greenhouse'
            ? [...prev.gardenPlots, ...createGreenhousePlotsForBuilding(building)]
            : prev.gardenPlots;

      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: nextInv,
        buildings: [...prev.buildings, building],
        gardenPlots: addedPlots,
        questProgress: {
          ...prev.questProgress,
          builtCount: prev.questProgress.builtCount + 1,
        },
      };
    });
  };

  const handleRemoveBuilding = (buildingId: string) => {
    commitSave((prev) => {
      const target = prev.buildings.find((b) => b.id === buildingId);
      if (!target) return prev;
      if (!authorityAdapter.canModifyBuilding(prev.playerId, target)) {
        pushToast('Access Denied', 'You do not own this structure.', 'warning');
        return prev;
      }
      const def = BUILDINGS[target.type];
      const maxSlots = getTotalSlots(prev.equipment);
      let nextInv = prev.inventory;
      for (const c of def.cost) {
        const refund = Math.max(1, Math.floor(c.quantity * 0.5));
        nextInv = addItemToInventory(nextInv, c.itemId, refund, maxSlots).nextInventory;
      }
      soundEngine.playUiClick();
      pushToast('Dismantled', `${def.name} removed (50% materials refunded)`, 'info');
      return {
        ...prev,
        inventory: nextInv,
        buildings: prev.buildings.filter((b) => b.id !== buildingId),
        gardenPlots:
          target.type === 'garden_plot'
            ? prev.gardenPlots.filter((p) => p.id !== `plot_${buildingId}`)
            : target.type === 'greenhouse'
              ? prev.gardenPlots.filter((p) => p.greenhouseId !== buildingId)
              : prev.gardenPlots,
      };
    });
  };

  const handleClaimQuest = (questId: string) => {
    const q = QUESTS.find((x) => x.id === questId);
    if (!q) return;
    commitSave((prev) => {
      if (prev.questProgress.claimedIds.includes(questId)) return prev;
      const maxSlots = getTotalSlots(prev.equipment);
      let inv = prev.inventory;
      for (const r of q.rewardItems ?? []) {
        inv = addItemToInventory(inv, r.itemId, r.quantity, maxSlots).nextInventory;
      }
      const nextUnlocked = new Set(prev.unlockedRecipes);
      for (const recId of q.unlockRecipes ?? []) nextUnlocked.add(recId);

      const lvl = applyXpAndLevel(prev.xp, prev.level, q.xpReward);
      soundEngine.playDiscovery();
      pushToast('Mission Reward Claimed', `+${q.xpReward} XP${lvl.leveledUp ? ` · Level ${lvl.level}!` : ''}`, 'discovery');
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: inv,
        unlockedRecipes: Array.from(nextUnlocked),
        questProgress: {
          ...prev.questProgress,
          claimedIds: [...prev.questProgress.claimedIds, questId],
        },
      };
    });
  };

  const handleUpdateSettings = (nextSettings: GameSettings) => {
    saveStandaloneSettings(nextSettings);
    soundEngine.applySettings(nextSettings);
    commitSave(
      (prev) => {
        const seasonLengthChanged = nextSettings.daysPerSeason !== prev.settings.daysPerSeason;
        const nextSeasonState = seasonLengthChanged
          ? computeSeasonFromTotalDay(prev.dayCount, nextSettings.daysPerSeason)
          : prev.seasonState;
        const nextWeatherState = seasonLengthChanged
          ? {
              ...prev.weatherState,
              forecast: generateForecast(
                nextSeasonState,
                prev.dayCount,
                prev.weatherState.current,
                7,
              ),
            }
          : prev.weatherState;
        return {
          ...prev,
          settings: nextSettings,
          seasonState: nextSeasonState,
          weatherState: nextWeatherState,
          survival: { ...prev.survival, enabled: nextSettings.survivalEnabled },
        };
      },
      false,
    );
  };

  const handleManualSave = () => {
    const tf = engineRef.current?.getPlayerTransform();
    const updated: TerraSaveData = {
      ...saveRef.current,
      position: tf?.position ?? saveRef.current.position,
      yaw: tf?.yaw ?? saveRef.current.yaw,
    };
    saveGame(updated);
    setSave(updated);
    setHasSaveFlag(true);
    soundEngine.playCraftSuccess();
    pushToast('Expedition Saved', 'All progress, inventory, and buildings stored.', 'success');
  };

  const handleNpcChat = (
    npcId: string,
    kind: 'casual' | 'work' | 'interests' | 'hangout',
  ): string => {
    const npc = NPCS.find((n) => n.id === npcId);
    if (!npc) return 'Hello!';
    const curState = saveRef.current.npcStates[npcId];
    const gain =
      kind === 'hangout' ? 10 : kind === 'interests' ? 6 : kind === 'casual' ? 5 : 3;
    const xpGain = kind === 'hangout' ? 25 : kind === 'interests' ? 20 : 15;
    let line = npc.greetings[0] ?? 'Nice seeing you!';

    if (kind === 'work') {
      line = npc.workLines[curState.talkCount % npc.workLines.length] ?? npc.greetings[0];
    } else if (kind === 'interests') {
      line = getNpcInterestsLine(npc, curState.talkCount);
    } else if (
      (curState.relationshipStage === 'partner' || curState.relationshipStage === 'spouse') &&
      npc.partnerLines.length > 0
    ) {
      line = npc.partnerLines[curState.talkCount % npc.partnerLines.length];
    } else if (curState.friendship >= 35 && npc.friendLines.length > 0) {
      line = npc.friendLines[curState.talkCount % npc.friendLines.length];
    } else {
      line = npc.greetings[curState.talkCount % npc.greetings.length];
    }

    soundEngine.playUiClick();
    commitSave((prev) => {
      const st = prev.npcStates[npcId];
      const nextFriend = Math.min(100, st.friendship + gain);
      const nextStage = computeRelationshipStage(nextFriend, st.relationshipStage, npc.canRomance);
      const memory =
        kind === 'hangout'
          ? `Day ${prev.dayCount}: Spent quality time together in Green Valley.`
          : kind === 'interests'
            ? `Day ${prev.dayCount}: Talked about ${npc.interests[curState.talkCount % npc.interests.length] ?? 'shared interests'}.`
            : nextStage !== st.relationshipStage
              ? `Day ${prev.dayCount}: Became ${nextStage.replace('_', ' ')}s.`
              : null;
      const lvl = applyXpAndLevel(prev.xp, prev.level, xpGain);
      if (nextStage !== st.relationshipStage) {
        pushToast('Bond Deepened', `${npc.name} is now your ${nextStage.replace('_', ' ')}!`, 'discovery');
      }
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        npcStates: {
          ...prev.npcStates,
          [npcId]: {
            ...st,
            friendship: nextFriend,
            relationshipStage: nextStage,
            mood: kind === 'hangout' || kind === 'interests' ? 'joyful' : 'content',
            talkCount: st.talkCount + 1,
            lastInteractionDay: prev.dayCount,
            memories: memory ? [...st.memories.slice(-7), memory] : st.memories,
          },
        },
      };
    });
    return line;
  };

  const handleGiveNpcGift = (npcId: string, slotIdx: number): string => {
    const npc = NPCS.find((n) => n.id === npcId);
    const inst = saveRef.current.inventory[slotIdx];
    if (!npc || !inst) return 'Thank you!';
    const def = ITEMS[inst.itemId];
    const isFav = npc.favoriteItems.includes(inst.itemId);
    const gain = isFav ? 18 : 7;

    soundEngine.playCraftSuccess();
    commitSave((prev) => {
      const curItem = prev.inventory[slotIdx];
      if (!curItem) return prev;
      const nextInv = [...prev.inventory];
      nextInv[slotIdx] =
        curItem.quantity > 1 ? { ...curItem, quantity: curItem.quantity - 1 } : null;

      const st = prev.npcStates[npcId];
      const nextFriend = Math.min(100, st.friendship + gain);
      const nextStage = computeRelationshipStage(nextFriend, st.relationshipStage, npc.canRomance);
      const lvl = applyXpAndLevel(prev.xp, prev.level, isFav ? 35 : 15);
      const memory = `Day ${prev.dayCount}: Gifted ${def?.name ?? 'a gift'}${isFav ? ' (loved it!)' : ''}.`;

      pushToast(
        isFav ? 'Favorite Gift!' : 'Gift Shared',
        `${npc.name} +${gain} Trust`,
        isFav ? 'discovery' : 'success',
      );

      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: nextInv,
        npcStates: {
          ...prev.npcStates,
          [npcId]: {
            ...st,
            friendship: nextFriend,
            relationshipStage: nextStage,
            mood: isFav ? 'joyful' : 'content',
            giftedCount: st.giftedCount + 1,
            lastInteractionDay: prev.dayCount,
            memories: [...st.memories.slice(-7), memory],
          },
        },
      };
    });

    return isFav
      ? `Oh! ${def?.name ?? 'This'} is my absolute favorite—thank you so much, ${saveRef.current.characterProfile.name}!`
      : `That’s very thoughtful of you! I’ll put this ${def?.name ?? 'gift'} to good use.`;
  };

  const handleAdvanceRelationship = (npcId: string, target: 'partner' | 'spouse'): string => {
    const npc = NPCS.find((n) => n.id === npcId);
    if (!npc) return '';
    soundEngine.playDiscovery();
    commitSave((prev) => {
      const st = prev.npcStates[npcId];
      const lvl = applyXpAndLevel(prev.xp, prev.level, target === 'spouse' ? 150 : 75);
      const memory =
        target === 'spouse'
          ? `Day ${prev.dayCount}: Celebrated marriage together in Green Valley.`
          : `Day ${prev.dayCount}: Became partners.`;
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        family:
          target === 'spouse'
            ? {
                ...prev.family,
                spouseNpcId: npcId,
                marriedDay: prev.dayCount,
              }
            : prev.family,
        npcStates: {
          ...prev.npcStates,
          [npcId]: {
            ...st,
            friendship: Math.min(100, st.friendship + 10),
            relationshipStage: target,
            mood: 'joyful',
            lastInteractionDay: prev.dayCount,
            memories: [...st.memories.slice(-7), memory],
          },
        },
      };
    });

    pushToast(
      target === 'spouse' ? 'Wedding Celebration!' : 'New Partnership!',
      target === 'spouse'
        ? `You and ${npc.name} are now married!`
        : `You and ${npc.name} are now partners!`,
      'discovery',
    );

    return target === 'spouse'
      ? `Yes! From this day on, let’s build our home and future in Green Valley together, ${saveRef.current.characterProfile.name}.`
      : `I feel the exact same way. Walking through Terra together makes every day brighter.`;
  };

  const handleUpgradeBed = () => {
    commitSave((prev) => {
      const q = prev.home.bedQuality || 2;
      if (q >= 3) return prev;
      const cost =
        q === 1
          ? { wood: 6, fiber: 4, credits: 35 }
          : { wood: 8, fiber: 6, credits: 60 };
      if (prev.credits < cost.credits) {
        pushToast('Insufficient Credits', `Need ${cost.credits} TC to upgrade bed.`, 'warning');
        return prev;
      }
      const rem = removeItemsFromInventory(prev.inventory, [
        { itemId: 'wood', quantity: cost.wood },
        { itemId: 'fiber', quantity: cost.fiber },
      ]);
      if (!rem.ok) {
        pushToast('Missing Materials', 'Gather Wood & Fiber to upgrade your bed.', 'warning');
        return prev;
      }
      const nextQ = q + 1;
      soundEngine.playCraftSuccess();
      pushToast(
        'Bed Upgraded!',
        nextQ >= 3 ? 'Luxury Cloud Bed installed (100% Rest)' : 'Cozy Timber Bed installed (94% Rest)',
        'discovery',
      );
      return {
        ...prev,
        credits: prev.credits - cost.credits,
        inventory: rem.nextInventory,
        home: {
          ...prev.home,
          bedQuality: nextQ,
        },
      };
    });
  };

  const handlePartnerAction = (kind: PartnerActionKind): string | void => {
    const p = saveRef.current.family.partner;
    const playerName = saveRef.current.characterProfile.name;

    const recordInteraction = (
      relGain: number,
      happyGain: number,
      memoryText: string | null,
      extraSurvival?: Partial<TerraSaveData['survival']>,
    ) => {
      commitSave((prev) => {
        const curP = prev.family.partner;
        const lvl = applyXpAndLevel(prev.xp, prev.level, 18);
        return {
          ...prev,
          xp: lvl.xp,
          level: lvl.level,
          survival: extraSurvival
            ? {
                ...prev.survival,
                hunger: Math.min(100, prev.survival.hunger + (extraSurvival.hunger ?? 0)),
                thirst: Math.min(100, prev.survival.thirst + (extraSurvival.thirst ?? 0)),
                rest: Math.min(100, prev.survival.rest + (extraSurvival.rest ?? 0)),
              }
            : prev.survival,
          family: {
            ...prev.family,
            partner: {
              ...curP,
              relationship: Math.min(100, curP.relationship + relGain),
              happiness: Math.min(100, curP.happiness + happyGain),
              mood: 'joyful',
              talkCount: curP.talkCount + 1,
              lastInteractionDay: prev.dayCount,
              memories: memoryText
                ? [...curP.memories.slice(-7), `Day ${prev.dayCount}: ${memoryText}`]
                : curP.memories,
            },
          },
        };
      });
    };

    if (kind === 'talk') {
      soundEngine.playUiClick();
      const talkLines = [
        `Our homestead feels warmer every day we spend in it, ${playerName}.`,
        `I spotted luminous finches near Crystal Lake earlier—let's stroll out there soon.`,
        `Whenever you head out into the valley, just whistle or reach out if you want company.`,
        `I tidied up the kitchen and set the lanterns bright for tonight.`,
        `Nothing beats quiet mornings at home with fresh berries and herbal tea, ${playerName}.`,
      ];
      recordInteraction(4, 5, null);
      return talkLines[p.talkCount % talkLines.length];
    }

    if (kind === 'hold_hands') {
      const nextMode: PartnerBehaviorMode =
        partnerLiveStatus.mode === 'hold_hands' ? 'routine' : 'hold_hands';
      engineRef.current?.triggerPartnerAction('hold_hands');
      setPartnerLiveStatus({
        mode: nextMode,
        activity: nextMode === 'hold_hands' ? 'Holding Hands Together' : 'Daily Routine',
      });
      if (nextMode === 'hold_hands') {
        recordInteraction(5, 6, 'Walked hand-in-hand across Green Valley.');
        pushToast('Holding Hands', `${p.name} is walking beside you.`, 'success');
        return `I’d love that. Lead the way, ${playerName}—I’ll stay right beside you.`;
      }
      return `Alright! I’ll follow my Homestead routine—call me anytime.`;
    }

    if (kind === 'toggle_follow') {
      const nextMode: PartnerBehaviorMode =
        partnerLiveStatus.mode === 'follow' ? 'routine' : 'follow';
      engineRef.current?.triggerPartnerAction('toggle_follow');
      setPartnerLiveStatus({
        mode: nextMode,
        activity: nextMode === 'follow' ? 'Exploring Together' : 'Daily Routine',
      });
      if (nextMode === 'follow') {
        recordInteraction(3, 4, null);
        pushToast('Exploring Together', `${p.name} is following along with you.`, 'info');
        return `Count me in! Let's explore Terra together, ${playerName}.`;
      }
      return `Heading back to my daily routine around the Homestead.`;
    }

    if (kind === 'go_home') {
      engineRef.current?.triggerPartnerAction('go_home');
      setPartnerLiveStatus({ mode: 'routine', activity: 'Daily Routine' });
      return `I’ll keep busy with the homestead schedule—see you inside!`;
    }

    // Live 3D scripted partner interactions: close modal cleanly & play in-world
    setPartnerModalOpen(false);
    engineRef.current?.setTalkingPartner(false);

    if (kind === 'hug') {
      recordInteraction(6, 8, 'Shared a warm hug.');
      pushToast('Warm Embrace', `${p.name} +6 Relationship · +8 Happiness`, 'success');
    } else if (kind === 'sit_together') {
      recordInteraction(5, 6, 'Relaxed together on the living room sofa.', { rest: 8 });
      pushToast('Cozy Moment', 'Seated together on the living room sofa.', 'success');
    } else if (kind === 'eat_together') {
      recordInteraction(6, 8, 'Shared a warm meal at the dining table.', {
        hunger: 35,
        thirst: 20,
      });
      pushToast('Shared Meal', '+35 Hunger · +20 Thirst · +6 Relationship', 'success');
    } else if (kind === 'dance') {
      recordInteraction(7, 10, 'Danced together in Green Valley.');
      pushToast('Dancing Together', `${p.name} +7 Relationship · +10 Happiness`, 'discovery');
    } else if (kind === 'watch_sunset') {
      recordInteraction(6, 8, 'Watched the sky together from the Homestead porch.');
      pushToast('Porch Vista', 'Watching the valley sky together.', 'success');
    } else if (kind === 'sleep_together') {
      recordInteraction(6, 8, 'Slept peacefully in the bedroom together.');
    }

    engineRef.current?.triggerPartnerAction(kind);
  };

  const handleGivePartnerGift = (slotIdx: number): string => {
    const p = saveRef.current.family.partner;
    const inst = saveRef.current.inventory[slotIdx];
    if (!inst) return 'Thank you!';
    const def = ITEMS[inst.itemId];
    const isFav = p.favoriteItems.includes(inst.itemId);
    const relGain = isFav ? 15 : 7;
    const happyGain = isFav ? 14 : 7;

    soundEngine.playHeartMoment();
    commitSave((prev) => {
      const curItem = prev.inventory[slotIdx];
      if (!curItem) return prev;
      const nextInv = [...prev.inventory];
      nextInv[slotIdx] =
        curItem.quantity > 1 ? { ...curItem, quantity: curItem.quantity - 1 } : null;
      const curP = prev.family.partner;
      const lvl = applyXpAndLevel(prev.xp, prev.level, isFav ? 35 : 15);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: nextInv,
        family: {
          ...prev.family,
          partner: {
            ...curP,
            relationship: Math.min(100, curP.relationship + relGain),
            happiness: Math.min(100, curP.happiness + happyGain),
            mood: 'joyful',
            lastInteractionDay: prev.dayCount,
            memories: [
              ...curP.memories.slice(-7),
              `Day ${prev.dayCount}: Gifted ${def?.name ?? 'a gift'}${isFav ? ' (loved it!)' : ''}.`,
            ],
          },
        },
      };
    });

    pushToast(
      isFav ? 'Favorite Gift!' : 'Thoughtful Gift',
      `${p.name} +${relGain} Relationship · +${happyGain} Happiness`,
      isFav ? 'discovery' : 'success',
    );

    return isFav
      ? `Oh, ${def?.name ?? 'this'} is my absolute favorite! Thank you so much, ${saveRef.current.characterProfile.name}.`
      : `Thank you for this ${def?.name ?? 'gift'}—you always know how to brighten my day.`;
  };

  // ============================================================
  // Happy Family, Children Lifecycle & Non-Violent Discipline
  // ============================================================

  const handleWelcomeChild = (
    name: string,
    gender: CharacterGender,
    startStage: 'baby' | 'toddler',
  ) => {
    soundEngine.playDiscovery();
    commitSave((prev) => {
      if (prev.family.children.length >= 4) {
        pushToast('Full Household', 'Green Valley Homestead already has 4 children.', 'info');
        return prev;
      }
      const cleanName = name.trim() || (gender === 'female' ? 'Lily' : 'Leo');
      const personalities = [
        'Curious & Cheerful',
        'Playful & Spirited',
        'Gentle & Observant',
        'Creative & Bright',
      ];
      const toys = ['Wooden Block Set', 'Plush Valley Fox', 'Painted Kite', 'Storybook'];
      const outfits = ['#D86C5D', '#4A9682', '#5C82B8', '#C68B3C'];
      const idx = prev.family.children.length;
      const daysPerStage = Math.max(1, prev.family.agingDaysPerStage || 4);
      const newChild: FamilyChildMember = {
        id: createUid('child'),
        name: cleanName,
        gender,
        stage: startStage,
        ageDays: startStage === 'toddler' ? daysPerStage : 0,
        skinTone: prev.characterProfile.skinTone,
        hairStyle: gender === 'female' ? 'curly_bob' : 'short_crop',
        hairColor: idx % 2 === 0 ? prev.characterProfile.hairColor : prev.family.partner.appearance.hairColor,
        outfitColor: outfits[idx % outfits.length],
        personality: personalities[idx % personalities.length],
        mood: 'joyful',
        needs: {
          hunger: 92,
          sleep: 95,
          comfort: 95,
          happiness: 94,
          attention: 92,
        },
        skills: {
          curiosity: startStage === 'toddler' ? 18 : 6,
          creativity: startStage === 'toddler' ? 16 : 5,
          kindness: 15,
        },
        favoriteToy: toys[idx % toys.length],
        carried: false,
        obedience: 86,
        mischiefReason: null,
        timeOutUntilTime: null,
        choresCompleted: 0,
      };
      const lvl = applyXpAndLevel(prev.xp, prev.level, 55);
      pushToast('New Family Member!', `${cleanName} has joined your Homestead (+55 XP)`, 'discovery');
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        family: {
          ...prev.family,
          children: [...prev.family.children, newChild],
          partner: {
            ...prev.family.partner,
            happiness: Math.min(100, prev.family.partner.happiness + 12),
            relationship: Math.min(100, prev.family.partner.relationship + 8),
            memories: [
              ...prev.family.partner.memories.slice(-7),
              `Day ${prev.dayCount}: Welcomed ${cleanName} into our home.`,
            ],
          },
        },
      };
    });
  };

  const handleNurtureChild = (childId: string, action: ChildNurtureAction): string => {
    const child = saveRef.current.family.children.find((c) => c.id === childId);
    if (!child) return '';
    soundEngine.playHeartMoment();

    commitSave((prev) => {
      const target = prev.family.children.find((c) => c.id === childId);
      if (!target) return prev;
      const needs = { ...target.needs };
      const skills = { ...target.skills };
      let obedience = target.obedience ?? 82;

      if (action === 'feed') {
        needs.hunger = Math.min(100, needs.hunger + 35);
        needs.comfort = Math.min(100, needs.comfort + 12);
        needs.happiness = Math.min(100, needs.happiness + 8);
      } else if (action === 'play') {
        needs.happiness = Math.min(100, needs.happiness + 22);
        needs.attention = Math.min(100, needs.attention + 25);
        needs.sleep = Math.max(15, needs.sleep - 6);
        skills.creativity = Math.min(100, skills.creativity + 6);
      } else if (action === 'praise') {
        needs.happiness = Math.min(100, needs.happiness + 18);
        needs.attention = Math.min(100, needs.attention + 18);
        needs.comfort = Math.min(100, needs.comfort + 15);
        obedience = Math.min(100, obedience + 6);
        skills.kindness = Math.min(100, skills.kindness + 5);
      } else if (action === 'teach') {
        needs.attention = Math.min(100, needs.attention + 20);
        skills.curiosity = Math.min(100, skills.curiosity + 8);
        skills.kindness = Math.min(100, skills.kindness + 4);
        obedience = Math.min(100, obedience + 5);
      }

      const lvl = applyXpAndLevel(prev.xp, prev.level, 16);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        family: {
          ...prev.family,
          partner: {
            ...prev.family.partner,
            happiness: Math.min(100, prev.family.partner.happiness + 3),
          },
          children: prev.family.children.map((c) =>
            c.id === childId
              ? {
                  ...c,
                  mood: 'joyful',
                  obedience,
                  needs,
                  skills,
                }
              : c,
          ),
        },
      };
    });

    if (action === 'feed') {
      pushToast('Meal Shared', `Fed ${child.name} a warm homestead meal.`, 'success');
      return `${child.name} enjoyed a healthy homestead meal (+35 Hunger, +12 Comfort).`;
    }
    if (action === 'play') {
      pushToast('Playtime!', `Played together with ${child.name}.`, 'success');
      return `You played games with ${child.name} (+22 Happiness, +6 Creativity).`;
    }
    if (action === 'praise') {
      pushToast('Encouragement', `Praised & hugged ${child.name}.`, 'success');
      return `${child.name} beamed at your warm hug & praise (+18 Happiness, +6 Listening).`;
    }
    pushToast('Story & Lesson', `Read and taught ${child.name} new things.`, 'success');
    return `Shared a lesson and story with ${child.name} (+8 Curiosity, +5 Listening).`;
  };

  const handleDisciplineChild = (childId: string, action: ChildDisciplineAction): string => {
    const child = saveRef.current.family.children.find((c) => c.id === childId);
    if (!child) return '';
    soundEngine.playUiClick();

    commitSave((prev) => {
      const target = prev.family.children.find((c) => c.id === childId);
      if (!target) return prev;
      let obedience = target.obedience ?? 82;
      let timeOutUntilTime = target.timeOutUntilTime ?? null;
      let choresCompleted = target.choresCompleted ?? 0;
      const needs = { ...target.needs };
      const skills = { ...target.skills };
      let mood = target.mood;

      if (action === 'time_out') {
        obedience = Math.min(100, obedience + 14);
        timeOutUntilTime = (prev.worldTime + 1.5) % 24;
        needs.happiness = Math.max(25, needs.happiness - 6);
        mood = 'tired';
      } else if (action === 'chores') {
        obedience = Math.min(100, obedience + 12);
        choresCompleted += 1;
        skills.kindness = Math.min(100, skills.kindness + 5);
        mood = 'content';
      } else if (action === 'gentle_scold') {
        obedience = Math.min(100, obedience + 10);
        needs.happiness = Math.max(25, needs.happiness - 5);
        mood = 'content';
      } else if (action === 'early_bedtime') {
        obedience = Math.min(100, obedience + 9);
        needs.sleep = Math.min(100, needs.sleep + 30);
        needs.comfort = Math.min(100, needs.comfort + 8);
        mood = 'content';
      }

      const lvl = applyXpAndLevel(prev.xp, prev.level, action === 'chores' ? 14 : 8);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        family: {
          ...prev.family,
          children: prev.family.children.map((c) =>
            c.id === childId
              ? {
                  ...c,
                  obedience,
                  mischiefReason: null,
                  timeOutUntilTime,
                  choresCompleted,
                  mood,
                  needs,
                  skills,
                }
              : c,
          ),
        },
      };
    });

    if (action === 'time_out') {
      pushToast('Time-Out Corner', `${child.name} is taking a calm quiet break indoors.`, 'info');
      return `${child.name} walked to the indoor quiet corner for a 90-minute calm Time-Out (+14 Listening).`;
    }
    if (action === 'chores') {
      pushToast('Chores Completed', `${child.name} helped tidy the homestead (+14 XP).`, 'success');
      return `${child.name} picked up toys and helped tidy the yard (+12 Listening, +5 Kindness).`;
    }
    if (action === 'gentle_scold') {
      pushToast('Guidance Given', `Had a clear, firm talk with ${child.name}.`, 'info');
      return `You had an honest, firm conversation with ${child.name} about house rules (+10 Listening).`;
    }
    pushToast('Early Bedtime', `${child.name} tucked in early to rest.`, 'success');
    return `${child.name} got tucked into bed early to rest (+30 Sleep, +9 Listening).`;
  };

  const handleTakeFamilyPhoto = () => {
    soundEngine.playDiscovery();
    commitSave((prev) => {
      const members = [
        prev.characterProfile.name,
        prev.family.partner.name,
        ...prev.family.children.map((c) => c.name),
      ];
      const photo: FamilyPhotoRecord = {
        id: createUid('photo'),
        title:
          prev.family.children.length > 0
            ? `Green Valley Family Portrait (Day ${prev.dayCount})`
            : `${prev.characterProfile.name} & ${prev.family.partner.name} Portrait`,
        members,
        locationName: hud.playerInsideHouse ? 'Homestead Living Room' : hud.regionName,
        dayCount: prev.dayCount,
        createdAt: Date.now(),
      };
      const lvl = applyXpAndLevel(prev.xp, prev.level, 25);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        family: {
          ...prev.family,
          photos: [photo, ...prev.family.photos].slice(0, 12),
          partner: {
            ...prev.family.partner,
            happiness: Math.min(100, prev.family.partner.happiness + 8),
            relationship: Math.min(100, prev.family.partner.relationship + 5),
          },
          children: prev.family.children.map((c) => ({
            ...c,
            needs: {
              ...c.needs,
              happiness: Math.min(100, c.needs.happiness + 10),
            },
          })),
        },
      };
    });
    pushToast('Family Portrait Saved!', 'Added a keepsake portrait to your Homestead Album.', 'discovery');
  };

  const handleCelebrateFamilyDinner = () => {
    soundEngine.playCraftSuccess();
    commitSave((prev) => {
      const lvl = applyXpAndLevel(prev.xp, prev.level, 35);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        survival: {
          ...prev.survival,
          hunger: Math.min(100, prev.survival.hunger + 40),
          thirst: Math.min(100, prev.survival.thirst + 25),
          rest: Math.min(100, prev.survival.rest + 10),
        },
        family: {
          ...prev.family,
          partner: {
            ...prev.family.partner,
            happiness: Math.min(100, prev.family.partner.happiness + 14),
            relationship: Math.min(100, prev.family.partner.relationship + 8),
            mood: 'joyful',
            memories: [
              ...prev.family.partner.memories.slice(-7),
              `Day ${prev.dayCount}: Celebrated a warm family dinner together.`,
            ],
          },
          children: prev.family.children.map((c) => ({
            ...c,
            mood: 'joyful',
            mischiefReason: null,
            needs: {
              ...c.needs,
              hunger: Math.min(100, c.needs.hunger + 40),
              happiness: Math.min(100, c.needs.happiness + 20),
              attention: Math.min(100, c.needs.attention + 20),
            },
          })),
        },
      };
    });
    pushToast('Family Celebration Meal!', 'Everyone is nourished, happy, and together (+35 XP).', 'discovery');
  };

  // ============================================================
  // Phase 1: Pets, Adoption, Farm Animals & Produce Economy
  // ============================================================

  const handlePetAction = (
    petId: string,
    action: 'pet' | 'feed' | 'water' | 'play' | 'follow' | 'sit' | 'routine' | 'vet',
  ) => {
    const targetPet = saveRef.current.pets.find((p) => p.id === petId);
    if (!targetPet) return;
    soundEngine.playPetSound(targetPet.species);

    commitSave((prev) => {
      const pet = prev.pets.find((p) => p.id === petId);
      if (!pet) return prev;
      let nextInv = [...prev.inventory];
      let nextCredits = prev.credits;
      let nextPet = { ...pet };

      if (action === 'pet') {
        nextPet.happiness = Math.min(100, pet.happiness + 14);
        nextPet.friendship = Math.min(100, pet.friendship + 7);
        pushToast('Happy Companion', `${pet.name} loved the affection!`, 'success');
      } else if (action === 'feed') {
        const favs = PET_CATALOG[pet.species].favoriteFoodIds;
        const foodPool = [...favs, 'pet_kibble', 'berries', 'animal_treat', 'cooked_ration'];
        const matchId = foodPool.find((fid) =>
          nextInv.some((slot) => slot && slot.itemId === fid && slot.quantity > 0),
        );
        if (!matchId) {
          pushToast('No Pet Food', 'Carry Pet Kibble, Bird Seed, Treats, or Berries to feed.', 'warning');
          return prev;
        }
        const rem = removeItemsFromInventory(nextInv, [{ itemId: matchId, quantity: 1 }]);
        nextInv = rem.nextInventory;
        const isTreat = matchId === 'animal_treat';
        nextPet.hunger = Math.min(100, pet.hunger + (isTreat ? 35 : 42));
        nextPet.happiness = Math.min(100, pet.happiness + (isTreat ? 18 : 10));
        nextPet.friendship = Math.min(100, pet.friendship + (isTreat ? 10 : 5));
        pushToast('Pet Fed', `${pet.name} enjoyed ${ITEMS[matchId]?.name}!`, 'success');
      } else if (action === 'water') {
        nextPet.thirst = 100;
        nextPet.happiness = Math.min(100, pet.happiness + 6);
        pushToast('Hydrated', `${pet.name} drank fresh water.`, 'success');
      } else if (action === 'play') {
        const hasToy = nextInv.some(
          (slot) =>
            slot &&
            (slot.itemId === 'pet_ball' ||
              slot.itemId === 'feather_wand' ||
              slot.itemId === 'chew_bone'),
        );
        nextPet.happiness = Math.min(100, pet.happiness + (hasToy ? 22 : 12));
        nextPet.friendship = Math.min(100, pet.friendship + (hasToy ? 9 : 4));
        nextPet.energy = Math.max(10, pet.energy - 10);
        pushToast(
          hasToy ? 'Toy Playtime!' : 'Playful Romp',
          `${pet.name} had a joyful play session!`,
          'success',
        );
      } else if (action === 'follow') {
        const nextMode = pet.mode === 'follow' ? 'routine' : 'follow';
        nextPet.mode = nextMode;
        nextPet.routineLabel =
          nextMode === 'follow' ? 'Walking Beside You' : 'Playing in Homestead Yard';
        pushToast(
          nextMode === 'follow' ? 'Walking Together' : 'At Homestead',
          nextMode === 'follow'
            ? `${pet.name} is following beside you.`
            : `${pet.name} returned to Homestead routine.`,
          'info',
        );
      } else if (action === 'sit') {
        const nextMode = pet.mode === 'sit' ? 'routine' : 'sit';
        nextPet.mode = nextMode;
        nextPet.routineLabel =
          nextMode === 'sit' ? 'Waiting Obediently' : 'Playing in Homestead Yard';
      } else if (action === 'routine') {
        nextPet.mode = 'routine';
        nextPet.routineLabel = 'Playing in Homestead Yard';
      } else if (action === 'vet') {
        if (prev.credits < 15) {
          pushToast('Insufficient Credits', 'Veterinary checkup costs 15 TC.', 'warning');
          return prev;
        }
        nextCredits -= 15;
        nextPet.health = 100;
        nextPet.energy = 100;
        nextPet.happiness = Math.min(100, pet.happiness + 15);
        nextPet.healthStatus = 'healthy';
        pushToast('Vet Checkup Complete', `${pet.name} is in peak health!`, 'success');
      }

      const lvl = applyXpAndLevel(prev.xp, prev.level, 10);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        credits: nextCredits,
        inventory: nextInv,
        pets: prev.pets.map((p) => (p.id === petId ? nextPet : p)),
      };
    });
  };

  const handleTrainPet = (petId: string, command: PetCommandKind) => {
    const targetPet = saveRef.current.pets.find((p) => p.id === petId);
    if (!targetPet) return;
    soundEngine.playPetSound(targetPet.species);

    commitSave((prev) => {
      const pet = prev.pets.find((p) => p.id === petId);
      if (!pet) return prev;
      const alreadyKnown = pet.learnedCommands.includes(command);
      const learnedCommands = alreadyKnown
        ? pet.learnedCommands
        : [...pet.learnedCommands, command];
      const nextPet: DomesticPet = {
        ...pet,
        learnedCommands,
        trainedLevel: Math.min(10, pet.trainedLevel + (alreadyKnown ? 0 : 1)),
        friendship: Math.min(100, pet.friendship + 6),
        happiness: Math.min(100, pet.happiness + 8),
        energy: Math.max(10, pet.energy - 6),
        mode: command === 'sit' || command === 'stay' ? command : command === 'follow' ? 'follow' : pet.mode,
      };
      const lvl = applyXpAndLevel(prev.xp, prev.level, 20);
      pushToast(
        alreadyKnown ? 'Trick Practiced!' : 'New Command Learned!',
        `${pet.name} mastered "${command}"!`,
        'discovery',
      );
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        pets: prev.pets.map((p) => (p.id === petId ? nextPet : p)),
      };
    });
  };

  const handleRenamePet = (petId: string, nextName: string) => {
    commitSave((prev) => ({
      ...prev,
      pets: prev.pets.map((p) => (p.id === petId ? { ...p, name: nextName } : p)),
    }));
    pushToast('Pet Renamed', `Now known as ${nextName}`, 'info');
  };

  const handleAdoptPet = (species: PetSpeciesId, breedIdx: number, customName: string) => {
    const cat = PET_CATALOG[species];
    const breed = cat.breeds[breedIdx] ?? cat.breeds[0];
    commitSave((prev) => {
      if (prev.pets.length >= 6) {
        pushToast('Homestead Full', 'You can adopt up to 6 pet companions.', 'warning');
        return prev;
      }
      if (prev.credits < cat.adoptCost) {
        pushToast('Insufficient Credits', `Adopting a ${cat.label} costs ${cat.adoptCost} TC.`, 'warning');
        return prev;
      }
      const name = customName || `${breed.name.split(' ')[0]}`;
      const newPet: DomesticPet = {
        id: createUid('pet'),
        species,
        breed: breed.name,
        name,
        colorHex: breed.colorHex,
        accentHex: breed.accentHex,
        ageDays: 1,
        happiness: 90,
        hunger: 88,
        thirst: 90,
        energy: 95,
        health: 100,
        healthStatus: 'healthy',
        friendship: 50,
        personality: cat.personalities[prev.pets.length % cat.personalities.length],
        routineLabel: 'Exploring Homestead Porch',
        mode: 'routine',
        trainedLevel: 1,
        learnedCommands: ['sit'],
        position: [-2.4 + (prev.pets.length % 3) * 1.1, 1.65, 14.4],
        yaw: 0,
      };
      soundEngine.playPetSound(species);
      soundEngine.playDiscovery();
      pushToast('New Pet Adopted!', `${name} (${breed.name}) joined your Homestead!`, 'discovery');
      const lvl = applyXpAndLevel(prev.xp, prev.level, 40);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        credits: prev.credits - cat.adoptCost,
        pets: [...prev.pets, newPet],
      };
    });
  };

  const handleBuyAnimalShopItem = (itemId: string) => {
    const entry = ANIMAL_SHOP_CATALOG.find((x) => x.itemId === itemId);
    const def = ITEMS[itemId];
    if (!entry || !def) return;

    commitSave((prev) => {
      if (prev.credits < entry.buyPrice) {
        pushToast('Insufficient Credits', `Need ${entry.buyPrice} TC for ${def.name}.`, 'warning');
        return prev;
      }
      const res = addItemToInventory(
        prev.inventory,
        itemId,
        1,
        getTotalSlots(prev.equipment),
      );
      if (res.added === 0) {
        pushToast('Backpack Full', 'Make space in your backpack first.', 'warning');
        return prev;
      }
      soundEngine.playCraftSuccess();
      pushToast('Purchased', `${def.name} (-${entry.buyPrice} TC)`, 'success');
      return {
        ...prev,
        credits: prev.credits - entry.buyPrice,
        inventory: res.nextInventory,
      };
    });
  };

  const handleBuyFarmAnimal = (
    species: FarmAnimalSpeciesId,
    variantIdx: number,
    customName: string,
  ) => {
    const spec = FARM_ANIMAL_CATALOG[species];
    const variant = spec.variants[variantIdx] ?? spec.variants[0];
    commitSave((prev) => {
      if (prev.farmAnimals.length >= 14) {
        pushToast('Pasture Full', 'Maximum 14 farm animals in Green Valley Pasture.', 'warning');
        return prev;
      }
      if (prev.credits < spec.buyPrice) {
        pushToast('Insufficient Credits', `${spec.label} costs ${spec.buyPrice} TC.`, 'warning');
        return prev;
      }
      const name = customName || `${spec.label} #${prev.farmAnimals.length + 1}`;
      const newAnimal: FarmAnimal = {
        id: createUid('livestock'),
        species,
        name,
        variant: variant.name,
        colorHex: variant.colorHex,
        accentHex: variant.accentHex,
        ageDays: spec.matureAgeDays,
        isYoung: false,
        happiness: 85,
        hunger: 85,
        thirst: 85,
        energy: 90,
        cleanliness: 92,
        health: 100,
        friendship: 45,
        productReady: false,
        productCooldownHours: Math.max(3, Math.round(spec.productIntervalHours * 0.5)),
        lastProductDay: prev.dayCount,
        position: [1.0 + (prev.farmAnimals.length % 5) * 1.4, 1.55, 26.5 + (prev.farmAnimals.length % 3) * 1.5],
        yaw: 0.4,
      };
      soundEngine.playFarmSound(species);
      soundEngine.playDiscovery();
      pushToast('Livestock Added!', `${name} (${spec.label}) arrived in the pasture!`, 'discovery');
      const lvl = applyXpAndLevel(prev.xp, prev.level, 35);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        credits: prev.credits - spec.buyPrice,
        farmAnimals: [...prev.farmAnimals, newAnimal],
      };
    });
  };

  const handleFarmAnimalAction = (
    animalId: string,
    action: 'collect' | 'brush' | 'feed' | 'water' | 'sell',
  ) => {
    const cur = saveRef.current.farmAnimals.find((a) => a.id === animalId);
    if (!cur) return;
    soundEngine.playFarmSound(cur.species);

    commitSave((prev) => {
      const animal = prev.farmAnimals.find((a) => a.id === animalId);
      if (!animal) return prev;
      const spec = FARM_ANIMAL_CATALOG[animal.species];

      if (action === 'sell') {
        soundEngine.playCraftSuccess();
        pushToast('Livestock Sold', `${animal.name} sold for +${spec.sellPrice} TC`, 'success');
        return {
          ...prev,
          credits: prev.credits + spec.sellPrice,
          farmAnimals: prev.farmAnimals.filter((a) => a.id !== animalId),
          farm: {
            ...prev.farm,
            totalEarnedCredits: prev.farm.totalEarnedCredits + spec.sellPrice,
          },
        };
      }

      let nextInv = [...prev.inventory];
      let nextStorage = [...prev.farm.storage];
      let nextAnimal = { ...animal };
      let collectedCount = 0;

      if (action === 'collect') {
        if (!animal.productReady || animal.isYoung || !spec.productItemId) {
          pushToast('Not Ready Yet', `${animal.name}'s ${spec.productLabel} is still producing.`, 'info');
          return prev;
        }
        const maxSlots = getTotalSlots(prev.equipment);
        const invRes = addItemToInventory(nextInv, spec.productItemId, 1, maxSlots);
        if (invRes.added > 0) {
          nextInv = invRes.nextInventory;
        } else {
          const stRes = addItemToInventory(nextStorage, spec.productItemId, 1, 16);
          if (stRes.added === 0) {
            pushToast('Storage Full', 'Free up Backpack or Farm Crate slots.', 'warning');
            return prev;
          }
          nextStorage = stRes.nextInventory;
        }
        nextAnimal.productReady = false;
        nextAnimal.productCooldownHours = spec.productIntervalHours;
        nextAnimal.friendship = Math.min(100, animal.friendship + 5);
        collectedCount = 1;
        soundEngine.playCraftSuccess();
        pushToast('Produce Collected!', `+1 ${ITEMS[spec.productItemId]?.name} from ${animal.name}`, 'success');
      } else if (action === 'brush') {
        nextAnimal.cleanliness = 100;
        nextAnimal.happiness = Math.min(100, animal.happiness + 14);
        nextAnimal.friendship = Math.min(100, animal.friendship + 6);
        pushToast('Groomed', `${animal.name} is clean and happy!`, 'success');
      } else if (action === 'feed') {
        const hasHay = nextInv.some((s) => s && s.itemId === 'fresh_hay' && s.quantity > 0);
        const hasLeaves = nextInv.some((s) => s && s.itemId === 'leaves' && s.quantity > 0);
        const feedItem = hasHay ? 'fresh_hay' : hasLeaves ? 'leaves' : null;
        if (!feedItem) {
          pushToast('No Feed in Backpack', 'Carry Fresh Hay or Leaves, or fill the Pasture Trough.', 'warning');
          return prev;
        }
        nextInv = removeItemsFromInventory(nextInv, [{ itemId: feedItem, quantity: 1 }]).nextInventory;
        nextAnimal.hunger = Math.min(100, animal.hunger + (feedItem === 'fresh_hay' ? 45 : 28));
        nextAnimal.happiness = Math.min(100, animal.happiness + 10);
        pushToast('Hand-Fed', `${animal.name} enjoyed ${ITEMS[feedItem]?.name}.`, 'success');
      } else if (action === 'water') {
        nextAnimal.thirst = 100;
        nextAnimal.happiness = Math.min(100, animal.happiness + 6);
        pushToast('Watered', `${animal.name} is refreshed.`, 'success');
      }

      const lvl = applyXpAndLevel(prev.xp, prev.level, 12);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: nextInv,
        farmAnimals: prev.farmAnimals.map((a) => (a.id === animalId ? nextAnimal : a)),
        farm: {
          ...prev.farm,
          storage: nextStorage,
          totalProductsCollected: prev.farm.totalProductsCollected + collectedCount,
        },
      };
    });
  };

  const handleBreedLivestock = (species: FarmAnimalSpeciesId) => {
    const spec = FARM_ANIMAL_CATALOG[species];
    commitSave((prev) => {
      if (prev.farmAnimals.length >= 14) {
        pushToast('Pasture Full', 'Pasture has reached 14 livestock capacity.', 'warning');
        return prev;
      }
      const parents = prev.farmAnimals.filter(
        (a) => a.species === species && !a.isYoung && a.health >= 65 && a.happiness >= 65,
      );
      if (parents.length < 2) {
        pushToast('Cannot Raise Young', 'Need 2 healthy, happy adults of this species.', 'warning');
        return prev;
      }
      const variant = parents[0];
      const offspring: FarmAnimal = {
        id: createUid('young'),
        species,
        name: `Little ${variant.name.split(' ')[0]}`,
        variant: variant.variant,
        colorHex: variant.colorHex,
        accentHex: variant.accentHex,
        ageDays: 0,
        isYoung: true,
        happiness: 95,
        hunger: 90,
        thirst: 90,
        energy: 95,
        cleanliness: 95,
        health: 100,
        friendship: 65,
        productReady: false,
        productCooldownHours: spec.productIntervalHours,
        lastProductDay: prev.dayCount,
        position: [parents[0].position[0] + 0.6, 1.55, parents[0].position[2] + 0.6],
        yaw: 0,
      };
      soundEngine.playFarmSound(species);
      soundEngine.playDiscovery();
      pushToast('New Young Livestock!', `A young ${spec.label} joined the pasture!`, 'discovery');
      const lvl = applyXpAndLevel(prev.xp, prev.level, 45);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        farmAnimals: [...prev.farmAnimals, offspring],
      };
    });
  };

  const handleFarmFacilityAction = (
    action:
      | 'refill_feed_hay'
      | 'refill_feed_credits'
      | 'refill_water'
      | 'clean_shelter'
      | 'collect_all'
      | 'vet_all',
  ) => {
    commitSave((prev) => {
      if (action === 'refill_feed_hay') {
        const rem = removeItemsFromInventory(prev.inventory, [{ itemId: 'fresh_hay', quantity: 1 }]);
        if (!rem.ok) {
          pushToast('No Fresh Hay', 'Buy Fresh Hay in the Pet Shop or refill using 12 TC.', 'warning');
          return prev;
        }
        soundEngine.playCraftSuccess();
        pushToast('Feed Trough Filled', 'Pasture Feed Trough topped up to 100%.', 'success');
        return {
          ...prev,
          inventory: rem.nextInventory,
          farm: { ...prev.farm, feedTroughLevel: 100 },
        };
      }

      if (action === 'refill_feed_credits') {
        if (prev.credits < 12) {
          pushToast('Insufficient Credits', 'Need 12 TC to order hay delivery.', 'warning');
          return prev;
        }
        soundEngine.playCraftSuccess();
        pushToast('Hay Delivered', 'Pasture Feed Trough topped up to 100%.', 'success');
        return {
          ...prev,
          credits: prev.credits - 12,
          farm: { ...prev.farm, feedTroughLevel: 100 },
        };
      }

      if (action === 'refill_water') {
        soundEngine.playCraftSuccess();
        pushToast('Water Trough Refilled', 'Fresh valley water poured into trough.', 'success');
        return { ...prev, farm: { ...prev.farm, waterTroughLevel: 100 } };
      }

      if (action === 'clean_shelter') {
        soundEngine.playCraftSuccess();
        pushToast('Barn & Coop Cleaned', 'Shelters spotless (+100% Cleanliness)!', 'success');
        return {
          ...prev,
          farm: { ...prev.farm, shelterCleanliness: 100 },
          farmAnimals: prev.farmAnimals.map((a) => ({ ...a, cleanliness: 100 })),
        };
      }

      if (action === 'vet_all') {
        if (prev.credits < 25) {
          pushToast('Insufficient Credits', 'Full Homestead Vet visit costs 25 TC.', 'warning');
          return prev;
        }
        soundEngine.playCraftSuccess();
        pushToast('All Animals Healed!', 'Every pet and farm animal is at 100% health.', 'discovery');
        return {
          ...prev,
          credits: prev.credits - 25,
          pets: prev.pets.map((p) => ({
            ...p,
            health: 100,
            energy: 100,
            healthStatus: 'healthy',
          })),
          farmAnimals: prev.farmAnimals.map((a) => ({
            ...a,
            health: 100,
            energy: 100,
          })),
        };
      }

      // collect_all
      let nextInv = [...prev.inventory];
      let nextStorage = [...prev.farm.storage];
      const maxSlots = getTotalSlots(prev.equipment);
      let collected = 0;
      const nextAnimals = prev.farmAnimals.map((a) => {
        const spec = FARM_ANIMAL_CATALOG[a.species];
        if (!a.productReady || a.isYoung || !spec.productItemId) return a;
        const rInv = addItemToInventory(nextInv, spec.productItemId, 1, maxSlots);
        if (rInv.added > 0) {
          nextInv = rInv.nextInventory;
        } else {
          const rSt = addItemToInventory(nextStorage, spec.productItemId, 1, 16);
          if (rSt.added === 0) return a;
          nextStorage = rSt.nextInventory;
        }
        collected += 1;
        return {
          ...a,
          productReady: false,
          productCooldownHours: spec.productIntervalHours,
        };
      });

      if (collected === 0) {
        pushToast('Nothing Collected', 'No ready produce or storage is full.', 'info');
        return prev;
      }
      soundEngine.playCraftSuccess();
      const lvl = applyXpAndLevel(prev.xp, prev.level, collected * 15);
      pushToast('Harvest Collected!', `Collected ${collected} fresh animal product(s).`, 'discovery');
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: nextInv,
        farmAnimals: nextAnimals,
        farm: {
          ...prev.farm,
          storage: nextStorage,
          totalProductsCollected: prev.farm.totalProductsCollected + collected,
        },
      };
    });
  };

  const handleTransferToFarmStorage = (playerIdx: number) => {
    commitSave((prev) => {
      const item = prev.inventory[playerIdx];
      if (!item) return prev;
      const res = addExistingInstanceToInventory(prev.farm.storage, item, 16);
      if (!res.placed) {
        pushToast('Farm Crate Full', 'Sell or take items from Farm Crate first.', 'warning');
        return prev;
      }
      const nextInv = [...prev.inventory];
      nextInv[playerIdx] = null;
      return {
        ...prev,
        inventory: nextInv,
        farm: { ...prev.farm, storage: res.nextInventory },
      };
    });
  };

  const handleTransferFromFarmStorage = (storageIdx: number) => {
    commitSave((prev) => {
      const item = prev.farm.storage[storageIdx];
      if (!item) return prev;
      const res = addExistingInstanceToInventory(
        prev.inventory,
        item,
        getTotalSlots(prev.equipment),
      );
      if (!res.placed) {
        pushToast('Backpack Full', 'Make room in your backpack first.', 'warning');
        return prev;
      }
      const nextSt = [...prev.farm.storage];
      nextSt[storageIdx] = null;
      return {
        ...prev,
        inventory: res.nextInventory,
        farm: { ...prev.farm, storage: nextSt },
      };
    });
  };

  const handleSellFromFarmStorage = (storageIdx: number) => {
    commitSave((prev) => {
      const item = prev.farm.storage[storageIdx];
      if (!item) return prev;
      const unitVal = ANIMAL_PRODUCT_SELL_VALUES[item.itemId] ?? 5;
      const earned = unitVal * item.quantity;
      const nextSt = [...prev.farm.storage];
      nextSt[storageIdx] = null;
      soundEngine.playCraftSuccess();
      pushToast('Sold Produce', `Earned +${earned} TC`, 'success');
      return {
        ...prev,
        credits: prev.credits + earned,
        farm: {
          ...prev.farm,
          storage: nextSt,
          totalEarnedCredits: prev.farm.totalEarnedCredits + earned,
        },
      };
    });
  };

  const handleSellAllProduce = () => {
    commitSave((prev) => {
      let earned = 0;
      const nextSt = prev.farm.storage.map((it) => {
        if (!it) return null;
        const val = ANIMAL_PRODUCT_SELL_VALUES[it.itemId];
        if (!val) return it;
        earned += val * it.quantity;
        return null;
      });
      const nextInv = prev.inventory.map((it) => {
        if (!it) return null;
        const val = ANIMAL_PRODUCT_SELL_VALUES[it.itemId];
        if (!val) return it;
        earned += val * it.quantity;
        return null;
      });
      if (earned === 0) {
        pushToast('No Animal Produce', 'Collect Eggs, Milk, Wool, or Truffles to sell.', 'info');
        return prev;
      }
      soundEngine.playCraftSuccess();
      pushToast('Market Sale Complete!', `Sold all animal products for +${earned} TC`, 'discovery');
      return {
        ...prev,
        credits: prev.credits + earned,
        inventory: nextInv,
        farm: {
          ...prev.farm,
          storage: nextSt,
          totalEarnedCredits: prev.farm.totalEarnedCredits + earned,
        },
      };
    });
  };

  // ============================================================
  // Phase 2: Homestead Gardening & Seasonal Seed Economy
  // ============================================================

  const handlePlantCrop = (plotId: string, cropId: GardenCropId) => {
    const def = CROP_DEFINITIONS[cropId];
    commitSave((prev) => {
      const rem = removeItemsFromInventory(prev.inventory, [{ itemId: def.seedItemId, quantity: 1 }]);
      if (!rem.ok) {
        pushToast('Missing Seed', `Buy ${def.name} seeds in the Garden Market first.`, 'warning');
        return prev;
      }
      soundEngine.playCraftSuccess();
      pushToast('Crop Planted', `${def.name} sown in Garden Plot.`, 'success');
      return {
        ...prev,
        inventory: rem.nextInventory,
        gardenPlots: prev.gardenPlots.map((p) =>
          p.id === plotId
            ? {
                ...p,
                cropId,
                growthProgress: 0,
                stormDamaged: false,
                plantedDay: prev.dayCount,
              }
            : p,
        ),
      };
    });
  };

  const handleWaterPlot = (plotId: string) => {
    soundEngine.playUiClick();
    commitSave((prev) => ({
      ...prev,
      gardenPlots: prev.gardenPlots.map((p) =>
        p.id === plotId ? { ...p, soilMoisture: 100, wateredToday: true } : p,
      ),
    }));
    pushToast('Soil Watered', 'Garden plot moisture restored to 100%.', 'success');
  };

  const handleHarvestPlot = (plotId: string) => {
    commitSave((prev) => {
      const target = prev.gardenPlots.find((p) => p.id === plotId);
      if (!target || !target.cropId || target.growthProgress < 99 || target.stormDamaged) {
        return prev;
      }
      const def = CROP_DEFINITIONS[target.cropId];
      const qty = harvestCropYield(target.cropId);
      const maxSlots = getTotalSlots(prev.equipment);
      const res = addItemToInventory(prev.inventory, def.harvestItemId, qty, maxSlots);
      if (res.added === 0) {
        pushToast('Backpack Full', 'Free up inventory slots before harvesting.', 'warning');
        return prev;
      }
      soundEngine.playCraftSuccess();
      const lvl = applyXpAndLevel(prev.xp, prev.level, 25);
      pushToast('Harvested!', `Collected ${res.added}x ${def.name} (+25 XP)`, 'discovery');
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: res.nextInventory,
        gardenPlots: prev.gardenPlots.map((p) =>
          p.id === plotId
            ? {
                ...p,
                cropId: null,
                growthProgress: 0,
                stormDamaged: false,
                plantedDay: null,
              }
            : p,
        ),
      };
    });
  };

  const handleRepairPlot = (plotId: string) => {
    soundEngine.playCraftSuccess();
    commitSave((prev) => ({
      ...prev,
      gardenPlots: prev.gardenPlots.map((p) =>
        p.id === plotId
          ? { ...p, stormDamaged: false, soilMoisture: Math.max(55, p.soilMoisture) }
          : p,
      ),
    }));
    pushToast('Crop Tended', 'Cleared storm debris; crop resumed growing.', 'success');
  };

  const handleBuySeed = (cropId: GardenCropId, qty: number) => {
    const def = CROP_DEFINITIONS[cropId];
    const cost = def.seedCostCredits * qty;
    commitSave((prev) => {
      if (prev.credits < cost) {
        pushToast('Insufficient Credits', `Need ${cost} TC for ${qty}x seeds.`, 'warning');
        return prev;
      }
      const maxSlots = getTotalSlots(prev.equipment);
      const res = addItemToInventory(prev.inventory, def.seedItemId, qty, maxSlots);
      if (res.added === 0) {
        pushToast('Backpack Full', 'Make room in your inventory first.', 'warning');
        return prev;
      }
      soundEngine.playCraftSuccess();
      pushToast('Seeds Purchased', `+${res.added} ${def.name} Seed(s)`, 'success');
      return {
        ...prev,
        credits: prev.credits - cost,
        inventory: res.nextInventory,
      };
    });
  };

  const handleSellHarvestedCrops = () => {
    const harvestLookup = new Map<string, number>();
    for (const crop of CROP_LIST) {
      harvestLookup.set(crop.harvestItemId, crop.harvestSellCredits);
    }
    commitSave((prev) => {
      let earned = 0;
      const nextInv = prev.inventory.map((slot) => {
        if (!slot) return null;
        const unitVal = harvestLookup.get(slot.itemId);
        if (!unitVal) return slot;
        earned += unitVal * slot.quantity;
        return null;
      });
      if (earned === 0) {
        pushToast('No Harvested Crops', 'Harvest ripe seasonal crops from your garden first.', 'info');
        return prev;
      }
      soundEngine.playCraftSuccess();
      pushToast('Produce Sold!', `Earned +${earned} TC from seasonal crops.`, 'discovery');
      return {
        ...prev,
        credits: prev.credits + earned,
        inventory: nextInv,
      };
    });
  };

  const startContinue = () => {
    soundEngine.unlock(save.settings);
    const loaded = loadSavedGame() ?? save;
    setSave(loaded);
    engineRef.current?.syncPlayerSpawnFromSave(loaded);
    engineRef.current?.setTitleMode(false);
    setInTitle(false);
  };

  const startNewGame = () => {
    soundEngine.unlock(save.settings);
    const preservedProfile = saveRef.current.characterProfile;
    clearSavedGame();
    const fresh = createInitialSaveData();
    fresh.settings = save.settings;
    fresh.survival.enabled = save.settings.survivalEnabled;
    fresh.characterProfile = preservedProfile;
    fresh.playerName = preservedProfile.name;
    saveGame(fresh);
    setSave(fresh);
    setHasSaveFlag(true);
    engineRef.current?.syncPlayerSpawnFromSave(fresh);
    engineRef.current?.setTitleMode(false);
    setInTitle(false);
    pushToast('Welcome to Terra', 'Explore the Green Valley, meet neighbors & build your camp.', 'discovery');
  };

  const isMobileLayout =
    save.settings.mobileControlsMode === 'on' ||
    (save.settings.mobileControlsMode === 'auto' && isTouchDevice);

  const activeStorageBuilding = activeStorageId
    ? save.buildings.find((b) => b.id === activeStorageId) ?? null
    : null;
  const activeLore = activeLoreId
    ? LORE_POINTS.find((l) => l.id === activeLoreId) ?? null
    : null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0B1015]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Title Screen */}
      {inTitle && activeModal !== 'character' && (
        <TitleScreen
          hasSave={hasSaveFlag}
          settings={save.settings}
          onContinue={startContinue}
          onNewGame={startNewGame}
          onCustomize={() => setActiveModal('character')}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {/* In-Game HUD */}
      {!inTitle && (
        <GameHUD
          save={save}
          hud={hud}
          activeBuildType={activeBuildType}
          toasts={toasts}
          isMobileLayout={isMobileLayout}
          onSelectHotbar={handleSelectHotbar}
          onOpenModal={(m) => {
            if (m === 'craft') setCraftStation('pocket');
            if (m === 'animals') {
              setAnimalModalContext({ tab: 'pets', petId: null, farmId: null });
            }
            if (m === 'weather') {
              setSelectedGardenPlotId(null);
            }
            setActiveModal(m);
          }}
          onToggleMute={() =>
            handleUpdateSettings({ ...save.settings, muted: !save.settings.muted })
          }
          onMobileMove={(x, y, sp) => engineRef.current?.setMobileInput(x, y, sp)}
          onJump={() => engineRef.current?.triggerJump()}
          onAttack={() => engineRef.current?.triggerPrimaryAction()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onRotateBuild={() => engineRef.current?.rotateBuildPreview()}
          onCancelBuild={() => {
            setActiveBuildType(null);
            engineRef.current?.setBuildMode(null);
          }}
          onDismantleBuild={() => engineRef.current?.dismantleNearestBuilding()}
          onRequestPointerLock={() => engineRef.current?.requestPointerLock()}
          onUseActiveHotbarItem={handleUseActiveHotbarItem}
        />
      )}

      {/* Modals */}
      {activeModal === 'inventory' && (
        <InventoryModal
          save={save}
          onClose={() => setActiveModal(null)}
          onSwapSlots={(a, b) =>
            commitSave((prev) => ({
              ...prev,
              inventory: swapInventorySlots(prev.inventory, a, b),
            }))
          }
          onAssignHotbar={(slotIdx, hbIdx) =>
            commitSave((prev) => {
              const inst = prev.inventory[slotIdx];
              if (!inst) return prev;
              const nextHb = [...prev.hotbar];
              nextHb[hbIdx] = inst.uid;
              pushToast('Hotbar Updated', `${ITEMS[inst.itemId]?.name} assigned to Slot ${hbIdx + 1}`, 'info');
              return { ...prev, hotbar: nextHb };
            })
          }
          onEquipItem={handleEquipInventoryIndex}
          onUseItem={handleUseInventoryItem}
          onDropItem={(idx) =>
            commitSave((prev) => {
              const inst = prev.inventory[idx];
              if (!inst) return prev;
              const nextInv = [...prev.inventory];
              nextInv[idx] = null;
              pushToast('Item Dropped', ITEMS[inst.itemId]?.name, 'info');
              return { ...prev, inventory: nextInv };
            })
          }
          onSort={(mode) =>
            commitSave((prev) => ({
              ...prev,
              inventory: sortInventory(prev.inventory, mode, getTotalSlots(prev.equipment)),
            }))
          }
        />
      )}

      {(activeModal === 'equipment' || activeModal === 'weapons') && (
        <EquipmentModal
          save={save}
          initialTab={activeModal === 'weapons' ? 'weapons' : 'equipment'}
          onClose={() => setActiveModal(null)}
          onUnequipSlot={handleUnequipSlot}
          onEquipInventoryIndex={handleEquipInventoryIndex}
        />
      )}

      {activeModal === 'craft' && (
        <CraftingModal
          save={save}
          station={craftStation}
          activeCraft={activeCraft}
          onClose={() => setActiveModal(null)}
          onStartCraft={handleStartCraft}
          onUnlockResearch={handleUnlockResearch}
          onUpgradeItem={handleUpgradeItem}
          onRepairItem={handleRepairItem}
        />
      )}

      {activeModal === 'build' && (
        <BuildingModal
          save={save}
          onClose={() => setActiveModal(null)}
          onSelectBuild={(type) => {
            setActiveBuildType(type);
            engineRef.current?.setBuildMode(type);
            setActiveModal(null);
            pushToast('Building Preview', `Press R to rotate, Left-Click to place ${BUILDINGS[type].name}`, 'info');
          }}
          onDismantleNearest={() => engineRef.current?.dismantleNearestBuilding()}
        />
      )}

      {activeModal === 'map' && (
        <WorldMapModal
          save={save}
          playerPos={{ x: hud.x, z: hud.z, yaw: hud.yaw }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'journal' && (
        <JournalModal
          save={save}
          onClose={() => setActiveModal(null)}
          onClaimQuest={handleClaimQuest}
        />
      )}

      {activeModal === 'character' && (
        <CharacterModal
          save={save}
          currentPose={playerPose}
          onClose={() => setActiveModal(null)}
          onSaveProfile={(profile) =>
            commitSave((prev) => ({
              ...prev,
              playerName: profile.name || 'Pioneer',
              characterProfile: profile,
            }))
          }
          onSetPose={(pose) => {
            engineRef.current?.setPlayerPose(pose);
            setPlayerPose(pose);
          }}
        />
      )}

      {activeModal === 'relationships' && (
        <RelationshipsModal
          save={save}
          worldTime={hud.worldTime}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'family' && (
        <FamilyModal
          save={save}
          worldTime={hud.worldTime}
          initialChildId={selectedChildId}
          onClose={() => {
            setSelectedChildId(null);
            engineRef.current?.setTalkingChild(null);
            setActiveModal(null);
          }}
          onWelcomeChild={handleWelcomeChild}
          onNurtureChild={handleNurtureChild}
          onDisciplineChild={handleDisciplineChild}
          onTakeFamilyPhoto={handleTakeFamilyPhoto}
          onCelebrateFamilyDinner={handleCelebrateFamilyDinner}
        />
      )}

      {activeModal === 'animals' && (
        <AnimalFarmModal
          save={save}
          initialTab={animalModalContext.tab}
          initialSelectedPetId={animalModalContext.petId}
          initialSelectedFarmId={animalModalContext.farmId}
          onClose={() => setActiveModal(null)}
          onTriggerAnimalAnim={(id, anim, dur) =>
            engineRef.current?.triggerAnimalReaction(id, anim, dur)
          }
          onPetAction={handlePetAction}
          onTrainPet={handleTrainPet}
          onRenamePet={handleRenamePet}
          onAdoptPet={handleAdoptPet}
          onBuyShopItem={handleBuyAnimalShopItem}
          onBuyFarmAnimal={handleBuyFarmAnimal}
          onFarmAnimalAction={handleFarmAnimalAction}
          onBreedLivestock={handleBreedLivestock}
          onFacilityAction={handleFarmFacilityAction}
          onTransferToFarmStorage={handleTransferToFarmStorage}
          onTransferFromFarmStorage={handleTransferFromFarmStorage}
          onSellFromStorage={handleSellFromFarmStorage}
          onSellAllProduce={handleSellAllProduce}
        />
      )}

      {activeModal === 'weather' && (
        <SeasonWeatherModal
          save={save}
          hud={hud}
          initialPlotId={selectedGardenPlotId}
          onClose={() => {
            setSelectedGardenPlotId(null);
            setActiveModal(null);
          }}
          onUpdateSettings={handleUpdateSettings}
          onPlantCrop={handlePlantCrop}
          onWaterPlot={handleWaterPlot}
          onHarvestPlot={handleHarvestPlot}
          onRepairPlot={handleRepairPlot}
          onBuySeed={handleBuySeed}
          onSellHarvestedCrops={handleSellHarvestedCrops}
        />
      )}

      {activeNpcChat && (
        <NpcDialogueModal
          npcId={activeNpcChat.id}
          activityLabel={activeNpcChat.activityLabel}
          save={save}
          onClose={() => {
            setActiveNpcChat(null);
            engineRef.current?.setTalkingNpc(null);
          }}
          onChat={handleNpcChat}
          onGiveGift={handleGiveNpcGift}
          onAdvanceRelationship={handleAdvanceRelationship}
        />
      )}

      {activeModal === 'storage' && activeStorageBuilding && (
        <StorageModal
          save={save}
          building={activeStorageBuilding}
          onClose={() => {
            setActiveStorageId(null);
            setActiveModal(null);
          }}
          onToggleAccessMode={() =>
            commitSave((prev) => ({
              ...prev,
              buildings: prev.buildings.map((b) =>
                b.id === activeStorageBuilding.id
                  ? { ...b, accessMode: b.accessMode === 'shared' ? 'private' : 'shared' }
                  : b,
              ),
            }))
          }
          onTransferToStorage={(playerIdx) =>
            commitSave((prev) => {
              const item = prev.inventory[playerIdx];
              if (!item) return prev;
              const b = prev.buildings.find((x) => x.id === activeStorageBuilding.id);
              if (!b) return prev;
              const storage = b.storageItems ?? Array(16).fill(null);
              const res = addExistingInstanceToInventory(storage, item, 16);
              if (!res.placed) {
                pushToast('Storage Full', 'No empty slots in Storage Box.', 'warning');
                return prev;
              }
              const nextInv = [...prev.inventory];
              nextInv[playerIdx] = null;
              return {
                ...prev,
                inventory: nextInv,
                buildings: prev.buildings.map((x) =>
                  x.id === b.id ? { ...x, storageItems: res.nextInventory } : x,
                ),
              };
            })
          }
          onTransferToPlayer={(storageIdx) =>
            commitSave((prev) => {
              const b = prev.buildings.find((x) => x.id === activeStorageBuilding.id);
              if (!b || !b.storageItems) return prev;
              const item = b.storageItems[storageIdx];
              if (!item) return prev;
              const res = addExistingInstanceToInventory(
                prev.inventory,
                item,
                getTotalSlots(prev.equipment),
              );
              if (!res.placed) {
                pushToast('Backpack Full', 'Free up inventory space first.', 'warning');
                return prev;
              }
              const nextSt = [...b.storageItems];
              nextSt[storageIdx] = null;
              return {
                ...prev,
                inventory: res.nextInventory,
                buildings: prev.buildings.map((x) =>
                  x.id === b.id ? { ...x, storageItems: nextSt } : x,
                ),
              };
            })
          }
        />
      )}

      {activeModal === 'pause' && (
        <PauseModal
          settings={save.settings}
          onResume={() => setActiveModal(null)}
          onSaveGame={handleManualSave}
          onOpenModal={(m) => {
            if (m === 'craft') setCraftStation('pocket');
            setActiveModal(m);
          }}
          onUpdateSettings={handleUpdateSettings}
          onReturnToTitle={() => {
            handleManualSave();
            setActiveModal(null);
            engineRef.current?.setTitleMode(true);
            setInTitle(true);
          }}
        />
      )}

      {/* Campfire / Shelter Rest Overlay */}
      {activeRestBuilding && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-md bg-[#11171E] border border-white/15 rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-bold text-xl text-white">
              {BUILDINGS[activeRestBuilding.type].name}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Warm embers and shelter steady your vitals. Rest to restore Health, Stamina, Temperature, and Rest, or cook berries into Campfire Rations.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  commitSave((prev) => {
                    const nextRaw = prev.worldTime + 3.5;
                    const rolled = nextRaw >= 24;
                    const nextDay = rolled ? prev.dayCount + 1 : prev.dayCount;
                    const roll = rolled
                      ? applyDayRolloverWeather(
                          prev.weatherState,
                          prev.dayCount,
                          nextDay,
                          prev.settings.daysPerSeason,
                        )
                      : {
                          seasonState: prev.seasonState,
                          weatherState: prev.weatherState,
                          seasonChanged: false,
                        };
                    const nextPlots = prev.gardenPlots.map((p) => ({ ...p }));
                    stepGardenPlotsSimulation(
                      nextPlots,
                      roll.weatherState,
                      roll.seasonState,
                      prev.buildings,
                      3.5,
                    );
                    if (roll.seasonChanged) {
                      const sName = SEASON_CONFIGS[roll.seasonState.season].name;
                      pushToast(`New Season: ${sName}`, SEASON_CONFIGS[roll.seasonState.season].tagline, 'discovery');
                    }
                    return {
                      ...prev,
                      worldTime: nextRaw % 24,
                      dayCount: nextDay,
                      weather: roll.weatherState.current,
                      weatherState: roll.weatherState,
                      seasonState: roll.seasonState,
                      gardenPlots: nextPlots,
                      survival: {
                        ...prev.survival,
                        health: prev.survival.maxHealth,
                        stamina: prev.survival.maxStamina,
                        rest: 100,
                        temperature: 37.0,
                        wetness: 0,
                      },
                    };
                  });
                  soundEngine.playCraftSuccess();
                  pushToast('Rested', 'Vitality, Warmth, and Rest fully restored.', 'success');
                  setActiveRestBuilding(null);
                }}
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Rest & Recover (Advance 3.5h)
              </button>
              <button
                onClick={() => {
                  setActiveRestBuilding(null);
                  setCraftStation('basic_workbench');
                  setActiveModal('craft');
                }}
                className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
              >
                Cook Rations / Craft
              </button>
              <button
                onClick={() => setActiveRestBuilding(null)}
                className="w-full py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lore Archive Modal */}
      {activeLore && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-md bg-[#11171E] border border-amber-400/35 rounded-2xl p-6 space-y-4">
            <div className="text-xs font-semibold text-amber-400">Survey Archive</div>
            <h3 className="font-display font-bold text-xl text-white">{activeLore.title}</h3>
            <p className="text-sm text-slate-200 leading-relaxed">{activeLore.content}</p>
            <button
              onClick={() => {
                commitSave((prev) => {
                  const lvl = applyXpAndLevel(prev.xp, prev.level, 25);
                  return { ...prev, xp: lvl.xp, level: lvl.level };
                });
                soundEngine.playDiscovery();
                setActiveLoreId(null);
              }}
              className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              Log & Continue
            </button>
          </div>
        </div>
      )}

      {/* Homestead Bed & Sleep Modal */}
      {sleepModalOpen && (
        <SleepModal
          save={save}
          onClose={() => setSleepModalOpen(false)}
          onUpgradeBed={handleUpgradeBed}
          onSelectSleep={(option: SleepPeriodOption) => {
            setSleepModalOpen(false);
            engineRef.current?.startSleepSequence(option);
          }}
        />
      )}

      {/* Partner Interaction Modal */}
      {partnerModalOpen && (
        <PartnerModal
          save={save}
          partnerActivity={partnerLiveStatus.activity}
          partnerMode={partnerLiveStatus.mode}
          worldTime={hud.worldTime}
          onClose={() => {
            setPartnerModalOpen(false);
            engineRef.current?.setTalkingPartner(false);
          }}
          onAction={handlePartnerAction}
          onGiveGift={handleGivePartnerGift}
          onOpenFamily={() => {
            setPartnerModalOpen(false);
            engineRef.current?.setTalkingPartner(false);
            setSelectedChildId(null);
            setActiveModal('family');
          }}
        />
      )}

      {/* Gradual Sleep Screen-Fade Overlay */}
      {sleepFade.opacity > 0.01 && (
        <div
          className="fixed inset-0 z-40 pointer-events-none bg-[#05080F] flex flex-col items-center justify-center transition-opacity duration-200"
          style={{ opacity: sleepFade.opacity }}
        >
          {sleepFade.label && (
            <div className="text-center space-y-1 px-6">
              <div className="font-display font-semibold text-lg text-amber-300 tracking-wide">
                {sleepFade.label}
              </div>
              <div className="text-xs text-slate-400">
                Green Valley Homestead · Restoring Vitality
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
