import RAPIER from '@dimforge/rapier3d-compat';
import {
  groundHeightAt,
  TERRAIN_SEGMENTS,
  TERRAIN_SIZE,
} from '../world/terrain';

export interface RapierPhysicsContext {
  world: RAPIER.World;
  playerBody: RAPIER.RigidBody;
  playerCollider: RAPIER.Collider;
  controller: RAPIER.KinematicCharacterController;
  buildingColliders: Map<string, RAPIER.Collider[]>;
  stepPlayer: (
    desiredMove: { x: number; y: number; z: number },
    dt: number,
  ) => { x: number; y: number; z: number; grounded: boolean };
  addBuildingCollider: (
    id: string,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ) => void;
  addGreenhouseCollider: (
    id: string,
    x: number,
    y: number,
    z: number,
    rotationY: number,
  ) => void;
  removeBuildingCollider: (id: string) => void;
  setPlayerPosition: (x: number, y: number, z: number) => void;
  dispose: () => void;
}

let rapierReady: Promise<void> | null = null;
function ensureRapierInit(): Promise<void> {
  if (!rapierReady) {
    rapierReady = RAPIER.init();
  }
  return rapierReady;
}

export async function createRapierPhysics(
  initialPos: [number, number, number],
  staticBoxes: { x: number; y: number; z: number; rx: number; ry: number; rz: number }[],
): Promise<RapierPhysicsContext> {
  await ensureRapierInit();

  const world = new RAPIER.World({ x: 0, y: -18.0, z: 0 });

  // Heightfield terrain collider matching Three.js PlaneGeometry grid
  const nrows = TERRAIN_SEGMENTS;
  const ncols = TERRAIN_SEGMENTS;
  const heights = new Float32Array((nrows + 1) * (ncols + 1));

  // Rapier heightfield indexes column-major (row = z, col = x)
  for (let col = 0; col <= ncols; col++) {
    const x = -TERRAIN_SIZE / 2 + (col / ncols) * TERRAIN_SIZE;
    for (let row = 0; row <= nrows; row++) {
      const z = -TERRAIN_SIZE / 2 + (row / nrows) * TERRAIN_SIZE;
      heights[col * (nrows + 1) + row] = groundHeightAt(x, z);
    }
  }

  const hfDesc = RAPIER.ColliderDesc.heightfield(
    nrows,
    ncols,
    heights,
    { x: TERRAIN_SIZE, y: 1.0, z: TERRAIN_SIZE },
  );
  world.createCollider(hfDesc);

  // Static obstacles (trees, boulders, ruins, station walls)
  for (const b of staticBoxes) {
    const desc = RAPIER.ColliderDesc.cuboid(b.rx, b.ry, b.rz).setTranslation(
      b.x,
      b.y,
      b.z,
    );
    world.createCollider(desc);
  }

  // Player kinematic body + capsule (halfHeight 0.55, radius 0.35 -> total height 1.8m)
  const startY = Math.max(initialPos[1], groundHeightAt(initialPos[0], initialPos[2]) + 1.0);
  const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
    initialPos[0],
    startY,
    initialPos[2],
  );
  const playerBody = world.createRigidBody(bodyDesc);
  const playerCollider = world.createCollider(
    RAPIER.ColliderDesc.capsule(0.55, 0.36),
    playerBody,
  );

  const controller = world.createCharacterController(0.06);
  controller.enableAutostep(0.55, 0.25, true);
  controller.enableSnapToGround(0.35);
  controller.setMaxSlopeClimbAngle((52 * Math.PI) / 180);
  controller.setMinSlopeSlideAngle((58 * Math.PI) / 180);

  const buildingColliders = new Map<string, RAPIER.Collider[]>();

  const addBuildingCollider = (
    id: string,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ) => {
    if (buildingColliders.has(id)) return;
    const c = world.createCollider(
      RAPIER.ColliderDesc.cuboid(radius * 0.85, height * 0.5, radius * 0.85).setTranslation(
        x,
        y + height * 0.5,
        z,
      ),
    );
    buildingColliders.set(id, [c]);
  };

  const addGreenhouseCollider = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotationY: number,
  ) => {
    if (buildingColliders.has(id)) return;
    const cos = Math.cos(rotationY);
    const sin = Math.sin(rotationY);
    const qy = Math.sin(rotationY * 0.5);
    const qw = Math.cos(rotationY * 0.5);
    // 5 perimeter wall segments leaving front +Z archway (x in [-1.0, 1.0]) open to walk inside
    const walls: [number, number, number, number][] = [
      [0, -2.85, 2.9, 0.16], // back wall
      [-2.85, 0, 0.16, 2.9], // left wall
      [2.85, 0, 0.16, 2.9], // right wall
      [-1.95, 2.85, 0.92, 0.16], // front-left wall
      [1.95, 2.85, 0.92, 0.16], // front-right wall
    ];
    const cols: RAPIER.Collider[] = [];
    for (const [lx, lz, rx, rz] of walls) {
      const wx = x + lx * cos + lz * sin;
      const wz = z - lx * sin + lz * cos;
      const desc = RAPIER.ColliderDesc.cuboid(rx, 1.4, rz)
        .setTranslation(wx, y + 1.4, wz)
        .setRotation({ x: 0, y: qy, z: 0, w: qw });
      cols.push(world.createCollider(desc));
    }
    buildingColliders.set(id, cols);
  };

  const removeBuildingCollider = (id: string) => {
    const cols = buildingColliders.get(id);
    if (cols) {
      for (const col of cols) {
        world.removeCollider(col, true);
      }
      buildingColliders.delete(id);
    }
  };

  const setPlayerPosition = (x: number, y: number, z: number) => {
    playerBody.setNextKinematicTranslation({ x, y, z });
    world.step();
  };

  const stepPlayer = (
    desiredMove: { x: number; y: number; z: number },
    _dt: number,
  ) => {
    controller.computeColliderMovement(playerCollider, desiredMove);
    const corrected = controller.computedMovement();
    const cur = playerBody.translation();
    let nx = cur.x + corrected.x;
    let ny = cur.y + corrected.y;
    let nz = cur.z + corrected.z;

    // Safety floor clamp so player never falls through terrain seams
    const floorY = groundHeightAt(nx, nz) + 0.91;
    let grounded = controller.computedGrounded();
    if (ny < floorY) {
      ny = floorY;
      grounded = true;
    }

    playerBody.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
    world.step();

    return {
      x: nx,
      y: ny - 0.91, // foot position
      z: nz,
      grounded,
    };
  };

  return {
    world,
    playerBody,
    playerCollider,
    controller,
    buildingColliders,
    stepPlayer,
    addBuildingCollider,
    addGreenhouseCollider,
    removeBuildingCollider,
    setPlayerPosition,
    dispose: () => {
      world.free();
    },
  };
}
