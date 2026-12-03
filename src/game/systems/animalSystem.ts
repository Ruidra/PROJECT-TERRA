import * as THREE from 'three';
import { FARM_ANIMAL_CATALOG } from '../data/animals';
import {
  animateAnimalRig,
  AnimalVisualRig,
  createFarmAnimalModel,
  createPetModel,
} from '../models/animalModels';
import {
  AnimalAnimState,
  AnimalHealthStatus,
  DomesticPet,
  FarmAnimal,
  FarmFacilityState,
  PlacedBuilding,
} from '../types/game';
import { FARM_BOUNDS } from '../world/farmyard';
import { HOME_BOUNDS, isPointInsideHomestead } from '../world/homestead';
import { groundHeightAt } from '../world/terrain';

interface LivePetActor {
  id: string;
  data: DomesticPet;
  rig: AnimalVisualRig;
  position: THREE.Vector3;
  yaw: number;
  anim: AnimalAnimState;
  targetPos: THREE.Vector3;
  retargetTimer: number;
  overrideAnim: AnimalAnimState | null;
  overrideTimer: number;
  visualKey: string;
}

interface LiveFarmActor {
  id: string;
  data: FarmAnimal;
  rig: AnimalVisualRig;
  position: THREE.Vector3;
  yaw: number;
  anim: AnimalAnimState;
  targetPos: THREE.Vector3;
  retargetTimer: number;
  overrideAnim: AnimalAnimState | null;
  overrideTimer: number;
  visualKey: string;
}

export class AnimalManager {
  public pets: LivePetActor[] = [];
  public farmAnimals: LiveFarmActor[] = [];

  constructor(
    private scene: THREE.Scene,
    initialPets: DomesticPet[],
    initialFarmAnimals: FarmAnimal[],
  ) {
    this.syncFromSave(initialPets, initialFarmAnimals);
  }

  public syncFromSave(petsData: DomesticPet[], farmData: FarmAnimal[]): void {
    // Sync Pets
    const petIds = new Set(petsData.map((p) => p.id));
    for (let i = this.pets.length - 1; i >= 0; i--) {
      if (!petIds.has(this.pets[i].id)) {
        this.scene.remove(this.pets[i].rig.root);
        this.pets.splice(i, 1);
      }
    }
    for (const p of petsData) {
      const vKey = `${p.species}:${p.colorHex}:${p.accentHex}`;
      const existing = this.pets.find((a) => a.id === p.id);
      if (existing) {
        if (existing.visualKey !== vKey) {
          this.scene.remove(existing.rig.root);
          existing.rig = createPetModel(p.species, p.colorHex, p.accentHex);
          existing.rig.root.position.copy(existing.position);
          this.scene.add(existing.rig.root);
          existing.visualKey = vKey;
        }
        existing.data = p;
      } else {
        const rig = createPetModel(p.species, p.colorHex, p.accentHex);
        const pos = new THREE.Vector3(...p.position);
        rig.root.position.copy(pos);
        rig.root.rotation.y = p.yaw;
        this.scene.add(rig.root);
        this.pets.push({
          id: p.id,
          data: p,
          rig,
          position: pos,
          yaw: p.yaw,
          anim: 'idle',
          targetPos: pos.clone(),
          retargetTimer: 1.5,
          overrideAnim: null,
          overrideTimer: 0,
          visualKey: vKey,
        });
      }
    }

    // Sync Farm Animals
    const farmIds = new Set(farmData.map((f) => f.id));
    for (let i = this.farmAnimals.length - 1; i >= 0; i--) {
      if (!farmIds.has(this.farmAnimals[i].id)) {
        this.scene.remove(this.farmAnimals[i].rig.root);
        this.farmAnimals.splice(i, 1);
      }
    }
    for (const f of farmData) {
      const vKey = `${f.species}:${f.colorHex}:${f.accentHex}:${f.isYoung}`;
      const existing = this.farmAnimals.find((a) => a.id === f.id);
      if (existing) {
        if (existing.visualKey !== vKey) {
          this.scene.remove(existing.rig.root);
          existing.rig = createFarmAnimalModel(f.species, f.colorHex, f.accentHex, f.isYoung);
          existing.rig.root.position.copy(existing.position);
          this.scene.add(existing.rig.root);
          existing.visualKey = vKey;
        }
        existing.data = f;
        if (existing.rig.readyMarker) {
          existing.rig.readyMarker.visible = f.productReady && !f.isYoung;
        }
      } else {
        const rig = createFarmAnimalModel(f.species, f.colorHex, f.accentHex, f.isYoung);
        const pos = new THREE.Vector3(...f.position);
        rig.root.position.copy(pos);
        rig.root.rotation.y = f.yaw;
        if (rig.readyMarker) rig.readyMarker.visible = f.productReady && !f.isYoung;
        this.scene.add(rig.root);
        this.farmAnimals.push({
          id: f.id,
          data: f,
          rig,
          position: pos,
          yaw: f.yaw,
          anim: 'idle',
          targetPos: pos.clone(),
          retargetTimer: 2.0,
          overrideAnim: null,
          overrideTimer: 0,
          visualKey: vKey,
        });
      }
    }
  }

