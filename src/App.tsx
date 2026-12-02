import { useCallback, useEffect, useRef, useState } from 'react';
import { BuildingModal } from './components/BuildingModal';
import { CharacterModal } from './components/CharacterModal';
import { CraftingModal } from './components/CraftingModal';
import { EquipmentModal } from './components/EquipmentModal';
import { GameHUD } from './components/GameHUD';
import { InventoryModal } from './components/InventoryModal';
import { JournalModal } from './components/JournalModal';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { PartnerModal } from './components/PartnerModal';
import { PauseModal } from './components/PauseModal';
import { RelationshipsModal } from './components/RelationshipsModal';
import { SleepModal } from './components/SleepModal';
import { StorageModal } from './components/StorageModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import { soundEngine } from './game/audio/soundEngine';
import { BUILDINGS, ITEMS } from './game/data/items';
import { LORE_POINTS, REGIONS } from './game/data/locations';
import { computeRelationshipStage, getNpcInterestsLine, NPCS } from './game/data/npcs';
import { CREATURE_SPECIES, QUESTS } from './game/data/quests';
import { EngineHudSnapshot, TerraEngine } from './game/engine/TerraEngine';
import { authorityAdapter } from './game/multiplayer/syncArchitecture';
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
  evaluateQuests,
} from './game/systems/survivalSystem';
import {
  ActiveCraftTask,
  BuildingType,
  CraftingRecipe,
  CraftingStationType,
  CreatureSpeciesId,
  EquipmentSlot,
  GameSettings,
  NotificationToast,
  PartnerActionKind,
  PartnerBehaviorMode,
  PlacedBuilding,
  PlayerPose,
  RegionId,
  SleepPeriodOption,
  TerraSaveData,
} from './game/types/game';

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
  const [playerPose, setPlayerPose] = useState<PlayerPose>('standing');
  const [activeBuildType, setActiveBuildType] = useState<BuildingType | null>(null);
  const [activeCraft, setActiveCraft] = useState<ActiveCraftTask | null>(null);
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [hud, setHud] = useState<EngineHudSnapshot>({
    x: -8,
    y: 2,
    z: 16,
    yaw: 0,
    regionName: 'Green Forest',
    regionId: 'green_forest',
    periodLabel: 'Morning',
    worldTime: save.worldTime,
    weather: save.weather,
    ambientTempC: 20,
    interactTarget: null,
    buildPreviewValid: true,
    buildPreviewReason: '',
    pointerLocked: false,
    playerPose: 'standing',
    playerInsideHouse: save.home.playerInside,
    partnerActivity: save.family.partner.currentActivity,
    partnerMode: save.family.partner.mode,
    partnerInsideHouse: save.family.partner.insideHouse,
  });

  const pushToast = useCallback(
    (
      title: string,
      detail?: string,
      tone: NotificationToast['tone'] = 'info',
    ) => {
      const id = createUid('toast');
      setToasts((prev) => [...prev.slice(-4), { id, title, detail, tone, createdAt: Date.now() }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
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
          return {
            ...prev,
            worldTime: wakeTime,
            dayCount: prev.dayCount + dayDelta,
            survival: {
              ...prev.survival,
              rest: Math.max(prev.survival.rest, restGain),
              stamina: prev.survival.maxStamina,
              health: Math.min(prev.survival.maxHealth, prev.survival.health + hpBoost),
              temperature: 37.0,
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
          engineRef.current?.setPaused(true);
          return m;
        });
      },
      onHotbarSlot: (idx) => {
        handleSelectHotbar(idx);
      },
      onPlaceRequested: (type, pos, rotY) => {
        handlePlaceBuilding(type, pos, rotY);
      },
      onRemoveBuildingRequested: (bId) => {
        handleRemoveBuilding(bId);
      },
      onSurvivalTick: (nextSurvival, nextTime, nextWeather, dayRollover) => {
        setSave((prev) => ({
          ...prev,
          survival: nextSurvival,
          worldTime: nextTime,
          weather: nextWeather,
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
      commitSave((prev) => {
        const inv = [...prev.inventory];
        const cur = inv[invIdx];
        if (!cur) return prev;
        inv[invIdx] = cur.quantity > 1 ? { ...cur, quantity: cur.quantity - 1 } : null;
        const st = prev.survival;
        soundEngine.playCraftSuccess();
        pushToast('Consumed', def.name, 'success');
        return {
          ...prev,
          inventory: inv,
          survival: {
            ...st,
            hunger: Math.min(100, st.hunger + (def.stats?.hungerRestore ?? 0)),
            thirst: Math.min(100, st.thirst + (def.stats?.thirstRestore ?? 0)),
            health: Math.min(st.maxHealth, st.health + (def.stats?.healthRestore ?? 0)),
            rest: Math.min(100, st.rest + (def.stats?.restRestore ?? 0)),
            temperature: Math.min(37.4, st.temperature + (def.stats?.tempRestore ?? 0)),
          },
        };
      });
    }
  };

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

    window.setTimeout(() => {
      setActiveCraft(null);
      commitSave((prev) => {
        const maxSlots = getTotalSlots(prev.equipment);
        const res = executeCraft(
          recipe,
          prev.inventory,
          prev.unlockedRecipes,
          maxSlots,
          task.station,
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

      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: nextInv,
        buildings: [...prev.buildings, building],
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
      (prev) => ({
        ...prev,
        settings: nextSettings,
        survival: { ...prev.survival, enabled: nextSettings.survivalEnabled },
      }),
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
                    return {
                      ...prev,
                      worldTime: nextRaw % 24,
                      dayCount: nextRaw >= 24 ? prev.dayCount + 1 : prev.dayCount,
                      survival: {
                        ...prev.survival,
                        health: prev.survival.maxHealth,
                        stamina: prev.survival.maxStamina,
                        rest: 100,
                        temperature: 37.0,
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
