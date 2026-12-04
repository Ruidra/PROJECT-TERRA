import * as THREE from 'three';
import {
  animateNpcRig,
  createNpcModel,
  NpcVisualRig,
  updateNpcExpression,
} from '../models/npcModel';
import {
  ChildGrowthStage,
  FamilyChildMember,
  NpcActivityState,
  WeatherType,
} from '../types/game';
import { HOME_BOUNDS, isPointInsideHomestead, resolveHomeCollisions } from '../world/homestead';
import { groundHeightAt } from '../world/terrain';

export interface RuntimeChild {
  id: string;
  data: FamilyChildMember;
  rig: NpcVisualRig;
  stageBuilt: ChildGrowthStage;
  position: THREE.Vector3;
  yaw: number;
  insideHouse: boolean;
  activity: NpcActivityState;
  activityLabel: string;
  targetPos: THREE.Vector3;
  wanderTimer: number;
  mischiefCooldown: number;
}

const MISCHIEF_REASONS = [
  'Refused to tidy up wooden toys',
  'Jumping on the living room sofa',
  'Tracking mud onto the porch',
  'Staying awake past bedtime',
  'Skipping veggies at mealtime',
  'Chasing chickens in the yard',
];

export function isTimeOutActive(
  worldTime: number,
  untilTime: number | null | undefined,
): boolean {
  if (untilTime == null || !Number.isFinite(untilTime)) return false;
  const remaining = ((untilTime - worldTime) % 24 + 24) % 24;
  return remaining > 0.01 && remaining <= 3.0;
}

function walkChildTowardWithDoorway(
  c: RuntimeChild,
  destX: number,
  destZ: number,
  speed: number,
  dt: number,
): boolean {
  const curInside = isPointInsideHomestead(c.position.x, c.position.z);
  const destInside = isPointInsideHomestead(destX, destZ);

  let wpX = destX;
  let wpZ = destZ;

  if (curInside !== destInside) {
    const doorway = curInside ? HOME_BOUNDS.insideEntryPos : HOME_BOUNDS.outsideEntryPos;
    const dDoor = Math.hypot(doorway.x - c.position.x, doorway.z - c.position.z);
    if (dDoor > 0.65) {
      wpX = doorway.x;
      wpZ = doorway.z;
    } else {
      const nextGate = curInside ? HOME_BOUNDS.outsideEntryPos : HOME_BOUNDS.insideEntryPos;
      c.position.x = nextGate.x;
      c.position.z = nextGate.z;
    }
  }

  const dx = wpX - c.position.x;
  const dz = wpZ - c.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.35) {
    const step = Math.min(dist, speed * dt);
    c.position.x += (dx / dist) * step;
    c.position.z += (dz / dist) * step;
    c.yaw = Math.atan2(dx, dz);
    c.insideHouse = isPointInsideHomestead(c.position.x, c.position.z);
    c.position.y = c.insideHouse
      ? HOME_BOUNDS.floorY
      : groundHeightAt(c.position.x, c.position.z);
    return false;
  }

  c.insideHouse = isPointInsideHomestead(c.position.x, c.position.z);
  c.position.y = c.insideHouse
    ? HOME_BOUNDS.floorY
    : groundHeightAt(c.position.x, c.position.z);
  return curInside === destInside;
}

function stageScale(stage: ChildGrowthStage): number {
  switch (stage) {
    case 'baby':
      return 0.42;
    case 'toddler':
      return 0.56;
    case 'young_child':
      return 0.7;
    case 'older_child':
      return 0.83;
    case 'teenager':
      return 0.94;
  }
}

export class ChildManager {
  public children: RuntimeChild[] = [];
  private talkChildId: string | null = null;

  constructor(
    private scene: THREE.Scene,
    initialChildren: FamilyChildMember[],
  ) {
    this.syncFromSave(initialChildren);
  }

  public setTalkingChild(id: string | null): void {
    this.talkChildId = id;
  }

  private buildChildRig(child: FamilyChildMember): NpcVisualRig {
    const rig = createNpcModel({
      gender: child.gender,
      skinTone: child.skinTone,
      hairStyle: child.hairStyle,
      hairColor: child.hairColor,
      outfitColor: child.outfitColor,
      accentColor: child.gender === 'female' ? '#f472b6' : '#38bdf8',
      pantsColor: '#334155',
      accessory: 'none',
    });
    rig.root.scale.setScalar(stageScale(child.stage));
    this.scene.add(rig.root);
    return rig;
  }

