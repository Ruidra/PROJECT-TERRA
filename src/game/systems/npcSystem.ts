import * as THREE from 'three';
import { NPCS } from '../data/npcs';
import {
  animateNpcRig,
  createNpcModel,
  NpcVisualRig,
  updateNpcExpression,
} from '../models/npcModel';
import {
  NpcActivityState,
  NpcDefinition,
  NpcRuntimeState,
  WeatherType,
} from '../types/game';
import { groundHeightAt, WorldBench } from '../world/terrain';

export interface StaticObstacleBox {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

export interface ActiveNpc {
  def: NpcDefinition;
  position: THREE.Vector3;
  yaw: number;
  activityLabel: string;
  activityState: NpcActivityState;
  isSleeping: boolean;
  isTalkingWithNpc: boolean;
  rig: NpcVisualRig;
  wanderOffset: THREE.Vector2;
  wanderTimer: number;
  greetTimer: number;
  greetCooldown: number;
  assignedBenchId: string | null;
  lodTick: number;
}

export class NpcManager {
  public npcs: ActiveNpc[] = [];
  private activeDialogueNpcId: string | null = null;

  constructor(
    private scene: THREE.Scene,
    private obstacles: StaticObstacleBox[] = [],
    private benches: WorldBench[] = [],
  ) {
    for (let i = 0; i < NPCS.length; i++) {
      const def = NPCS[i];
      const y = groundHeightAt(def.plazaPos[0], def.plazaPos[1]);
      const pos = new THREE.Vector3(def.plazaPos[0], y, def.plazaPos[1]);
      const rig = createNpcModel(def.appearance);
      rig.root.position.copy(pos);
      this.scene.add(rig.root);

      // Assign two social NPCs favorite plaza benches during social hours
      const benchId =
        this.benches.length > 0 && (def.id === 'npc_nora' || def.id === 'npc_jonas')
          ? this.benches[def.id === 'npc_nora' ? 0 : Math.min(1, this.benches.length - 1)].id
          : null;

      this.npcs.push({
        def,
        position: pos,
        yaw: Math.random() * Math.PI * 2,
        activityLabel: 'Morning Stroll',
        activityState: 'idle',
        isSleeping: false,
        isTalkingWithNpc: false,
        rig,
        wanderOffset: new THREE.Vector2(0, 0),
        wanderTimer: 2 + Math.random() * 4,
        greetTimer: 0,
        greetCooldown: 5 + i * 2,
        assignedBenchId: benchId,
        lodTick: i,
      });
    }
  }

  public setTalkingNpc(npcId: string | null): void {
    this.activeDialogueNpcId = npcId;
  }

