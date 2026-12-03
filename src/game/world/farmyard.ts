import * as THREE from 'three';
import { FarmFacilityState } from '../types/game';
import { HomeBoxCollider } from './homestead';

export const FARM_BOUNDS = {
  centerX: 4.0,
  centerZ: 28.0,
  groundY: 1.55,
  minX: -3.5,
  maxX: 11.5,
  minZ: 20.5,
  maxZ: 35.5,
  gateX: 4.0,
  gateZ: 20.5,
  barnDoorSpot: new THREE.Vector3(8.1, 1.55, 28.0),
  coopDoorSpot: new THREE.Vector3(-0.3, 1.55, 24.0),
  feedTroughPos: new THREE.Vector3(2.4, 1.55, 24.8),
  waterTroughPos: new THREE.Vector3(5.6, 1.55, 24.8),
  farmStoragePos: new THREE.Vector3(0.4, 1.55, 21.6),
  petCornerBedPos: new THREE.Vector3(-3.2, 1.65, 13.6),
  petBowlPos: new THREE.Vector3(-2.3, 1.65, 13.7),
  pastureBounds: {
    minX: -2.0,
    maxX: 7.4,
    minZ: 22.0,
    maxZ: 34.0,
  },
};

export interface FarmyardRig {
  root: THREE.Group;
  hayMesh: THREE.Mesh;
  waterMesh: THREE.Mesh;
  barnLamp: THREE.PointLight;
  colliders: HomeBoxCollider[];
}

export function buildFarmyard(scene: THREE.Scene): FarmyardRig {
  const root = new THREE.Group();
  const y = FARM_BOUNDS.groundY;

  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x452814, roughness: 0.9 });
  const barnRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd9a028, roughness: 0.92 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.85,
  });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.88 });
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.55 });

  const colliders: HomeBoxCollider[] = [];

  // 1. Homestead Porch Pet Corner (-3.2, 1.65, 13.6)
  const py = FARM_BOUNDS.petCornerBedPos.y;
  const petBedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.14, 14), timberMat);
  petBedBase.position.set(-3.2, py + 0.07, 13.6);
  const petCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.09, 14), cushionMat);
  petCushion.position.set(-3.2, py + 0.15, 13.6);
  const foodBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 10), bowlMat);
  foodBowl.position.set(-2.3, py + 0.05, 13.65);
  const waterBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 10), waterMat);
  waterBowl.position.set(-1.85, py + 0.05, 13.65);
  root.add(petBedBase, petCushion, foodBowl, waterBowl);

  // 2. Red Timber Livestock Barn (East side of Farmyard at x=9.5, z=28)
  const barn = new THREE.Group();
  barn.position.set(9.5, y, 28.0);
  const barnFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 5.2), stoneMat);
  barnFloor.position.y = 0.07;
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 5.0), barnRedMat);
  bBack.position.set(1.75, 1.35, 0);
  const bNorth = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.7, 0.22), barnRedMat);
  bNorth.position.set(0, 1.35, -2.42);
  const bSouth = bNorth.clone();
  bSouth.position.z = 2.42;
  const bRoofL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 5.4), roofMat);
  bRoofL.position.set(-0.95, 3.08, 0);
  bRoofL.rotation.z = 0.42;
  const bRoofR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 5.4), roofMat);
  bRoofR.position.set(0.95, 3.08, 0);
  bRoofR.rotation.z = -0.42;
  const bBeam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.22), darkWoodMat);
  bBeam.position.set(-1.7, 1.3, -2.35);
  const bBeam2 = bBeam.clone();
  bBeam2.position.z = 2.35;
  const bHayPile = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 1.4), hayMat);
  bHayPile.position.set(0.85, 0.4, 1.4);
  const barnLampMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.24, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.95 }),
  );
  barnLampMesh.position.set(-1.75, 2.35, 0);
  barn.add(barnFloor, bBack, bNorth, bSouth, bRoofL, bRoofR, bBeam, bBeam2, bHayPile, barnLampMesh);
  root.add(barn);

  const barnLamp = new THREE.PointLight(0xffcf82, 0.9, 10, 1.6);
  barnLamp.position.set(7.6, y + 2.35, 28.0);
  root.add(barnLamp);

  // Barn outer wall colliders (west side open so livestock & player can walk into stall!)
  colliders.push(
    { x: 11.25, z: 28.0, rx: 0.22, rz: 2.55, label: 'barn_east' },
    { x: 9.5, z: 25.58, rx: 1.85, rz: 0.22, label: 'barn_north' },
    { x: 9.5, z: 30.42, rx: 1.85, rz: 0.22, label: 'barn_south' },
  );

  // 3. Wooden Chicken & Duck Coop (West side at x=-1.7, z=23.6)
  const coop = new THREE.Group();
  coop.position.set(-1.7, y, 23.6);
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 2.2), timberMat);
  cBase.position.y = 0.85;
  const cLegs = [
    [-0.78, -0.9],
    [0.78, -0.9],
    [-0.78, 0.9],
    [0.78, 0.9],
  ];
  for (const [cx, cz] of cLegs) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.14), darkWoodMat);
    leg.position.set(cx, 0.22, cz);
    coop.add(leg);
  }
  const cRoof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.85, 4), roofMat);
  cRoof.position.y = 1.92;
  cRoof.rotation.y = Math.PI / 4;
  const cRamp = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.95), darkWoodMat);
  cRamp.position.set(1.22, 0.28, 0);
  cRamp.rotation.z = -0.45;
  coop.add(cBase, cRoof, cRamp);
  root.add(coop);
  colliders.push({ x: -1.7, z: 23.6, rx: 1.05, rz: 1.15, label: 'chicken_coop' });

  // 4. Feeding & Water Troughs inside Pasture
  const feedBox = new THREE.Group();
  feedBox.position.copy(FARM_BOUNDS.feedTroughPos);
  const fBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.72), darkWoodMat);
  fBase.position.y = 0.21;
  const hayMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 0.54), hayMat);
  hayMesh.position.y = 0.36;
  feedBox.add(fBase, hayMesh);
  root.add(feedBox);
  colliders.push({ x: FARM_BOUNDS.feedTroughPos.x, z: FARM_BOUNDS.feedTroughPos.z, rx: 0.92, rz: 0.38 });

  const waterBox = new THREE.Group();
  waterBox.position.copy(FARM_BOUNDS.waterTroughPos);
  const wBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.72), stoneMat);
  wBase.position.y = 0.21;
  const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 0.54), waterMat);
  waterMesh.position.y = 0.36;
  waterBox.add(wBase, waterMesh);
  root.add(waterBox);
  colliders.push({ x: FARM_BOUNDS.waterTroughPos.x, z: FARM_BOUNDS.waterTroughPos.z, rx: 0.92, rz: 0.38 });

  // 5. Farm Storage & Milk/Egg Supply Crate (0.4, 1.55, 21.6)
  const crateGroup = new THREE.Group();
  crateGroup.position.copy(FARM_BOUNDS.farmStoragePos);
  const crateBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.9), timberMat);
  crateBody.position.y = 0.425;
  const crateTrim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.96), darkWoodMat);
  crateTrim.position.y = 0.82;
  const crateSign = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.08), hayMat);
  crateSign.position.set(0, 0.5, -0.46);
  crateGroup.add(crateBody, crateTrim, crateSign);
  root.add(crateGroup);
  colliders.push({ x: FARM_BOUNDS.farmStoragePos.x, z: FARM_BOUNDS.farmStoragePos.z, rx: 0.65, rz: 0.52 });

  // 6. Split-Rail Pasture Fences (with open north gate at x=2.6..5.4, z=20.5)
  const addFenceSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const fg = new THREE.Group();
    fg.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    fg.rotation.y = angle;
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), timberMat);
    rail1.position.y = 0.82;
    const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), timberMat);
    rail2.position.y = 0.44;
    fg.add(rail1, rail2);
    const postCount = Math.max(2, Math.round(len / 2.4) + 1);
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1) - 0.5;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), darkWoodMat);
      post.position.set(0, 0.52, t * len);
      fg.add(post);
    }
    root.add(fg);

    const isHorizontal = Math.abs(dx) > Math.abs(dz);
    colliders.push({
      x: (x1 + x2) / 2,
      z: (z1 + z2) / 2,
      rx: isHorizontal ? len / 2 : 0.16,
      rz: isHorizontal ? 0.16 : len / 2,
    });
  };

  // North fence (split around open 2.8m gate)
  addFenceSegment(-3.4, 20.5, 2.5, 20.5);
  addFenceSegment(5.5, 20.5, 11.4, 20.5);
  // West, South & East perimeter fences
  addFenceSegment(-3.4, 20.5, -3.4, 35.4);
  addFenceSegment(-3.4, 35.4, 11.4, 35.4);
  addFenceSegment(11.4, 20.5, 11.4, 25.4);
  addFenceSegment(11.4, 30.6, 11.4, 35.4);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  scene.add(root);
  return { root, hayMesh, waterMesh, barnLamp, colliders };
}

