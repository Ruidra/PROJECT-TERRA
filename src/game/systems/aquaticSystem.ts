import * as THREE from 'three';
import { CREATURE_SPECIES } from '../data/quests';
import {
  animateCreatureRig,
  createCreatureModel,
  CreatureVisualRig,
} from '../models/creatureModels';
import { CreatureBehaviorRole, CreatureSpeciesId } from '../types/game';
import { groundHeightAt, isWaterAt, RIVER_WAYPOINTS, WATER_LEVEL } from '../world/terrain';

export interface AquaticCreature {
  id: string;
  species: 'river_trout' | 'crystal_shark';
  behaviorRole: CreatureBehaviorRole;
  position: THREE.Vector3;
  home: THREE.Vector3;
  target: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'forage' | 'alert' | 'flee' | 'charge' | 'dead';
  stateTimer: number;
  hitFlashTimer: number;
  respawnTimer: number;
  rig: CreatureVisualRig;
}

const AQUATIC_SPAWNS: { species: 'river_trout' | 'crystal_shark'; pos: [number, number] }[] = [
  // Crystal Lake Trout schools (shallow & mid lake)
  { species: 'river_trout', pos: [26, 20] },
  { species: 'river_trout', pos: [28, 30] },
  { species: 'river_trout', pos: [35, 10] },
  { species: 'river_trout', pos: [54, 18] },
  { species: 'river_trout', pos: [52, 34] },
  { species: 'river_trout', pos: [36, 40] },
  // Emerald River Trout schools along the flowing channel
  { species: 'river_trout', pos: [41, 50] },
  { species: 'river_trout', pos: [39, 60] },
  { species: 'river_trout', pos: [35, 72] },
  { species: 'river_trout', pos: [29, 84] },
  { species: 'river_trout', pos: [22, 95] },
  { species: 'river_trout', pos: [15, 106] },
  { species: 'river_trout', pos: [6, 118] },
  { species: 'river_trout', pos: [38, 66] },
  // Patrolling Sharks in deep Crystal Lake & Emerald River
  { species: 'crystal_shark', pos: [56, 25] },
  { species: 'crystal_shark', pos: [40, 4] },
  { species: 'crystal_shark', pos: [39, 62] },
  { species: 'crystal_shark', pos: [24, 90] },
];

export class AquaticManager {
  public entities: AquaticCreature[] = [];

  constructor(private scene: THREE.Scene) {
    AQUATIC_SPAWNS.forEach((bp, idx) => {
      const info = CREATURE_SPECIES[bp.species];
      const swimY =
        bp.species === 'crystal_shark' ? WATER_LEVEL - 0.14 : WATER_LEVEL - 0.35;
      const home = new THREE.Vector3(bp.pos[0], swimY, bp.pos[1]);
      const rig = createCreatureModel(bp.species);
      rig.root.position.copy(home);
      this.scene.add(rig.root);

      this.entities.push({
        id: `aquatic_${bp.species}_${idx}`,
        species: bp.species,
        behaviorRole: bp.species === 'crystal_shark' ? 'territorial_charge' : 'flee',
        position: home.clone(),
        home,
        target: home.clone(),
        yaw: Math.random() * Math.PI * 2,
        hp: info.maxHp,
        maxHp: info.maxHp,
        state: 'patrol',
        stateTimer: 2 + Math.random() * 2,
        hitFlashTimer: 0,
        respawnTimer: 0,
        rig,
      });
    });
  }