  public syncFromSave(children: FamilyChildMember[]): void {
    const incomingIds = new Set(children.map((c) => c.id));
    for (let i = this.children.length - 1; i >= 0; i--) {
      if (!incomingIds.has(this.children[i].id)) {
        this.scene.remove(this.children[i].rig.root);
        this.children.splice(i, 1);
      }
    }

    children.forEach((child, idx) => {
      const existing = this.children.find((c) => c.id === child.id);
      if (existing) {
        existing.data = child;
        if (existing.stageBuilt !== child.stage) {
          this.scene.remove(existing.rig.root);
          existing.rig = this.buildChildRig(child);
          existing.stageBuilt = child.stage;
          existing.rig.root.position.copy(existing.position);
          existing.rig.root.rotation.y = existing.yaw;
        }
        return;
      }

      const rig = this.buildChildRig(child);
      const startPos =
        child.stage === 'baby'
          ? new THREE.Vector3(-1.55, HOME_BOUNDS.floorY + 0.35, 9.7)
          : new THREE.Vector3(2.2 + (idx % 2 === 0 ? -0.9 : 0.9), HOME_BOUNDS.floorY, 6.2 + idx * 0.5);
      rig.root.position.copy(startPos);
      this.children.push({
        id: child.id,
        data: child,
        rig,
        stageBuilt: child.stage,
        position: startPos.clone(),
        yaw: 0,
        insideHouse: true,
        activity: child.stage === 'baby' ? 'sleep' : 'idle',
        activityLabel: child.stage === 'baby' ? 'Resting in Nursery' : 'Playing at Home',
        targetPos: startPos.clone(),
        wanderTimer: 2 + idx * 1.4,
        mischiefCooldown: 38 + idx * 18,
      });
    });
  }