  public triggerAnim(id: string, anim: AnimalAnimState, durationSec = 2.0): void {
    const pet = this.pets.find((p) => p.id === id);
    if (pet) {
      pet.overrideAnim = anim;
      pet.overrideTimer = durationSec;
      return;
    }
    const farm = this.farmAnimals.find((f) => f.id === id);
    if (farm) {
      farm.overrideAnim = anim;
      farm.overrideTimer = durationSec;
    }
  }

  public update(
    dt: number,
    elapsed: number,
    worldTime: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    playerInsideHouse: boolean,
    isRaining: boolean,
    farmState: FarmFacilityState,
    buildings: PlacedBuilding[],
    isSnowOrFreeze = false,
    rainIntensity = isRaining ? 0.65 : 0,
  ): void {
    const isNight = worldTime >= 21 || worldTime < 6;
    const wetWeather = isRaining || isSnowOrFreeze || rainIntensity > 0.2;

    // 1. Update Pets
    for (let i = 0; i < this.pets.length; i++) {
      const pet = this.pets[i];
      if (pet.overrideTimer > 0) {
        pet.overrideTimer -= dt;
        if (pet.overrideTimer <= 0) pet.overrideAnim = null;
      }

      let desiredSpeed = 0;
      let anim: AnimalAnimState = 'idle';

      if (pet.overrideAnim) {
        anim = pet.overrideAnim;
      } else if (pet.data.mode === 'sit' || pet.data.mode === 'stay') {
        anim = 'sit';
      } else if (pet.data.mode === 'sleep') {
        anim = 'sleep';
      } else if (pet.data.mode === 'follow' || pet.data.mode === 'walk') {
        // Walk beside player (even inside Homestead)
        const sideAngle = playerYaw + Math.PI * 0.68 + i * 0.45;
        const followDist = 1.65 + (i % 2) * 0.55;
        pet.targetPos.set(
          playerPos.x + Math.sin(sideAngle) * followDist,
          playerPos.y,
          playerPos.z + Math.cos(sideAngle) * followDist,
        );
        const dx = pet.targetPos.x - pet.position.x;
        const dz = pet.targetPos.z - pet.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 14 && !playerInsideHouse) {
          pet.position.set(pet.targetPos.x, playerPos.y, pet.targetPos.z);
        } else if (dist > 0.45) {
          desiredSpeed = dist > 4.0 ? 4.4 : 2.6;
          anim = dist > 4.0 ? 'run' : 'follow';
          const step = Math.min(dist, desiredSpeed * dt);
          pet.position.x += (dx / dist) * step;
          pet.position.z += (dz / dist) * step;
          pet.yaw = lerpYaw(pet.yaw, Math.atan2(dx, dz), dt * 8);
        } else {
          anim = 'idle';
        }
        pet.position.y = isPointInsideHomestead(pet.position.x, pet.position.z)
          ? HOME_BOUNDS.floorY
          : groundHeightAt(pet.position.x, pet.position.z);
      } else {
        // Daily Homestead Pet Routine
        const customBed = buildings.find(
          (b) => b.type === 'pet_bed' || b.type === 'pet_house',
        );
        if (isNight || wetWeather) {
          if (customBed) {
            pet.targetPos.set(...customBed.position);
          } else {
            pet.targetPos.copy(FARM_BOUNDS.petCornerBedPos);
          }
          const dx = pet.targetPos.x - pet.position.x;
          const dz = pet.targetPos.z - pet.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.35) {
            desiredSpeed = 2.0;
            anim = 'walk';
            const step = Math.min(dist, desiredSpeed * dt);
            pet.position.x += (dx / dist) * step;
            pet.position.z += (dz / dist) * step;
            pet.yaw = lerpYaw(pet.yaw, Math.atan2(dx, dz), dt * 6);
          } else {
            anim = 'sleep';
          }
        } else if (pet.data.hunger < 45 || pet.data.thirst < 45) {
          pet.targetPos.copy(FARM_BOUNDS.petBowlPos);
          const dx = pet.targetPos.x - pet.position.x;
          const dz = pet.targetPos.z - pet.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.35) {
            desiredSpeed = 2.1;
            anim = 'walk';
            const step = Math.min(dist, desiredSpeed * dt);
            pet.position.x += (dx / dist) * step;
            pet.position.z += (dz / dist) * step;
            pet.yaw = lerpYaw(pet.yaw, Math.atan2(dx, dz), dt * 6);
          } else {
            anim = pet.data.hunger <= pet.data.thirst ? 'eat' : 'drink';
          }
        } else {
          // Roam Homestead porch / yard naturally
          pet.retargetTimer -= dt;
          if (pet.retargetTimer <= 0) {
            pet.retargetTimer = 3.5 + Math.random() * 4.5;
            const ang = (i * 1.9 + elapsed * 0.7) % (Math.PI * 2);
            const rad = 1.6 + Math.random() * 3.8;
            pet.targetPos.set(
              THREE.MathUtils.clamp(-1.5 + Math.cos(ang) * rad, -4.5, 6.5),
              1.65,
              THREE.MathUtils.clamp(15.2 + Math.sin(ang) * rad, 12.8, 19.5),
            );
          }
          const dx = pet.targetPos.x - pet.position.x;
          const dz = pet.targetPos.z - pet.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.35) {
            desiredSpeed = 1.75;
            anim = 'walk';
            const step = Math.min(dist, desiredSpeed * dt);
            pet.position.x += (dx / dist) * step;
            pet.position.z += (dz / dist) * step;
            pet.yaw = lerpYaw(pet.yaw, Math.atan2(dx, dz), dt * 6);
          }
        }
        pet.position.y = isPointInsideHomestead(pet.position.x, pet.position.z)
          ? HOME_BOUNDS.floorY
          : groundHeightAt(pet.position.x, pet.position.z);
      }

      pet.anim = anim;
      pet.rig.root.position.copy(pet.position);
      pet.rig.root.rotation.y = pet.yaw;
      animateAnimalRig(pet.rig, pet.data.species, anim, desiredSpeed, elapsed + i * 0.7);
    }

    // 2. Update Farm Animals inside Pasture / Barn / Coop
    const nightOrCold = worldTime >= 20.5 || worldTime < 6.0 || isSnowOrFreeze;
    for (let i = 0; i < this.farmAnimals.length; i++) {
      const f = this.farmAnimals[i];
      if (f.overrideTimer > 0) {
        f.overrideTimer -= dt;
        if (f.overrideTimer <= 0) f.overrideAnim = null;
      }

      let desiredSpeed = 0;
      let anim: AnimalAnimState = 'idle';
      const catalog = FARM_ANIMAL_CATALOG[f.data.species];
      const shelterTime =
        nightOrCold ||
        (catalog.shelterType === 'coop' ? rainIntensity > 0.2 : rainIntensity > 0.45);

      if (f.overrideAnim) {
        anim = f.overrideAnim;
      } else if (shelterTime) {
        const homeTarget =
          catalog.shelterType === 'coop' ? FARM_BOUNDS.coopDoorSpot : FARM_BOUNDS.barnDoorSpot;
        f.targetPos.set(
          homeTarget.x + ((i % 3) - 1) * 0.75,
          FARM_BOUNDS.groundY,
          homeTarget.z + Math.floor(i / 3) * 0.65,
        );
        const dx = f.targetPos.x - f.position.x;
        const dz = f.targetPos.z - f.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.45) {
          desiredSpeed = 1.5;
          anim = 'walk';
          const step = Math.min(dist, desiredSpeed * dt);
          f.position.x += (dx / dist) * step;
          f.position.z += (dz / dist) * step;
          f.yaw = lerpYaw(f.yaw, Math.atan2(dx, dz), dt * 5);
        } else {
          anim = 'sleep';
        }
      } else if (f.data.hunger < 45 && farmState.feedTroughLevel > 2) {
        f.targetPos.set(
          FARM_BOUNDS.feedTroughPos.x + ((i % 3) - 1) * 0.55,
          FARM_BOUNDS.groundY,
          FARM_BOUNDS.feedTroughPos.z + 0.72,
        );
        const dx = f.targetPos.x - f.position.x;
        const dz = f.targetPos.z - f.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.4) {
          desiredSpeed = 1.45;
          anim = 'walk';
          const step = Math.min(dist, desiredSpeed * dt);
          f.position.x += (dx / dist) * step;
          f.position.z += (dz / dist) * step;
          f.yaw = lerpYaw(f.yaw, Math.atan2(dx, dz), dt * 5);
        } else {
          f.yaw = lerpYaw(f.yaw, Math.PI, dt * 5);
          anim = 'eat';
        }
      } else if (f.data.thirst < 45 && farmState.waterTroughLevel > 2) {
        f.targetPos.set(
          FARM_BOUNDS.waterTroughPos.x + ((i % 3) - 1) * 0.55,
          FARM_BOUNDS.groundY,
          FARM_BOUNDS.waterTroughPos.z + 0.72,
        );
        const dx = f.targetPos.x - f.position.x;
        const dz = f.targetPos.z - f.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.4) {
          desiredSpeed = 1.45;
          anim = 'walk';
          const step = Math.min(dist, desiredSpeed * dt);
          f.position.x += (dx / dist) * step;
          f.position.z += (dz / dist) * step;
          f.yaw = lerpYaw(f.yaw, Math.atan2(dx, dz), dt * 5);
        } else {
          f.yaw = lerpYaw(f.yaw, Math.PI, dt * 5);
          anim = 'drink';
        }
      } else {
        // Graze & roam smoothly inside Pasture bounds
        f.retargetTimer -= dt;
        if (f.retargetTimer <= 0) {
          f.retargetTimer = 4.0 + Math.random() * 5.0;
          const pb = FARM_BOUNDS.pastureBounds;
          f.targetPos.set(
            pb.minX + Math.random() * (pb.maxX - pb.minX),
            FARM_BOUNDS.groundY,
            pb.minZ + Math.random() * (pb.maxZ - pb.minZ),
          );
        }
        const dx = f.targetPos.x - f.position.x;
        const dz = f.targetPos.z - f.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.45) {
          desiredSpeed = f.data.species === 'horse' ? 2.1 : 1.15;
          anim = 'walk';
          const step = Math.min(dist, desiredSpeed * dt);
          f.position.x += (dx / dist) * step;
          f.position.z += (dz / dist) * step;
          f.yaw = lerpYaw(f.yaw, Math.atan2(dx, dz), dt * 4);
        } else {
          anim = Math.sin(elapsed * 0.8 + i) > 0.55 ? 'eat' : 'idle';
        }
      }

      f.position.y = groundHeightAt(f.position.x, f.position.z);
      f.anim = anim;
      f.rig.root.position.copy(f.position);
      f.rig.root.rotation.y = f.yaw;
      if (f.rig.readyMarker) {
        f.rig.readyMarker.visible = f.data.productReady && !f.data.isYoung;
      }
      animateAnimalRig(f.rig, f.data.species, anim, desiredSpeed, elapsed + i * 1.1);
    }
  }
}