  private pickAquaticTarget(e: AquaticCreature): void {
    // Pick nearby underwater waypoint inside lake or river
    if (e.home.z >= 45 && Math.random() < 0.7) {
      const wp = RIVER_WAYPOINTS[Math.floor(Math.random() * (RIVER_WAYPOINTS.length - 1))];
      const tx = wp[0] + (Math.random() - 0.5) * 4.5;
      const tz = wp[1] + (Math.random() - 0.5) * 4.5;
      if (isWaterAt(tx, tz).depth > 0.35) {
        e.target.set(tx, e.position.y, tz);
        return;
      }
    }
    for (let attempt = 0; attempt < 6; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 3 + Math.random() * (e.species === 'crystal_shark' ? 12 : 7);
      const tx = e.home.x + Math.cos(ang) * rad;
      const tz = e.home.z + Math.sin(ang) * rad;
      const w = isWaterAt(tx, tz);
      const minDepth = e.species === 'crystal_shark' ? 0.75 : 0.28;
      if (w.inWater && w.depth >= minDepth) {
        e.target.set(tx, e.position.y, tz);
        return;
      }
    }
    e.target.copy(e.home);
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    playerInWater: boolean,
    onDiscover: (species: CreatureSpeciesId) => void,
    onPlayerBitten: (amount: number, sourceName: string) => void,
    onSharkRoar?: (pos: THREE.Vector3) => void,
  ): void {
    for (const e of this.entities) {
      if (e.state === 'dead') {
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0) {
          e.hp = e.maxHp;
          e.position.copy(e.home);
          e.state = 'patrol';
          e.rig.root.visible = true;
        }
        continue;
      }

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        const sq = Math.sin((e.hitFlashTimer / 0.25) * Math.PI) * 0.16;
        e.rig.body.scale.set(1 + sq, 1 - sq * 0.65, 1 + sq);
      } else {
        e.rig.body.scale.setScalar(1);
      }

      const info = CREATURE_SPECIES[e.species];
      const distToPlayer = Math.hypot(playerPos.x - e.position.x, playerPos.z - e.position.z);

      if (distToPlayer < 16) {
        onDiscover(e.species);
      }

      let moveSpeed = info.speed * 0.55;

      if (e.species === 'river_trout') {
        // Check if player splashes close or a patrolling shark cruises right next to the trout
        const startledByPlayer = playerInWater && distToPlayer < 6.5;
        if (startledByPlayer && e.state !== 'flee') {
          e.state = 'flee';
          e.stateTimer = 2.0;
          const ax = e.position.x - playerPos.x;
          const az = e.position.z - playerPos.z;
          const len = Math.max(0.01, Math.hypot(ax, az));
          e.target.set(
            e.position.x + (ax / len) * 9,
            e.position.y,
            e.position.z + (az / len) * 9,
          );
        }
      } else {
        // Crystal Shark territorial_charge against swimmers
        if (playerInWater && distToPlayer < 20 && e.state !== 'charge' && e.state !== 'alert') {
          e.state = 'alert';
          e.stateTimer = 0.65;
          onSharkRoar?.(e.position);
        } else if (!playerInWater && (e.state === 'alert' || e.state === 'charge')) {
          e.state = 'patrol';
          this.pickAquaticTarget(e);
        }
      }

