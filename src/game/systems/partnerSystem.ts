import * as THREE from 'three';
import {
  animateNpcRig,
  createNpcModel,
  NpcVisualRig,
  updateNpcExpression,
} from '../models/npcModel';
import {
  NpcActivityState,
  PartnerBehaviorMode,
  PartnerState,
  WeatherType,
} from '../types/game';
import {
  HOME_BOUNDS,
  isPointInsideHomestead,
  resolveHomeCollisions,
} from '../world/homestead';
import { groundHeightAt } from '../world/terrain';

export class PartnerManager {
  public rig: NpcVisualRig;
  public position: THREE.Vector3;
  public yaw: number;
  public mode: PartnerBehaviorMode = 'routine';
  public currentActivity = 'At Homestead';
  public insideHouse = true;
  public doorTriggerTimer = 0;

  private actionTimer = 0;
  private isTalking = false;

  constructor(
    private scene: THREE.Scene,
    initialPartner: PartnerState,
  ) {
    this.rig = createNpcModel(initialPartner.appearance);
    this.position = new THREE.Vector3(...initialPartner.position);
    this.yaw = initialPartner.yaw;
    this.mode = initialPartner.mode === 'sleeping' ? 'routine' : initialPartner.mode;
    this.insideHouse = isPointInsideHomestead(this.position.x, this.position.z);
    this.currentActivity = initialPartner.currentActivity;
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    this.scene.add(this.rig.root);
  }

  public rebuildAppearance(partner: PartnerState): void {
    this.scene.remove(this.rig.root);
    this.rig = createNpcModel(partner.appearance);
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    this.scene.add(this.rig.root);
  }

  public setTalking(talking: boolean): void {
    this.isTalking = talking;
  }

  public triggerTimedMode(
    mode: PartnerBehaviorMode,
    durationSec: number,
    activityLabel: string,
  ): void {
    this.mode = mode;
    this.actionTimer = durationSec;
    this.currentActivity = activityLabel;
  }

  public setPersistentMode(mode: PartnerBehaviorMode, activityLabel: string): void {
    this.mode = mode;
    this.actionTimer = 0;
    this.currentActivity = activityLabel;
  }

  public snapToSleepInBed(): void {
    this.mode = 'sleeping';
    this.actionTimer = 0;
    this.insideHouse = true;
    this.position.copy(HOME_BOUNDS.partnerSleepPos);
    this.yaw = 0;
    this.currentActivity = 'Sleeping in Bedroom';
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
  }

