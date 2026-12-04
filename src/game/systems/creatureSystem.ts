import * as THREE from 'three';
import { CREATURE_SPECIES, getBehaviorRoleForClassification } from '../data/quests';
import {
  animateCreatureRig,
  createCreatureModel,
  CreatureVisualRig,
} from '../models/creatureModels';
import { CreatureBehaviorRole, CreatureSpeciesId } from '../types/game';
import { groundHeightAt, RIVER_WAYPOINTS, WATER_LEVEL } from '../world/terrain';

export interface ActiveCreature {
  id: string;
  species: CreatureSpeciesId;
  behaviorRole: CreatureBehaviorRole;
  position: THREE.Vector3;
  home: THREE.Vector3;
  target: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'patrol' | 'forage' | 'alert' | 'flee' | 'windup' | 'charge' | 'dead';
  stateTimer: number;
  hitFlashTimer: number;
  respawnTimer: number;
  rig: CreatureVisualRig;
}

const SPAWN_BLUEPRINTS: { species: CreatureSpeciesId; pos: [number, number] }[] = [
  { species: 'moss_pika', pos: [-16, 18] },
  { species: 'moss_pika', pos: [-28, 4] },
  { species: 'moss_pika', pos: [-14, -12] },
  { species: 'skyfin_finch', pos: [-12, 22] },
  { species: 'skyfin_finch', pos: [14, 18] },
  { species: 'skyfin_finch', pos: [26, 34] },
  { species: 'sylvan_stag', pos: [-32, 16] },
  { species: 'sylvan_stag', pos: [-20, -24] },
  { species: 'sylvan_stag', pos: [12, -16] },
  { species: 'terradon_crusher', pos: [-8, -62] },
  { species: 'terradon_crusher', pos: [-34, -66] },
  { species: 'astral_lumina', pos: [-54, 52] },
  { species: 'astral_lumina', pos: [42, 25] },
  { species: 'meadow_fox', pos: [-22, 28] },
  { species: 'meadow_fox', pos: [20, 42] },
  { species: 'wild_boar', pos: [-40, -10] },
  { species: 'wild_boar', pos: [-34, 44] },
  { species: 'timber_wolf', pos: [-46, -44] },
  { species: 'timber_wolf', pos: [34, -36] },
  { species: 'river_otter', pos: [34, 58] },
  { species: 'river_otter', pos: [22, 82] },
];

export class CreatureManager {
  public creatures: ActiveCreature[] = [];

  constructor(private scene: THREE.Scene) {
    SPAWN_BLUEPRINTS.forEach((bp, idx) => {
      const info = CREATURE_SPECIES[bp.species];
      const y = Math.max(WATER_LEVEL + 0.35, groundHeightAt(bp.pos[0], bp.pos[1]));
      const home = new THREE.Vector3(bp.pos[0], y, bp.pos[1]);
      const rig = createCreatureModel(bp.species);
      rig.root.position.copy(home);
      this.scene.add(rig.root);

      const behaviorRole =
        info.behaviorRole ?? getBehaviorRoleForClassification(info.classification);

      this.creatures.push({
        id: `creature_${bp.species}_${idx}`,
        species: bp.species,
        behaviorRole,
        position: home.clone(),
        home,
        target: home.clone(),
        yaw: Math.random() * Math.PI * 2,
        hp: info.maxHp,
        maxHp: info.maxHp,
        state: 'idle',
        stateTimer: 1 + Math.random() * 2.5,
        hitFlashTimer: 0,
        respawnTimer: 0,
        rig,
      });
    });
  }

  private pickForageTarget(c: ActiveCreature, forageSpots?: THREE.Vector3[]): void {
    // Semi-aquatic otters forage near Emerald River banks
    if (c.species === 'river_otter') {
      const wp = RIVER_WAYPOINTS[Math.floor(Math.random() * (RIVER_WAYPOINTS.length - 1))];
      const ang = Math.random() * Math.PI * 2;
      const rx = wp[0] + Math.cos(ang) * 6.5;
      const rz = wp[1] + Math.sin(ang) * 6.5;
      c.target.set(rx, Math.max(WATER_LEVEL + 0.1, groundHeightAt(rx, rz)), rz);
      return;
    }

    if (forageSpots && forageSpots.length > 0) {
      let bestSpot: THREE.Vector3 | null = null;
      let bestDistSq = 28 * 28;
      for (let i = 0; i < forageSpots.length; i++) {
        const sp = forageSpots[i];
        const dx = sp.x - c.home.x;
        const dz = sp.z - c.home.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq && Math.random() < 0.65) {
          bestDistSq = dSq;
          bestSpot = sp;
        }
      }
      if (bestSpot) {
        c.target.set(
          bestSpot.x + (Math.random() - 0.5) * 1.6,
          bestSpot.y,
          bestSpot.z + (Math.random() - 0.5) * 1.6,
        );
        return;
      }
    }

