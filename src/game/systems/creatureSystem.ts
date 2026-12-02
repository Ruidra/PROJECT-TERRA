import * as THREE from 'three';
import { CREATURE_SPECIES } from '../data/quests';
import {
  animateCreatureRig,
  createCreatureModel,
  CreatureVisualRig,
} from '../models/creatureModels';
import { CreatureSpeciesId } from '../types/game';
import { groundHeightAt, WATER_LEVEL } from '../world/terrain';

export interface ActiveCreature {
  id: string;
  species: CreatureSpeciesId;
  position: THREE.Vector3;
  home: THREE.Vector3;
  target: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'patrol' | 'flee' | 'windup' | 'charge' | 'dead';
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
];

export class CreatureManager {
  public creatures: ActiveCreature[] = [];

  constructor(private scene: THREE.Scene) {
    SPAWN_BLUEPRINTS.forEach((bp, idx) => {
      const info = CREATURE_SPECIES[bp.species];
      const y = Math.max(WATER_LEVEL + 0.5, groundHeightAt(bp.pos[0], bp.pos[1]));
      const home = new THREE.Vector3(bp.pos[0], y, bp.pos[1]);
      const rig = createCreatureModel(bp.species);
      rig.root.position.copy(home);
      this.scene.add(rig.root);

      this.creatures.push({
        id: `creature_${bp.species}_${idx}`,
        species: bp.species,
        position: home.clone(),
        home,
        target: home.clone(),
        yaw: Math.random() * Math.PI * 2,
        hp: info.maxHp,
        maxHp: info.maxHp,
        state: 'idle',
        stateTimer: 1 + Math.random() * 3,
        hitFlashTimer: 0,
        respawnTimer: 0,
        rig,
      });
    });
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    onDiscover: (species: CreatureSpeciesId) => void,
    onPlayerDamaged: (amount: number, sourceName: string) => void,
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
        c.hitFlashTimer -= dt;
        c.rig.body.scale.setScalar(1 + Math.sin(c.hitFlashTimer * 30) * 0.08);
      } else {
        c.rig.body.scale.setScalar(1);
      }

      const info = CREATURE_SPECIES[c.species];
      const distToPlayer = c.position.distanceTo(playerPos);

      // Proximity discovery into Exploration Journal
      if (distToPlayer < 16) {
        onDiscover(c.species);
      }

      // Behavioral AI
      let moveSpeed = 0;
      if (info.temperament === 'timid' || info.temperament === 'elusive') {
        const alertRadius = info.temperament === 'elusive' ? 11 : 9;
        if (distToPlayer < alertRadius) {
          c.state = 'flee';
          const awayX = c.position.x - playerPos.x;
          const awayZ = c.position.z - playerPos.z;
          const len = Math.max(0.01, Math.hypot(awayX, awayZ));
          c.target.set(
            c.position.x + (awayX / len) * 12,
            c.position.y,
            c.position.z + (awayZ / len) * 12,
          );
          c.stateTimer = 2.0;
        }
      } else if (info.temperament === 'territorial') {
        if (distToPlayer < 12 && c.state !== 'windup' && c.state !== 'charge') {
          c.state = 'windup';
          c.stateTimer = 0.85; // visible telegraph before lunge
        }
      }

      if (c.state === 'idle') {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          const angle = Math.random() * Math.PI * 2;
          const rad = 4 + Math.random() * 10;
          c.target.set(
            c.home.x + Math.cos(angle) * rad,
            c.home.y,
            c.home.z + Math.sin(angle) * rad,
          );
          c.state = 'patrol';
          c.stateTimer = 3 + Math.random() * 3;
        }
      } else if (c.state === 'patrol' || c.state === 'flee') {
        moveSpeed = c.state === 'flee' ? info.speed * 1.15 : info.speed * 0.55;
        const dx = c.target.x - c.position.x;
        const dz = c.target.z - c.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.8 || c.stateTimer <= 0) {
          c.state = 'idle';
          c.stateTimer = 1.5 + Math.random() * 3;
        } else {
          c.stateTimer -= dt;
          const step = Math.min(dist, moveSpeed * dt);
          const nx = c.position.x + (dx / dist) * step;
          const nz = c.position.z + (dz / dist) * step;
          const ny = groundHeightAt(nx, nz);
          if (ny > WATER_LEVEL + 0.1 || c.species === 'skyfin_finch' || c.species === 'astral_lumina') {
            c.position.set(nx, Math.max(WATER_LEVEL + 0.15, ny), nz);
          }
          const targetYaw = Math.atan2(dx, dz);
          c.yaw = lerpAngle(c.yaw, targetYaw, dt * 7);
        }
      } else if (c.state === 'windup') {
        // Face player & telegraph stomp
        const dx = playerPos.x - c.position.x;
        const dz = playerPos.z - c.position.z;
        c.yaw = lerpAngle(c.yaw, Math.atan2(dx, dz), dt * 9);
        c.rig.body.position.y = Math.abs(Math.sin(elapsed * 18)) * 0.15;
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.state = 'charge';
          c.stateTimer = 1.4;
        }
      } else if (c.state === 'charge') {
        moveSpeed = info.speed * 1.45;
        const dx = playerPos.x - c.position.x;
        const dz = playerPos.z - c.position.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        c.yaw = lerpAngle(c.yaw, Math.atan2(dx, dz), dt * 6);
        if (dist < 2.2) {
          onPlayerDamaged(info.damage, info.name);
          c.state = 'idle';
          c.stateTimer = 2.2;
        } else if (dist > 18 || c.stateTimer <= 0) {
          c.state = 'patrol';
          c.target.copy(c.home);
          c.stateTimer = 3.0;
        } else {
          c.stateTimer -= dt;
          const nx = c.position.x + (dx / dist) * moveSpeed * dt;
          const nz = c.position.z + (dz / dist) * moveSpeed * dt;
          c.position.set(nx, Math.max(WATER_LEVEL + 0.2, groundHeightAt(nx, nz)), nz);
        }
      }

      c.rig.root.position.copy(c.position);
      c.rig.root.rotation.y = c.yaw;
      animateCreatureRig(c.rig, c.species, moveSpeed, elapsed);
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
      WATER_LEVEL + 0.2,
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

    if (info.temperament === 'territorial') {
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