export function updateFarmyard(
  rig: FarmyardRig,
  farm: FarmFacilityState,
  worldTime: number,
): void {
  const hayPct = Math.max(0.05, farm.feedTroughLevel / 100);
  rig.hayMesh.visible = farm.feedTroughLevel > 1;
  rig.hayMesh.scale.y = hayPct;
  rig.hayMesh.position.y = 0.24 + 0.12 * hayPct;

  const waterPct = Math.max(0.05, farm.waterTroughLevel / 100);
  rig.waterMesh.visible = farm.waterTroughLevel > 1;
  rig.waterMesh.scale.y = waterPct;
  rig.waterMesh.position.y = 0.24 + 0.12 * waterPct;

  const isNight = worldTime >= 18.5 || worldTime < 6.5;
  rig.barnLamp.intensity = isNight ? 1.4 : 0.3;
}

export function resolveFarmyardCollisions(
  rig: FarmyardRig,
  pos: THREE.Vector3,
  radius: number,
): void {
  if (pos.x < -5.5 || pos.x > 13.5 || pos.z < 19.0 || pos.z > 37.0) return;
  for (const box of rig.colliders) {
    const dx = pos.x - box.x;
    const dz = pos.z - box.z;
    const limX = box.rx + radius;
    const limZ = box.rz + radius;
    if (Math.abs(dx) < limX && Math.abs(dz) < limZ) {
      const penX = limX - Math.abs(dx);
      const penZ = limZ - Math.abs(dz);
      if (penX < penZ) {
        pos.x = box.x + (dx >= 0 ? limX : -limX);
      } else {
        pos.z = box.z + (dz >= 0 ? limZ : -limZ);
      }
    }
  }
}