      if (e.state === 'alert') {
        moveSpeed = info.speed * 0.7;
        const dx = playerPos.x - e.position.x;
        const dz = playerPos.z - e.position.z;
        e.yaw = lerpAngle(e.yaw, Math.atan2(dx, dz), dt * 7);
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'charge';
          e.stateTimer = 3.2;
        }
      } else if (e.state === 'charge') {
        moveSpeed = info.speed * 1.42;
        const dx = playerPos.x - e.position.x;
        const dz = playerPos.z - e.position.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        e.yaw = lerpAngle(e.yaw, Math.atan2(dx, dz), dt * 6);
        if (dist < 2.0 && playerInWater) {
          onPlayerBitten(info.damage, info.name);
          e.state = 'patrol';
          e.stateTimer = 2.4;
          this.pickAquaticTarget(e);
        } else if (!playerInWater || dist > 26 || e.stateTimer <= 0) {
          e.state = 'patrol';
          this.pickAquaticTarget(e);
          e.stateTimer = 3.0;
        } else {
          e.stateTimer -= dt;
          const nx = e.position.x + (dx / dist) * moveSpeed * dt;
          const nz = e.position.z + (dz / dist) * moveSpeed * dt;
          if (isWaterAt(nx, nz).depth >= 0.35) {
            e.position.x = nx;
            e.position.z = nz;
          }
        }
      } else {
        if (e.state === 'flee') {
          moveSpeed = info.speed * 1.35;
        } else if (e.state === 'forage') {
          moveSpeed = info.speed * 0.25;
        }
        const dx = e.target.x - e.position.x;
        const dz = e.target.z - e.position.z;
        const dist = Math.hypot(dx, dz);
        e.stateTimer -= dt;
        if (dist < 0.9 || e.stateTimer <= 0) {
          e.state = e.species === 'river_trout' && Math.random() < 0.4 ? 'forage' : 'patrol';
          this.pickAquaticTarget(e);
          e.stateTimer = e.state === 'forage' ? 2.5 : 3 + Math.random() * 3;
        } else {
          const step = Math.min(dist, moveSpeed * dt);
          const nx = e.position.x + (dx / dist) * step;
          const nz = e.position.z + (dz / dist) * step;
          const w = isWaterAt(nx, nz);
          const minDepth = e.species === 'crystal_shark' ? 0.5 : 0.16;
          if (w.inWater && w.depth >= minDepth) {
            e.position.x = nx;
            e.position.z = nz;
          } else {
            this.pickAquaticTarget(e);
          }
          e.yaw = lerpAngle(e.yaw, Math.atan2(dx, dz), dt * 5.5);
        }
      }

      const bedY = groundHeightAt(e.position.x, e.position.z);
      const surfaceTarget =
        e.species === 'crystal_shark'
          ? Math.max(bedY + 0.55, WATER_LEVEL - 0.14)
          : Math.max(bedY + 0.25, WATER_LEVEL - 0.34);
      e.position.y = Math.min(WATER_LEVEL - 0.08, surfaceTarget);

      e.rig.root.position.copy(e.position);
      e.rig.root.rotation.y = e.yaw;
      animateCreatureRig(e.rig, e.species, moveSpeed, elapsed, e.state);
    }
  }

  public findCatchableFish(playerPos: THREE.Vector3, maxRange = 6.2): AquaticCreature | null {
    let best: AquaticCreature | null = null;
    let bestD = maxRange;
    for (const e of this.entities) {
      if (e.state === 'dead' || e.species !== 'river_trout') continue;
      const d = Math.hypot(playerPos.x - e.position.x, playerPos.z - e.position.z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  public catchFish(fish: AquaticCreature): { itemId: string; quantity: number }[] {
    fish.state = 'dead';
    fish.respawnTimer = 28;
    fish.rig.root.visible = false;
    return [{ itemId: 'raw_fish', quantity: 1 }];
  }

  public damageAquatic(
    entity: AquaticCreature,
    damage: number,
    knockbackDir: THREE.Vector3,
  ): { killed: boolean; drops: { itemId: string; quantity: number }[] } {
    entity.hp = Math.max(0, entity.hp - damage);
    entity.hitFlashTimer = 0.25;
    const nx = entity.position.x + knockbackDir.x * 1.1;
    const nz = entity.position.z + knockbackDir.z * 1.1;
    if (isWaterAt(nx, nz).inWater) {
      entity.position.x = nx;
      entity.position.z = nz;
    }

    const info = CREATURE_SPECIES[entity.species];
    if (entity.hp <= 0) {
      entity.state = 'dead';
      entity.respawnTimer = 42;
      entity.rig.root.visible = false;
      const drops = info.drops.map((d) => ({
        itemId: d.itemId,
        quantity: d.min + Math.floor(Math.random() * (d.max - d.min + 1)),
      }));
      return { killed: true, drops };
    }

    if (entity.species === 'crystal_shark') {
      entity.state = 'charge';
      entity.stateTimer = 3.0;
    } else {
      entity.state = 'flee';
      entity.stateTimer = 2.4;
      entity.target.set(
        entity.position.x + knockbackDir.x * 12,
        entity.position.y,
        entity.position.z + knockbackDir.z * 12,
      );
    }
    return { killed: false, drops: [] };
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