export function stepAnimalsSimulation(
  pets: DomesticPet[],
  farmAnimals: FarmAnimal[],
  farm: FarmFacilityState,
  deltaHours: number,
  currentDay: number,
  isNight: boolean,
  ambientTempC = 20,
): {
  pets: DomesticPet[];
  farmAnimals: FarmAnimal[];
  farm: FarmFacilityState;
} {
  let feedLevel = farm.feedTroughLevel;
  let waterLevel = farm.waterTroughLevel;
  const cleanliness = Math.max(20, farm.shelterCleanliness - deltaHours * 0.55);
  const heatThirstMult = ambientTempC >= 27 ? 1.35 : 1.0;

  const nextPets = pets.map((p) => {
    const hunger = Math.max(0, p.hunger - deltaHours * 2.1);
    const thirst = Math.max(0, p.thirst - deltaHours * 2.5 * heatThirstMult);
    const energy = isNight || p.mode === 'sleep'
      ? Math.min(100, p.energy + deltaHours * 9)
      : Math.max(10, p.energy - deltaHours * 1.8);
    const wellCared = hunger > 30 && thirst > 30;
    const happiness = THREE.MathUtils.clamp(
      p.happiness + (wellCared ? deltaHours * 0.35 : -deltaHours * 2.2),
      10,
      100,
    );
    const health = THREE.MathUtils.clamp(
      p.health + (wellCared ? deltaHours * 0.6 : -deltaHours * 1.5),
      15,
      100,
    );
    const healthStatus: AnimalHealthStatus =
      health < 45
        ? 'unwell'
        : hunger < 25 || thirst < 25
          ? 'hungry'
          : energy < 25
            ? 'tired'
            : 'healthy';

    const routineLabel = isNight
      ? 'Resting in Pet Corner'
      : p.mode === 'follow'
        ? 'Walking Beside You'
        : p.mode === 'sit' || p.mode === 'stay'
          ? 'Waiting Obediently'
          : 'Playing in Homestead Yard';

    return {
      ...p,
      hunger,
      thirst,
      energy,
      happiness,
      health,
      healthStatus,
      routineLabel,
    };
  });

  const nextFarmAnimals = farmAnimals.map((a) => {
    const def = FARM_ANIMAL_CATALOG[a.species];
    let hunger = Math.max(0, a.hunger - deltaHours * 2.0);
    let thirst = Math.max(0, a.thirst - deltaHours * 2.3 * heatThirstMult);

    // Livestock automatically eat/drink from pasture troughs when low
    if (hunger < 55 && feedLevel >= 3) {
      const take = Math.min(30, feedLevel * 3);
      hunger = Math.min(100, hunger + take);
      feedLevel = Math.max(0, feedLevel - 2.5);
    }
    if (thirst < 55 && waterLevel >= 3) {
      const take = Math.min(35, waterLevel * 3);
      thirst = Math.min(100, thirst + take);
      waterLevel = Math.max(0, waterLevel - 2.5);
    }

    const energy = isNight
      ? Math.min(100, a.energy + deltaHours * 9)
      : Math.max(15, a.energy - deltaHours * 1.4);
    const animalClean = Math.max(25, Math.min(cleanliness, a.cleanliness - deltaHours * 0.4));
    const healthyCare = hunger > 25 && thirst > 25 && cleanliness > 35;
    const happiness = THREE.MathUtils.clamp(
      a.happiness + (healthyCare ? deltaHours * 0.35 : -deltaHours * 2.0),
      10,
      100,
    );
    const health = THREE.MathUtils.clamp(
      a.health + (healthyCare ? deltaHours * 0.5 : -deltaHours * 1.4),
      15,
      100,
    );

    const ageDays = a.ageDays + deltaHours / 24;
    const isYoung = ageDays < def.matureAgeDays;

    let productReady = a.productReady;
    let cooldown = a.productCooldownHours;
    if (!isYoung && def.productItemId && !productReady) {
      cooldown = Math.max(0, cooldown - deltaHours);
      if (cooldown <= 0 && hunger > 20 && thirst > 20 && health > 30) {
        productReady = true;
      }
    }

    return {
      ...a,
      ageDays,
      isYoung,
      hunger,
      thirst,
      energy,
      cleanliness: animalClean,
      happiness,
      health,
      productReady,
      productCooldownHours: cooldown,
      lastProductDay: Math.max(a.lastProductDay, currentDay),
    };
  });

  return {
    pets: nextPets,
    farmAnimals: nextFarmAnimals,
    farm: {
      ...farm,
      feedTroughLevel: feedLevel,
      waterTroughLevel: waterLevel,
      shelterCleanliness: cleanliness,
    },
  };
}

function lerpYaw(cur: number, target: number, t: number): number {
  let diff = ((target - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return cur + diff * Math.min(1, t);
}