  public update(
    dt: number,
    elapsed: number,
    worldTime: number,
    playerPos: THREE.Vector3,
    npcStates?: Record<string, NpcRuntimeState>,
    effectiveWeather: WeatherType = 'clear',
    rainIntensity = 0,
  ): void {
    const isSevereWeather =
      effectiveWeather === 'thunderstorm' ||
      effectiveWeather === 'heavy_rain' ||
      effectiveWeather === 'snow' ||
      effectiveWeather === 'frost';

    for (const npc of this.npcs) {
      npc.lodTick = (npc.lodTick + 1) % 60;
      if (npc.greetCooldown > 0) npc.greetCooldown = Math.max(0, npc.greetCooldown - dt);
      if (npc.greetTimer > 0) npc.greetTimer = Math.max(0, npc.greetTimer - dt);

      let targetX = npc.def.plazaPos[0];
      let targetZ = npc.def.plazaPos[1];
      let activity = 'Visiting Village Plaza';
      let sleeping = false;
      let sheltering = false;
      let isWorkHours = false;
      let isSocialHours = false;

      if (worldTime >= 6 && worldTime < 8.5) {
        targetX = npc.def.plazaPos[0];
        targetZ = npc.def.plazaPos[1];
        activity = 'Morning Meetup';
        isSocialHours = true;
      } else if (worldTime >= 8.5 && worldTime < 16.5) {
        targetX = npc.def.workPos[0];
        targetZ = npc.def.workPos[1];
        activity = npc.def.workLabel;
        isWorkHours = true;
      } else if (worldTime >= 16.5 && worldTime < 21.0) {
        targetX = npc.def.plazaPos[0];
        targetZ = npc.def.plazaPos[1];
        activity = 'Evening Social Hour';
        isSocialHours = true;
      } else {
        targetX = npc.def.homePos[0];
        targetZ = npc.def.homePos[1];
        activity = 'Resting at Home';
        sleeping = true;
      }

      if (!sleeping && isSevereWeather) {
        targetX = npc.def.homePos[0];
        targetZ = npc.def.homePos[1];
        activity = 'Sheltering from Weather';
        sheltering = true;
        isWorkHours = false;
        isSocialHours = false;
      }

      // Bench assignment during social hours
      let sittingBench: WorldBench | undefined;
      if (isSocialHours && !sheltering && npc.assignedBenchId) {
        sittingBench = this.benches.find((b) => b.id === npc.assignedBenchId);
        if (sittingBench) {
          targetX = sittingBench.position.x;
          targetZ = sittingBench.position.z;
          activity = 'Relaxing on Plaza Bench';
        }
      }

      npc.activityLabel = activity;

      // Subtle idle wander around target spot when awake and not bound to a bench
      npc.wanderTimer -= dt;
      if (npc.wanderTimer <= 0 && !sleeping && !sheltering && !sittingBench) {
        npc.wanderTimer = 4 + Math.random() * 5;
        const a = Math.random() * Math.PI * 2;
        const r = isWorkHours ? 0.35 + Math.random() * 0.75 : 0.8 + Math.random() * 2.2;
        npc.wanderOffset.set(Math.cos(a) * r, Math.sin(a) * r);
      }

      const tx = targetX + (sleeping || sheltering || sittingBench ? 0 : npc.wanderOffset.x);
      const tz = targetZ + (sleeping || sheltering || sittingBench ? 0 : npc.wanderOffset.y);

      const isPlayerTalking = this.activeDialogueNpcId === npc.def.id;
      const distPlayer = npc.position.distanceTo(playerPos);
      npc.rig.moodIndicator.visible = distPlayer < 12 && !isPlayerTalking && !sleeping;
      npc.rig.moodIndicator.rotation.y = elapsed * 2;

      // Trigger brief wave greeting when player approaches awake NPC
      if (
        !isPlayerTalking &&
        !sleeping &&
        !sittingBench &&
        distPlayer < 5.5 &&
        npc.greetCooldown <= 0
      ) {
        npc.greetTimer = 2.1;
        npc.greetCooldown = 42;
      }

      let speed = 0;
      let nextState: NpcActivityState = 'idle';

      if (isPlayerTalking) {
        const dx = playerPos.x - npc.position.x;
        const dz = playerPos.z - npc.position.z;
        npc.yaw = lerpAngle(npc.yaw, Math.atan2(dx, dz), dt * 8);
        npc.isSleeping = false;
        nextState = 'talk';
      } else if (npc.greetTimer > 0 && distPlayer < 7.5) {
        const dx = playerPos.x - npc.position.x;
        const dz = playerPos.z - npc.position.z;
        npc.yaw = lerpAngle(npc.yaw, Math.atan2(dx, dz), dt * 8);
        npc.isSleeping = false;
        nextState = 'greet';
      } else {
        const dx = tx - npc.position.x;
        const dz = tz - npc.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.55) {
          const isRunning = dist > 16;
          speed = isRunning ? 4.1 : 2.55;
          nextState = isRunning ? 'run' : 'walk';

          let dirX = dx / dist;
          let dirZ = dz / dist;

          // Obstacle avoidance steering around cottages, stalls, and planters
          for (const box of this.obstacles) {
            if (box.ry < 0.4) continue;
            const ox = npc.position.x - box.x;
            const oz = npc.position.z - box.z;
            const safeRx = box.rx + 0.65;
            const safeRz = box.rz + 0.65;
            if (Math.abs(ox) < safeRx + 1.0 && Math.abs(oz) < safeRz + 1.0) {
              const len = Math.hypot(ox, oz) || 0.001;
              const overlap = Math.max(0, 1 - len / (Math.max(safeRx, safeRz) + 1.0));
              dirX += (ox / len) * overlap * 1.6;
              dirZ += (oz / len) * overlap * 1.6;
            }
          }

          // NPC-to-NPC separation steering
          for (const other of this.npcs) {
            if (other.def.id === npc.def.id) continue;
            const sx = npc.position.x - other.position.x;
            const sz = npc.position.z - other.position.z;
            const sDist = Math.hypot(sx, sz);
            if (sDist > 0.001 && sDist < 1.35) {
              const push = (1.35 - sDist) * 1.25;
              dirX += (sx / sDist) * push;
              dirZ += (sz / sDist) * push;
            }
          }

          const dLen = Math.hypot(dirX, dirZ) || 1;
          dirX /= dLen;
          dirZ /= dLen;

          const step = Math.min(dist, speed * dt);
          const nx = npc.position.x + dirX * step;
          const nz = npc.position.z + dirZ * step;
          npc.position.set(nx, groundHeightAt(nx, nz), nz);
          npc.yaw = lerpAngle(npc.yaw, Math.atan2(dirX, dirZ), dt * 7);
          npc.isSleeping = false;
        } else {
          npc.isSleeping = sleeping;
          if (sleeping) {
            nextState = 'sleep';
          } else if (sittingBench) {
            nextState = 'sit';
            npc.yaw = lerpAngle(npc.yaw, sittingBench.rotationY, dt * 6);
          } else if (isWorkHours) {
            nextState = 'work';
          } else {
            nextState = 'idle';
          }
        }
      }

      // Check if chatting near another NPC in Plaza when idle
      npc.isTalkingWithNpc = false;
      if (!npc.isSleeping && speed === 0 && nextState === 'idle') {
        for (const other of this.npcs) {
          if (
            other.def.id !== npc.def.id &&
            !other.isSleeping &&
            other.position.distanceTo(npc.position) < 3.4
          ) {
            npc.isTalkingWithNpc = true;
            nextState = 'talk';
            const pdx = other.position.x - npc.position.x;
            const pdz = other.position.z - npc.position.z;
            npc.yaw = lerpAngle(npc.yaw, Math.atan2(pdx, pdz), dt * 4);
            break;
          }
        }
      }

      npc.activityState = nextState;
      npc.rig.root.position.copy(npc.position);
      npc.rig.root.rotation.y = npc.yaw;
      const atShelter = sheltering && nextState === 'idle';
      npc.rig.umbrellaGroup.visible = !sleeping && !atShelter && rainIntensity > 0.25;

      // Distance-based LOD throttling for far NPC animation
      const skipLod = distPlayer > 42 && npc.lodTick % 3 !== 0;
      if (!skipLod) {
        const mood = npcStates?.[npc.def.id]?.mood ?? (isWorkHours ? 'busy' : 'content');
        updateNpcExpression(npc.rig, mood, nextState);
        animateNpcRig(
          npc.rig,
          nextState,
          speed,
          npc.def.workStyle,
          elapsed,
          skipLod ? 0 : dt,
        );
      }
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