  public update(
    dt: number,
    elapsed: number,
    worldTime: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    playerInside: boolean,
    partnerState: PartnerState,
    effectiveWeather: WeatherType = 'clear',
    rainIntensity = 0,
  ): void {
    if (this.doorTriggerTimer > 0) {
      this.doorTriggerTimer = Math.max(0, this.doorTriggerTimer - dt);
    }

    if (this.actionTimer > 0) {
      this.actionTimer -= dt;
      if (this.actionTimer <= 0) {
        this.actionTimer = 0;
        if (this.mode === 'hugging' || this.mode === 'dancing' || this.mode === 'sunset') {
          this.mode = 'routine';
        }
      }
    }

    const distPlayer = this.position.distanceTo(playerPos);
    this.rig.moodIndicator.visible = distPlayer < 10 && !this.isTalking && this.mode !== 'sleeping';
    this.rig.moodIndicator.rotation.y = elapsed * 2;

    let targetPos = this.position.clone();
    let targetYaw = this.yaw;
    let desiredActivityState: NpcActivityState = 'idle';
    let speed = 0;
    let skipCollision = false;

    if (this.isTalking) {
      targetYaw = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      desiredActivityState = 'talk';
      this.currentActivity = 'Talking with you';
    } else if (this.mode === 'hugging') {
      // Step right in front of player and embrace
      const fwdX = Math.sin(playerYaw);
      const fwdZ = Math.cos(playerYaw);
      targetPos.set(playerPos.x + fwdX * 0.68, playerPos.y, playerPos.z + fwdZ * 0.68);
      targetYaw = Math.atan2(-fwdX, -fwdZ);
      skipCollision = true;
      this.moveToward(targetPos, targetYaw, 3.2, dt, skipCollision);
      this.rig.bodyPivot.position.y = THREE.MathUtils.damp(this.rig.bodyPivot.position.y, 0.02, 8, dt);
      this.rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.rig.leftArmPivot.rotation.x, -1.05, 10, dt);
      this.rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(this.rig.rightArmPivot.rotation.x, -1.05, 10, dt);
      this.rig.leftArmPivot.rotation.z = THREE.MathUtils.damp(this.rig.leftArmPivot.rotation.z, 0.28, 10, dt);
      this.rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(this.rig.rightArmPivot.rotation.z, -0.28, 10, dt);
      updateNpcExpression(this.rig, 'joyful', 'greet');
      this.syncTransform();
      return;
    } else if (this.mode === 'dancing') {
      const fwdX = Math.sin(playerYaw);
      const fwdZ = Math.cos(playerYaw);
      targetPos.set(playerPos.x + fwdX * 1.15, playerPos.y, playerPos.z + fwdZ * 1.15);
      skipCollision = true;
      this.moveToward(targetPos, playerYaw + elapsed * 2.2, 3.0, dt, skipCollision);
      this.rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 6.4)) * 0.08;
      this.rig.leftLegPivot.rotation.x = Math.sin(elapsed * 6.4) * 0.32;
      this.rig.rightLegPivot.rotation.x = -Math.sin(elapsed * 6.4) * 0.32;
      this.rig.leftArmPivot.rotation.x = -0.85 + Math.sin(elapsed * 3.2) * 0.35;
      this.rig.rightArmPivot.rotation.x = -0.85 - Math.sin(elapsed * 3.2) * 0.35;
      this.rig.leftArmPivot.rotation.z = 0.45;
      this.rig.rightArmPivot.rotation.z = -0.45;
      updateNpcExpression(this.rig, 'joyful', 'greet');
      this.syncTransform();
      return;
    } else if (this.mode === 'hold_hands' || this.mode === 'follow') {
      const isHands = this.mode === 'hold_hands';
      const rightX = Math.cos(playerYaw);
      const rightZ = -Math.sin(playerYaw);
      const sideOffset = isHands ? 0.72 : 1.45;
      const backOffset = isHands ? 0.05 : -0.95;
      targetPos.set(
        playerPos.x + rightX * sideOffset + Math.sin(playerYaw) * backOffset,
        playerPos.y,
        playerPos.z + rightZ * sideOffset + Math.cos(playerYaw) * backOffset,
      );
      this.currentActivity = isHands ? 'Holding Hands Together' : 'Exploring Together';

      // Use doorway routing if crossing between outdoors and indoors
      const needsDoorRoute = this.insideHouse !== playerInside;
      const res = this.navigateToward(
        targetPos,
        playerYaw,
        dt,
        needsDoorRoute,
        isHands ? 4.8 : 4.2,
      );
      speed = res.speed;
      desiredActivityState = speed > 3.6 ? 'run' : speed > 0.25 ? 'walk' : 'idle';
      if (isHands && speed <= 0.25) {
        this.yaw = lerpAngle(this.yaw, playerYaw, dt * 8);
      }
    } else if (this.mode === 'sitting') {
      targetPos.copy(HOME_BOUNDS.sofaPartnerSeat);
      targetYaw = Math.PI;
      this.currentActivity = 'Sitting Together on Sofa';
      const res = this.navigateToward(targetPos, targetYaw, dt, !this.insideHouse, 3.2, true);
      speed = res.speed;
      desiredActivityState = speed > 0.25 ? 'walk' : 'sit';
    } else if (this.mode === 'eating') {
      targetPos.copy(HOME_BOUNDS.diningPartnerSeat);
      targetYaw = 0;
      this.currentActivity = 'Sharing a Meal Together';
      const res = this.navigateToward(targetPos, targetYaw, dt, !this.insideHouse, 3.2, true);
      speed = res.speed;
      desiredActivityState = speed > 0.25 ? 'walk' : 'sit';
    } else if (this.mode === 'sunset') {
      targetPos.copy(HOME_BOUNDS.porchPartnerSunsetPos);
      targetYaw = Math.PI * 0.15;
      this.currentActivity = 'Watching the Sky Together';
      const res = this.navigateToward(targetPos, targetYaw, dt, this.insideHouse, 3.2, false);
      speed = res.speed;
      desiredActivityState = speed > 0.25 ? 'walk' : 'idle';
    } else if (this.mode === 'sleeping') {
      targetPos.copy(HOME_BOUNDS.partnerSleepPos);
      targetYaw = 0;
      this.currentActivity = 'Sleeping in Bedroom';
      const dBed = Math.hypot(this.position.x - targetPos.x, this.position.z - targetPos.z);
      if (dBed > 0.45) {
        const res = this.navigateToward(targetPos, targetYaw, dt, !this.insideHouse, 3.4, true);
        speed = res.speed;
        desiredActivityState = 'walk';
      } else {
        this.position.copy(HOME_BOUNDS.partnerSleepPos);
        this.yaw = 0;
        desiredActivityState = 'sleep';
      }
    } else {
      // Full 24h Dynamic Daily Routine
      let routineInside = true;
      let routineState: NpcActivityState = 'idle';
      const isSevereWeather =
        effectiveWeather === 'thunderstorm' ||
        effectiveWeather === 'heavy_rain' ||
        effectiveWeather === 'snow' ||
        effectiveWeather === 'frost';

      if (worldTime >= 6.0 && worldTime < 8.5) {
        targetPos.copy(HOME_BOUNDS.kitchenCookPos);
        targetYaw = Math.PI / 2;
        routineInside = true;
        routineState = 'work';
        this.currentActivity = 'Preparing Morning Breakfast';
      } else if (worldTime >= 8.5 && worldTime < 16.5 && isSevereWeather) {
        targetPos.copy(HOME_BOUNDS.sofaPartnerSeat);
        targetYaw = Math.PI;
        routineInside = true;
        routineState = 'sit';
        this.currentActivity = 'Resting Indoors by Hearth';
      } else if (worldTime >= 8.5 && worldTime < 12.5) {
        targetPos.set(14.5, groundHeightAt(14.5, -9.2), -9.2);
        targetYaw = Math.sin(elapsed * 0.2) * 0.5;
        routineInside = false;
        routineState = 'idle';
        this.currentActivity = 'Visiting Village Plaza';
      } else if (worldTime >= 12.5 && worldTime < 16.5) {
        targetPos.set(27.0, groundHeightAt(27.0, 14.5), 14.5);
        targetYaw = Math.PI * 0.4;
        routineInside = false;
        routineState = 'idle';
        this.currentActivity = 'Strolling by Crystal Lake';
      } else if (worldTime >= 16.5 && worldTime < 19.0) {
        targetPos.copy(HOME_BOUNDS.kitchenCookPos);
        targetYaw = Math.PI / 2;
        routineInside = true;
        routineState = 'work';
        this.currentActivity = 'Cooking Evening Dinner';
      } else if (worldTime >= 19.0 && worldTime < 21.2) {
        targetPos.copy(HOME_BOUNDS.sofaPartnerSeat);
        targetYaw = Math.PI;
        routineInside = true;
        routineState = 'sit';
        this.currentActivity = 'Relaxing by the Hearth';
      } else {
        targetPos.copy(HOME_BOUNDS.partnerSleepPos);
        targetYaw = 0;
        routineInside = true;
        routineState = 'sleep';
        this.currentActivity = 'Sleeping in Bedroom';
      }

      const crossingDoor = this.insideHouse !== routineInside;
      const d = Math.hypot(this.position.x - targetPos.x, this.position.z - targetPos.z);
      if (d > 0.45) {
        const res = this.navigateToward(
          targetPos,
          targetYaw,
          dt,
          crossingDoor,
          d > 14 ? 3.8 : 2.5,
          routineInside && (routineState === 'sit' || routineState === 'sleep'),
        );
        speed = res.speed;
        desiredActivityState = speed > 3.4 ? 'run' : 'walk';
      } else {
        if (routineState === 'sleep') {
          this.position.copy(HOME_BOUNDS.partnerSleepPos);
        } else if (routineState === 'sit') {
          this.position.copy(HOME_BOUNDS.sofaPartnerSeat);
        }
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6);
        desiredActivityState = routineState;
      }
    }

    this.insideHouse = isPointInsideHomestead(this.position.x, this.position.z);
    this.rig.umbrellaGroup.visible =
      !this.insideHouse && this.mode !== 'sleeping' && rainIntensity > 0.25;
    updateNpcExpression(this.rig, partnerState.mood, desiredActivityState);
    animateNpcRig(
      this.rig,
      desiredActivityState,
      speed,
      this.mode === 'cooking' || this.currentActivity.includes('Breakfast') || this.currentActivity.includes('Dinner')
        ? 'cook'
        : 'garden',
      elapsed,
      dt,
    );

    // Subtle holding-hands pose reach when stationary next to player
    if (this.mode === 'hold_hands' && speed < 0.25) {
      this.rig.leftArmPivot.rotation.z = THREE.MathUtils.damp(this.rig.leftArmPivot.rotation.z, 0.28, 8, dt);
      this.rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.rig.leftArmPivot.rotation.x, -0.22, 8, dt);
    } else {
      this.rig.leftArmPivot.rotation.z = THREE.MathUtils.damp(this.rig.leftArmPivot.rotation.z, 0, 8, dt);
    }
    this.rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(this.rig.rightArmPivot.rotation.z, 0, 8, dt);

    this.syncTransform();
  }

  private navigateToward(
    finalTarget: THREE.Vector3,
    finalYaw: number,
    dt: number,
    routeThroughDoor: boolean,
    moveSpeed: number,
    skipFurniture = false,
  ): { speed: number } {
    let navTarget = finalTarget;
    if (routeThroughDoor) {
      const doorWaypoint = this.insideHouse
        ? HOME_BOUNDS.outsideEntryPos
        : HOME_BOUNDS.insideEntryPos;
      const distDoor = Math.hypot(
        this.position.x - HOME_BOUNDS.doorX,
        this.position.z - HOME_BOUNDS.doorZ,
      );
      if (distDoor < 2.2) {
        this.doorTriggerTimer = 1.6;
      }
      navTarget = doorWaypoint;
      skipFurniture = true;
    }

    const res = this.moveToward(navTarget, finalYaw, moveSpeed, dt, skipFurniture);
    return { speed: res };
  }

  private moveToward(
    target: THREE.Vector3,
    idleYaw: number,
    moveSpeed: number,
    dt: number,
    skipFurniture: boolean,
  ): number {
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.22) {
      this.yaw = lerpAngle(this.yaw, idleYaw, dt * 8);
      return 0;
    }

    const step = Math.min(dist, moveSpeed * dt);
    const nx = this.position.x + (dx / dist) * step;
    const nz = this.position.z + (dz / dist) * step;
    const inside = isPointInsideHomestead(nx, nz);
    const ny = inside ? HOME_BOUNDS.floorY : groundHeightAt(nx, nz);

    this.position.set(nx, ny, nz);
    if (inside && !skipFurniture) {
      resolveHomeCollisions(this.position, 0.34, true, false);
    }
    this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), dt * 8);
    return moveSpeed;
  }

  private syncTransform(): void {
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