  public update(
    dt: number,
    elapsed: number,
    worldTime: number,
    playerPos: THREE.Vector3,
    effectiveWeather: WeatherType,
    rainIntensity: number,
    onMischief?: (childId: string, reason: string) => void,
    onClearTimeOut?: (childId: string) => void,
  ): void {
    const isNight = worldTime >= 20.8 || worldTime < 6.3;
    const badWeather =
      rainIntensity > 0.25 || effectiveWeather === 'snow' || effectiveWeather === 'thunderstorm';

    for (let i = 0; i < this.children.length; i++) {
      const c = this.children[i];
      const data = c.data;
      const obedience = data.obedience ?? 82;

      // Clear finished Time-Out automatically (handles midnight wrap-around)
      if (data.timeOutUntilTime != null && !isTimeOutActive(worldTime, data.timeOutUntilTime)) {
        onClearTimeOut?.(c.id);
      }

      // Baby stays tucked warmly in the Nursery Cradle
      if (data.stage === 'baby') {
        c.position.set(-1.55 + (i % 2) * 0.55, HOME_BOUNDS.floorY + 0.34, 9.7);
        c.yaw = 0;
        c.insideHouse = true;
        c.activity = data.needs.sleep < 55 || isNight ? 'sleep' : 'idle';
        c.activityLabel = c.activity === 'sleep' ? 'Napping in Cradle' : 'Cooing in Nursery';
        c.rig.root.position.copy(c.position);
        c.rig.root.rotation.y = c.yaw;
        c.rig.moodIndicator.visible = data.needs.hunger < 45 || data.needs.happiness < 45;
        (c.rig.moodIndicator.material as THREE.MeshStandardMaterial).color.setHex(0xfbbf24);
        updateNpcExpression(c.rig, data.mood, c.activity);
        animateNpcRig(c.rig, c.activity, 0, 'garden', elapsed + i, dt);
        continue;
      }

      // Autonomous playful mischief check ("not listening") when awake
      if (!isNight && !data.mischiefReason && data.timeOutUntilTime == null && c.id !== this.talkChildId) {
        c.mischiefCooldown -= dt * (obedience < 60 ? 1.65 : obedience < 80 ? 1.15 : 0.72);
        if (c.mischiefCooldown <= 0) {
          c.mischiefCooldown = 65 + Math.random() * 55;
          const triggerChance = obedience >= 88 ? 0.22 : obedience >= 65 ? 0.45 : 0.7;
          if (Math.random() < triggerChance) {
            const reason =
              MISCHIEF_REASONS[(Math.floor(elapsed) + i) % MISCHIEF_REASONS.length];
            onMischief?.(c.id, reason);
          }
        }
      }

      // 1. Talking with player
      if (c.id === this.talkChildId) {
        c.activity = 'talk';
        c.activityLabel = data.mischiefReason
          ? `Not Listening: ${data.mischiefReason}`
          : 'Talking with You';
        const dx = playerPos.x - c.position.x;
        const dz = playerPos.z - c.position.z;
        c.yaw = Math.atan2(dx, dz);
        c.rig.root.position.copy(c.position);
        c.rig.root.rotation.y = c.yaw;
        c.rig.moodIndicator.visible = Boolean(data.mischiefReason);
        updateNpcExpression(c.rig, data.mood, 'talk');
        animateNpcRig(c.rig, 'talk', 0, 'garden', elapsed + i, dt);
        continue;
      }

      // 2. Active Time-Out Discipline
      if (isTimeOutActive(worldTime, data.timeOutUntilTime)) {
        const cornerX = -2.0 + (i % 2) * 0.65;
        const cornerZ = 4.75;
        c.targetPos.set(cornerX, HOME_BOUNDS.floorY, cornerZ);
        const arrived = walkChildTowardWithDoorway(c, cornerX, cornerZ, 2.0, dt);
        if (!arrived) {
          c.activity = 'walk';
          c.activityLabel = 'Walking to Time-Out Corner';
        } else {
          c.activity = 'sit';
          c.activityLabel = 'In Time-Out (Thinking)';
          c.yaw = Math.PI;
        }
        c.rig.root.position.copy(c.position);
        c.rig.root.rotation.y = c.yaw;
        c.rig.moodIndicator.visible = true;
        (c.rig.moodIndicator.material as THREE.MeshStandardMaterial).color.setHex(0x60a5fa);
        updateNpcExpression(c.rig, 'tired', c.activity);
        animateNpcRig(c.rig, c.activity, c.activity === 'walk' ? 2.0 : 0, 'garden', elapsed + i, dt);
        continue;
      }

      // 3. Sleeping at Night
      if (isNight || data.needs.sleep < 24) {
        const bedX = -1.7 + (i % 2) * 0.68;
        const bedZ = 9.65;
        c.targetPos.set(bedX, HOME_BOUNDS.floorY, bedZ);
        const arrived = walkChildTowardWithDoorway(c, bedX, bedZ, 2.2, dt);
        if (!arrived) {
          c.activity = 'walk';
          c.activityLabel = 'Heading to Bed';
        } else {
          c.activity = 'sleep';
          c.activityLabel = 'Sleeping Soundly';
          c.yaw = 0;
        }
        c.rig.root.position.copy(c.position);
        c.rig.root.rotation.y = c.yaw;
        c.rig.moodIndicator.visible = false;
        updateNpcExpression(c.rig, 'content', c.activity);
        animateNpcRig(c.rig, c.activity, c.activity === 'walk' ? 2.2 : 0, 'garden', elapsed + i, dt);
        continue;
      }

      // 4. Daytime Play & Homestead Exploration
      c.wanderTimer -= dt;
      if (c.wanderTimer <= 0) {
        c.wanderTimer = 4.5 + Math.random() * 5.0;
        if (badWeather || data.stage === 'toddler') {
          // Stay cozy indoors around play rug & living room
          c.targetPos.set(
            1.4 + Math.random() * 3.0,
            HOME_BOUNDS.floorY,
            5.6 + Math.random() * 3.4,
          );
        } else {
          // Play between living room, front porch, and sunny yard
          const outdoors = Math.random() < 0.62;
          if (outdoors) {
            const tx = -2.2 + Math.random() * 8.4;
            const tz = 13.6 + Math.random() * 4.5;
            c.targetPos.set(tx, groundHeightAt(tx, tz), tz);
          } else {
            c.targetPos.set(
              1.6 + Math.random() * 2.8,
              HOME_BOUNDS.floorY,
              5.8 + Math.random() * 3.2,
            );
          }
        }
      }

      const moveSpeed = data.mischiefReason ? 3.1 : 2.15;
      const arrivedPlay = walkChildTowardWithDoorway(
        c,
        c.targetPos.x,
        c.targetPos.z,
        moveSpeed,
        dt,
      );
      const effectiveSpeed = arrivedPlay ? 0 : moveSpeed;
      c.activity = arrivedPlay ? 'idle' : data.mischiefReason ? 'run' : 'walk';

      if (c.insideHouse) {
        resolveHomeCollisions(c.position, 0.28, true, true);
      }

      c.activityLabel = data.mischiefReason
        ? `Not Listening: ${data.mischiefReason}`
        : c.insideHouse
          ? 'Playing Inside Homestead'
          : 'Exploring Homestead Yard';

      c.rig.root.position.copy(c.position);
      c.rig.root.rotation.y = c.yaw;

      // Overhead indicator alerts parent when child is not listening or hungry
      const needsHelp = Boolean(data.mischiefReason) || data.needs.hunger < 38;
      c.rig.moodIndicator.visible = needsHelp;
      if (needsHelp) {
        const mat = c.rig.moodIndicator.material as THREE.MeshStandardMaterial;
        mat.color.setHex(data.mischiefReason ? 0xf43f5e : 0xfbbf24);
        mat.emissive.setHex(data.mischiefReason ? 0xe11d48 : 0xd97706);
        c.rig.moodIndicator.rotation.y = elapsed * 2.5;
        c.rig.moodIndicator.position.y = 2.08 + Math.sin(elapsed * 4) * 0.08;
      }

      updateNpcExpression(c.rig, data.mischiefReason ? 'busy' : data.mood, c.activity);
      animateNpcRig(c.rig, c.activity, effectiveSpeed, 'garden', elapsed + i * 0.7, dt);
    }
  }

  public dispose(): void {
    for (const c of this.children) {
      this.scene.remove(c.rig.root);
    }
    this.children = [];
  }
}