    const angle = Math.random() * Math.PI * 2;
    const rad = 4 + Math.random() * 10;
    c.target.set(
      c.home.x + Math.cos(angle) * rad,
      c.home.y,
      c.home.z + Math.sin(angle) * rad,
    );
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    onDiscover: (species: CreatureSpeciesId) => void,
    onPlayerDamaged: (amount: number, sourceName: string) => void,
    forageSpots?: THREE.Vector3[],
    onAggressiveRoar?: (species: CreatureSpeciesId, pos: THREE.Vector3) => void,
  ): void {
    for (const c of this.creatures) {
      if (c.state === 'dead') {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.hp = c.maxHp;
          c.position.copy(c.home);
          c.state = 'idle';
          c.rig.root.visible = true;
        }
        continue;
      }

      if (c.hitFlashTimer > 0) {
        c.hitFlashTimer = Math.max(0, c.hitFlashTimer - dt);
        const sq = Math.sin((c.hitFlashTimer / 0.25) * Math.PI) * 0.16;
        c.rig.body.scale.set(1 + sq, 1 - sq * 0.65, 1 + sq);
      } else {
        c.rig.body.scale.setScalar(1);
      }

      const info = CREATURE_SPECIES[c.species];
      const distToPlayer = c.position.distanceTo(playerPos);

      // Proximity discovery into Exploration Journal
      if (distToPlayer < 16) {
        onDiscover(c.species);
      }

      // Classification-driven reaction to player presence:
      // 1) 'flee' species perk head briefly in 'alert' then sprint away
      // 2) 'territorial_charge' species warn via 'windup' then lunge-charge
      // 3) 'forage' species graze around bushes/crystals/banks & gently keep a personal buffer
      let moveSpeed = 0;
      if (c.behaviorRole === 'flee') {
        const alertRadius = info.temperament === 'elusive' ? 12 : 9.5;
        if (distToPlayer < alertRadius && c.state !== 'flee') {
          if (c.state !== 'alert' && distToPlayer > 5.5) {
            c.state = 'alert';
            c.stateTimer = 0.35;
          } else {
            c.state = 'flee';
            const awayX = c.position.x - playerPos.x;
            const awayZ = c.position.z - playerPos.z;
            const len = Math.max(0.01, Math.hypot(awayX, awayZ));
            c.target.set(
              c.position.x + (awayX / len) * 14,
              c.position.y,
              c.position.z + (awayZ / len) * 14,
            );
            c.stateTimer = 2.2;
          }
        }
      } else if (c.behaviorRole === 'territorial_charge') {
        const aggroRange = c.species === 'timber_wolf' ? 14 : 11.5;
        if (distToPlayer < aggroRange && c.state !== 'windup' && c.state !== 'charge') {
          c.state = 'windup';
          c.stateTimer = c.species === 'timber_wolf' ? 0.65 : 0.85;
          onAggressiveRoar?.(c.species, c.position);
        }
      } else {
        // 'forage' classification: keeps a calm 4.5m buffer while otherwise grazing
        if (distToPlayer < 4.5 && c.state !== 'flee') {
          c.state = 'flee';
          const awayX = c.position.x - playerPos.x;
          const awayZ = c.position.z - playerPos.z;
          const len = Math.max(0.01, Math.hypot(awayX, awayZ));
          c.target.set(
            c.position.x + (awayX / len) * 7.5,
            c.position.y,
            c.position.z + (awayZ / len) * 7.5,
          );
          c.stateTimer = 1.4;
        }
      }

      if (c.state === 'idle') {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          this.pickForageTarget(c, forageSpots);
          c.state = 'patrol';
          c.stateTimer = 3.5 + Math.random() * 3.5;
        }
      } else if (c.state === 'alert') {
        // Brief startled freeze facing toward the player before bolting
        const dx = playerPos.x - c.position.x;
        const dz = playerPos.z - c.position.z;
        c.yaw = lerpAngle(c.yaw, Math.atan2(dx, dz), dt * 10);
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.state = 'flee';
          const awayX = c.position.x - playerPos.x;
          const awayZ = c.position.z - playerPos.z;
          const len = Math.max(0.01, Math.hypot(awayX, awayZ));
          c.target.set(
            c.position.x + (awayX / len) * 14,
            c.position.y,
            c.position.z + (awayZ / len) * 14,
          );
          c.stateTimer = 2.4;
        }
      } else if (c.state === 'forage') {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.state = 'idle';
          c.stateTimer = 1.2 + Math.random() * 2.2;
        }
      } else if (c.state === 'patrol' || c.state === 'flee') {
        moveSpeed = c.state === 'flee' ? info.speed * 1.18 : info.speed * 0.55;
        const dx = c.target.x - c.position.x;
        const dz = c.target.z - c.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.9 || c.stateTimer <= 0) {
          if (c.state === 'patrol' && c.behaviorRole === 'forage') {
            c.state = 'forage';
            c.stateTimer = 3.0 + Math.random() * 2.5;
          } else {
            c.state = 'idle';
            c.stateTimer = 1.5 + Math.random() * 2.5;
          }
        } else {
          c.stateTimer -= dt;
          const step = Math.min(dist, moveSpeed * dt);
          const nx = c.position.x + (dx / dist) * step;
          const nz = c.position.z + (dz / dist) * step;
          const ny = groundHeightAt(nx, nz);
          const allowsShallowWater =
            c.species === 'skyfin_finch' ||
            c.species === 'astral_lumina' ||
            c.species === 'river_otter';
          if (ny > WATER_LEVEL + 0.05 || allowsShallowWater) {
            c.position.set(
              nx,
              c.species === 'river_otter' ? Math.max(WATER_LEVEL - 0.15, ny) : Math.max(WATER_LEVEL + 0.12, ny),
              nz,
            );
          }
          const targetYaw = Math.atan2(dx, dz);
          c.yaw = lerpAngle(c.yaw, targetYaw, dt * 7.5);
        }
      } else if (c.state === 'windup') {
        // Face player & telegraph stomp/snarl
        const dx = playerPos.x - c.position.x;
        const dz = playerPos.z - c.position.z;
        c.yaw = lerpAngle(c.yaw, Math.atan2(dx, dz), dt * 9);
        c.rig.body.position.y = Math.abs(Math.sin(elapsed * 18)) * 0.14;
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.state = 'charge';
          c.stateTimer = 1.8;
        }
      } else if (c.state === 'charge') {
        moveSpeed = info.speed * 1.45;
        const dx = playerPos.x - c.position.x;
        const dz = playerPos.z - c.position.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        c.yaw = lerpAngle(c.yaw, Math.atan2(dx, dz), dt * 7);
        if (dist < 2.2) {
          onPlayerDamaged(info.damage, info.name);
          c.state = 'idle';
          c.stateTimer = 2.0;
        } else if (dist > 20 || c.stateTimer <= 0) {
          c.state = 'patrol';
          c.target.copy(c.home);
          c.stateTimer = 3.0;
        } else {
          c.stateTimer -= dt;
          const nx = c.position.x + (dx / dist) * moveSpeed * dt;
          const nz = c.position.z + (dz / dist) * moveSpeed * dt;
          c.position.set(nx, Math.max(WATER_LEVEL + 0.15, groundHeightAt(nx, nz)), nz);
        }
      }

      const prevYaw = c.yaw;
      c.rig.root.position.copy(c.position);
      c.rig.root.rotation.y = c.yaw;

      const targetPitch =
        c.state === 'windup'
          ? -0.14
          : c.state === 'charge'
            ? 0.12
            : c.state === 'forage'
              ? 0.08
              : moveSpeed > 0.3
                ? 0.04
                : 0;
      c.rig.body.rotation.x = THREE.MathUtils.damp(c.rig.body.rotation.x, targetPitch, 9, dt);
      const bank = THREE.MathUtils.clamp(-(c.yaw - prevYaw) * 0.5, -0.16, 0.16);
      c.rig.body.rotation.z = THREE.MathUtils.damp(c.rig.body.rotation.z, bank, 8, dt);

      animateCreatureRig(c.rig, c.species, moveSpeed, elapsed, c.state);
    }
  }

  public damageCreature(
    creature: ActiveCreature,
    damage: number,
    knockbackDir: THREE.Vector3,
  ): { killed: boolean; drops: { itemId: string; quantity: number }[] } {
    creature.hp = Math.max(0, creature.hp - damage);
    creature.hitFlashTimer = 0.25;
    creature.position.x += knockbackDir.x * 1.1;
    creature.position.z += knockbackDir.z * 1.1;
    creature.position.y = Math.max(
      WATER_LEVEL + 0.15,
      groundHeightAt(creature.position.x, creature.position.z),
    );

    const info = CREATURE_SPECIES[creature.species];
    if (creature.hp <= 0) {
      creature.state = 'dead';
      creature.respawnTimer = 45;
      creature.rig.root.visible = false;
      const drops = info.drops.map((d) => ({
        itemId: d.itemId,
        quantity: d.min + Math.floor(Math.random() * (d.max - d.min + 1)),
      }));
      return { killed: true, drops };
    }

    if (creature.behaviorRole === 'territorial_charge') {
      creature.state = 'windup';
      creature.stateTimer = 0.5;
    } else {
      creature.state = 'flee';
      creature.stateTimer = 2.5;
      creature.target.set(
        creature.position.x + knockbackDir.x * 14,
        creature.position.y,
        creature.position.z + knockbackDir.z * 14,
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
