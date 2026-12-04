import * as THREE from 'three';
import { WORLD_BOUNDARY } from '../data/locations';
import { SEASON_CONFIGS } from '../systems/weatherSystem';
import { SeasonId } from '../types/game';

export const TERRAIN_SIZE = 320;
export const TERRAIN_SEGMENTS = 160;
export const WATER_LEVEL = -1.2;

// Deterministic hash & smooth noise helpers
function hash2(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * smoothNoise(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

export const RIVER_WAYPOINTS: [number, number][] = [
  [42, 46],
  [38, 66],
  [28, 86],
  [14, 108],
  [-4, 130],
];

export function distanceToRiverCenter(x: number, z: number): number {
  let minD = Infinity;
  for (let i = 0; i < RIVER_WAYPOINTS.length - 1; i++) {
    const [ax, az] = RIVER_WAYPOINTS[i];
    const [bx, bz] = RIVER_WAYPOINTS[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-6 ? THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / lenSq, 0, 1) : 0;
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Sculpted Green Valley heightmap covering all 5 regions + Emerald River:
 * - Green Forest (center/west rolling terrain)
 * - Crystal Lake (east basin at (42, 24) with central crystal island)
 * - Emerald River flowing southward from Crystal Lake to the valley delta
 * - Misty Mountains (north highlands around (-18, -72) with plateau & peaks)
 * - Abandoned Research Station (flat northeast terrace around (56, -54))
 * - Ancient Ruins (southwest plateau around (-58, 56))
 * - Natural cliff perimeter beyond WORLD_BOUNDARY
 */
export function groundHeightAt(x: number, z: number): number {
  // Base organic rolling hills
  let h = (fbm(x * 0.016 + 10, z * 0.016 + 10) - 0.46) * 11;
  h += (fbm(x * 0.05 - 3, z * 0.05 + 7) - 0.5) * 2.2;

  // Flatten starter camp valley around (-8, 14)
  const dStart = Math.hypot(x + 8, z - 14);
  if (dStart < 18) {
    const t = Math.max(0, 1 - dStart / 18);
    h = THREE.MathUtils.lerp(h, 1.4, t * t);
  }

  // Flatten Valley Village Plaza around (14, -8)
  const dVillage = Math.hypot(x - 14, z + 8);
  if (dVillage < 24) {
    const t = Math.max(0, 1 - dVillage / 24);
    h = THREE.MathUtils.lerp(h, 1.6, t * t);
  }

  // Flatten Green Valley Homestead terrace around (2, 8)
  const dHome = Math.hypot(x - 2, z - 8);
  if (dHome < 10.5) {
    const t = Math.max(0, 1 - dHome / 10.5);
    h = THREE.MathUtils.lerp(h, 1.65, Math.min(1, t * 1.45));
  }

  // Flatten Homestead Farmyard & Pasture around (4, 28)
  const dFarm = Math.hypot(x - 4, z - 28);
  if (dFarm < 12.5) {
    const t = Math.max(0, 1 - dFarm / 12.5);
    h = THREE.MathUtils.lerp(h, 1.55, Math.min(1, t * 1.5));
  }

  // Crystal Lake basin at (42, 24)
  const dLake = Math.hypot(x - 42, z - 24);
  if (dLake < 34) {
    const lakeFactor = Math.max(0, 1 - dLake / 34);
    const basinDepth = -5.2 * Math.pow(lakeFactor, 1.4);
    h += basinDepth;
    // Small central Crystal Island at (42, 24)
    if (dLake < 9.5) {
      const isl = Math.max(0, 1 - dLake / 9.5);
      h += 6.2 * Math.pow(isl, 1.6);
    }
  }

  // Emerald River channel flowing south out of Crystal Lake
  const dRiver = distanceToRiverCenter(x, z);
  if (dRiver < 9.6) {
    const innerNorm = Math.min(1, dRiver / 6.2);
    const channelTarget = WATER_LEVEL - 2.1 * Math.cos(innerNorm * Math.PI * 0.5);
    const blendOut = THREE.MathUtils.smoothstep(dRiver, 4.2, 9.6);
    h = THREE.MathUtils.lerp(Math.min(h, channelTarget), h, blendOut);
  }

  // Waterfall cliff ridge feeding Crystal Lake on north side (42, -14)
  const dFallRidge = Math.hypot((x - 42) * 0.7, z + 16);
  if (dFallRidge < 16) {
    const rf = Math.max(0, 1 - dFallRidge / 16);
    h += 12 * Math.pow(rf, 1.5);
  }

  // Misty Mountains in the north (z < -42)
  if (z < -36) {
    const northFactor = Math.min(1, (-36 - z) / 55);
    const ridgeNoise = fbm(x * 0.032 + 4, z * 0.032 - 9);
    h += northFactor * (9 + ridgeNoise * 16);
  }

  // Flatten Echo Cave forecourt at (-20, -72)
  const dCave = Math.hypot(x + 20, z + 72);
  if (dCave < 12) {
    const t = Math.max(0, 1 - dCave / 12);
    h = THREE.MathUtils.lerp(h, 9.2, t * 0.85);
  }

  // Abandoned Research Station terrace at (56, -54)
  const dStation = Math.hypot(x - 56, z + 54);
  if (dStation < 20) {
    const t = Math.max(0, 1 - dStation / 20);
    h = THREE.MathUtils.lerp(h, 4.6, t * t);
  }

  // Ancient Ruins stone plateau at (-58, 56)
  const dRuins = Math.hypot(x + 58, z - 56);
  if (dRuins < 22) {
    const t = Math.max(0, 1 - dRuins / 22);
    h = THREE.MathUtils.lerp(h, 3.8, t * t);
  }

  // Outer natural mountain ring beyond playable perimeter
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  if (edgeDist > WORLD_BOUNDARY - 12) {
    const wallT = Math.min(1, (edgeDist - (WORLD_BOUNDARY - 12)) / 24);
    h += wallT * wallT * 26;
  }

  return h;
}

export function groundSlopeAt(x: number, z: number): number {
  const e = 0.6;
  const hx = Math.abs(groundHeightAt(x + e, z) - groundHeightAt(x - e, z)) / (2 * e);
  const hz = Math.abs(groundHeightAt(x, z + e) - groundHeightAt(x, z - e)) / (2 * e);
  return Math.hypot(hx, hz);
}

const BRIDGE_MIN_X = 21.4;
const BRIDGE_MAX_X = 34.4;
const BRIDGE_HALF_W = 1.35;
const BRIDGE_Z = 24.0;
const BRIDGE_DECK_Y = -0.28;

export function walkableSurfaceHeightAt(x: number, z: number): number {
  const g = groundHeightAt(x, z);
  if (
    x >= BRIDGE_MIN_X &&
    x <= BRIDGE_MAX_X &&
    Math.abs(z - BRIDGE_Z) <= BRIDGE_HALF_W
  ) {
    return Math.max(g, BRIDGE_DECK_Y);
  }
  return g;
}

export function isWaterAt(
  x: number,
  z: number,
): { inWater: boolean; depth: number; kind: 'lake' | 'river' | 'none' } {
  const g = groundHeightAt(x, z);
  const wY = walkableSurfaceHeightAt(x, z);
  if (wY > g + 0.2 && wY > WATER_LEVEL + 0.15) {
    return { inWater: false, depth: 0, kind: 'none' };
  }
  const dLake = Math.hypot(x - 42, z - 24);
  const dRiver = distanceToRiverCenter(x, z);
  const depth = Math.max(0, WATER_LEVEL - g);
  if (depth > 0.06 && (dLake < 35 || dRiver < 9.4)) {
    return {
      inWater: true,
      depth,
      kind: dLake < 33 ? 'lake' : 'river',
    };
  }
  return { inWater: false, depth: 0, kind: 'none' };
}

function distToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = THREE.MathUtils.clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function valleyPathBlendAt(x: number, z: number): number {
  const d1 = distToSegment2D(x, z, -8, 14, 2, 13.8);
  const d2 = distToSegment2D(x, z, 2, 13.8, 4, 20.5);
  const d3 = distToSegment2D(x, z, 6.2, 12.2, 14, -8);
  const d4 = distToSegment2D(x, z, 14, -8, 21.8, 24);
  const minD = Math.min(d1, d2, d3, d4);
  if (minD >= 2.2) return 0;
  return 1 - THREE.MathUtils.smoothstep(minD, 0.9, 2.2);
}

export function createGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8d1c2';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 2.5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(20,30,22,0.12)';
    ctx.fillRect(x, y, r, r);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGroundDetailBumpTexture(repeat = 42): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = (hash2(i * 1.13, 3.7) * 256) % 256;
    const y = (hash2(7.9, i * 1.41) * 256) % 256;
    const sz = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.24)';
    ctx.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

export function createWaterRippleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const nx = (x / 256) * Math.PI * 2;
      const ny = (y / 256) * Math.PI * 2;
      const v =
        0.5 +
        0.22 * Math.sin(nx * 3 + Math.cos(ny * 2)) +
        0.18 * Math.cos(ny * 4 - Math.sin(nx * 2)) +
        0.1 * Math.sin(nx * 7 + ny * 5);
      const shade = Math.max(0, Math.min(255, Math.round(v * 255)));
      const idx = (y * 256 + x) * 4;
      img.data[idx] = shade;
      img.data[idx + 1] = shade;
      img.data[idx + 2] = shade;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

export interface HarvestNode {
  id: string;
  kind: 'tree' | 'stone' | 'iron' | 'crystal' | 'bush';
  position: THREE.Vector3;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  mesh: THREE.Group;
  colliderRadius: number;
  drops: { itemId: string; quantity: number }[];
}

export interface WorldBench {
  id: string;
  position: THREE.Vector3;
  rotationY: number;
}

export interface TreeAnimEntry {
  group: THREE.Group;
  baseScale: number;
  phase: number;
  isBroadleaf: boolean;
}

export interface WorldBuildResult {
  terrainMesh: THREE.Mesh;
  terrainMat: THREE.MeshStandardMaterial;
  waterMesh: THREE.Mesh;
  riverMesh: THREE.Mesh;
  waterMat: THREE.MeshStandardMaterial;
  waterBumpTex: THREE.CanvasTexture;
  waterfallMesh: THREE.Mesh;
  grassInstanced: THREE.InstancedMesh;
  grassMat: THREE.MeshStandardMaterial;
  flowerInstanced: THREE.InstancedMesh;
  flowerMat: THREE.MeshStandardMaterial;
  pineLeafMats: THREE.MeshStandardMaterial[];
  broadLeafMats: THREE.MeshStandardMaterial[];
  broadLeafCanopies: THREE.Mesh[];
  treeEntries: TreeAnimEntry[];
  nodes: HarvestNode[];
  loreMeshes: { id: string; position: THREE.Vector3; mesh: THREE.Group }[];
  benches: WorldBench[];
  staticObstacleBoxes: { x: number; y: number; z: number; rx: number; ry: number; rz: number }[];
  disposables: { dispose: () => void }[];
}

function createTreeGroup(
  variant: number,
  scale: number,
  trunkMat: THREE.MeshStandardMaterial,
  pineMat: THREE.MeshStandardMaterial,
  broadMat: THREE.MeshStandardMaterial,
  broadLeafCanopies: THREE.Mesh[],
): THREE.Group {
  const g = new THREE.Group();
  const isPine = variant % 2 === 0;
  const leafMat = isPine ? pineMat : broadMat;

  const trunkH = 3.2 + (variant % 2) * 0.8;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, trunkH, 7), trunkMat);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  if (isPine) {
    // Tiered pine canopy
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.85 - i * 0.42, 2.2 - i * 0.25, 8),
        leafMat,
      );
      cone.position.y = trunkH * 0.65 + i * 1.15;
      cone.castShadow = true;
      g.add(cone);
    }
  } else {
    // Broadleaf cluster canopy
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), leafMat);
    c1.position.y = trunkH + 0.85;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), leafMat);
    c2.position.set(0.75, trunkH + 0.35, 0.4);
    c2.castShadow = true;
    const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat);
    c3.position.set(-0.7, trunkH + 0.45, -0.35);
    c3.castShadow = true;
    g.add(c1, c2, c3);
    broadLeafCanopies.push(c1, c2, c3);
  }
  g.scale.setScalar(scale);
  return g;
}

function createBoulderGroup(kind: 'stone' | 'iron' | 'crystal'): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: kind === 'iron' ? 0x475569 : 0x6b7280,
    roughness: 0.88,
    metalness: kind === 'iron' ? 0.25 : 0.08,
  });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), baseMat);
  main.scale.set(1.2, 0.85, 1.0);
  main.position.y = 0.65;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  if (kind === 'iron') {
    const oreMat = new THREE.MeshStandardMaterial({
      color: 0xc27d48,
      roughness: 0.4,
      metalness: 0.78,
    });
    for (let i = 0; i < 4; i++) {
      const nugget = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), oreMat);
      const a = (i / 4) * Math.PI * 2;
      nugget.position.set(Math.cos(a) * 0.72, 0.75 + (i % 2) * 0.2, Math.sin(a) * 0.68);
      g.add(nugget);
    }
  } else if (kind === 'crystal') {
    const cMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.25,
    });
    for (let i = 0; i < 5; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.2 + (i % 3) * 0.35, 6), cMat);
      const a = (i / 5) * Math.PI * 2;
      shard.position.set(Math.cos(a) * 0.4, 0.95, Math.sin(a) * 0.4);
      shard.rotation.set(Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28);
      shard.castShadow = true;
      g.add(shard);
    }
  }
  return g;
}

function createBushGroup(): THREE.Group {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3a7d44, roughness: 0.85 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const m1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), leafMat);
  m1.position.y = 0.42;
  m1.castShadow = true;
  const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 1), leafMat);
  m2.position.set(0.32, 0.32, 0.2);
  g.add(m1, m2);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), berryMat);
    const a = (i / 5) * Math.PI * 2;
    b.position.set(Math.cos(a) * 0.45, 0.45 + (i % 2) * 0.15, Math.sin(a) * 0.45);
    g.add(b);
  }
  return g;
}

export function buildTerraWorld(
  scene: THREE.Scene,
  grassCount: number,
): WorldBuildResult {
  const disposables: { dispose: () => void }[] = [];
  const staticObstacleBoxes: { x: number; y: number; z: number; rx: number; ry: number; rz: number }[] = [];

  // 1. Terrain mesh with vertex biome coloring
  const geo = new THREE.PlaneGeometry(
    TERRAIN_SIZE,
    TERRAIN_SIZE,
    TERRAIN_SEGMENTS,
    TERRAIN_SEGMENTS,
  );
  geo.rotateX(-Math.PI / 2);
  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color(0x3f6e42);
  const cForest = new THREE.Color(0x2d5939);
  const cSand = new THREE.Color(0xb8a37e);
  const cRock = new THREE.Color(0x646e78);
  const cRuins = new THREE.Color(0x52615a);
  const cPath = new THREE.Color(0x8c7758);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const slope = groundSlopeAt(x, z);
    if (y < WATER_LEVEL + 0.8) {
      tmpColor.copy(cSand);
    } else if (slope > 0.52 || y > 10.5) {
      tmpColor.copy(cRock);
    } else if (Math.hypot(x + 58, z - 56) < 18) {
      tmpColor.copy(cRuins);
    } else if (x < 10 && z > -25) {
      tmpColor.copy(cForest).lerp(cGrass, hash2(x * 0.1, z * 0.1) * 0.5);
    } else {
      tmpColor.copy(cGrass);
    }

    const pathT = valleyPathBlendAt(x, z);
    if (pathT > 0.01 && y > WATER_LEVEL + 0.45 && slope < 0.5) {
      tmpColor.lerp(cPath, pathT * 0.85);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  disposables.push(geo);

  const groundTex = createGroundTexture();
  const groundBumpTex = createGroundDetailBumpTexture(44);
  disposables.push(groundTex, groundBumpTex);

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: groundTex,
    bumpMap: groundBumpTex,
    bumpScale: 0.16,
    roughness: 0.92,
    metalness: 0.04,
  });
  disposables.push(terrainMat);

  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 2. Crystal Lake water surface + Waterfall
  const waterGeo = new THREE.PlaneGeometry(82, 82, 48, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterBumpTex = createWaterRippleTexture();
  const waterUniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.2 },
  };
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.2,
    bumpMap: waterBumpTex,
    bumpScale: 0.08,
    roughness: 0.12,
    metalness: 0.48,
    transparent: true,
    opacity: 0.82,
  });
  waterMat.userData.waterUniforms = waterUniforms;
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.uniforms.uWind = waterUniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWind;
        varying vec3 vWaterWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float wAmp = 0.65 + uWind * 1.15;
        vec4 wPre = modelMatrix * vec4(transformed, 1.0);
        transformed.y += (sin(wPre.x * 0.42 + uTime * 1.85) * 0.05 + cos(wPre.z * 0.52 - uTime * 1.55) * 0.04) * wAmp;
        vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec3 vWaterWorldPos;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `float lakeDist = length(vWaterWorldPos.xz - vec2(42.0, 24.0));
        float waveRipple = 0.5 + 0.5 * sin(lakeDist * 3.4 - uTime * 3.0 + sin(vWaterWorldPos.x * 0.6) * 1.4);
        float outerFoam = smoothstep(28.2, 32.5, lakeDist) * (1.0 - smoothstep(32.8, 34.8, lakeDist));
        float islandFoam = smoothstep(5.8, 7.6, lakeDist) * (1.0 - smoothstep(7.8, 9.8, lakeDist));
        float foam = clamp((outerFoam + islandFoam) * (0.45 + waveRipple * 0.65), 0.0, 1.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.88, 0.96, 1.0), foam * 0.52);
        #include <dithering_fragment>`,
      );
  };
  waterMat.customProgramCacheKey = () => 'terra-lake-water-v1';
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(42, WATER_LEVEL, 24);
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);
  disposables.push(waterGeo, waterMat, waterBumpTex);

  // 2b. Emerald River water ribbon mesh flowing south from Crystal Lake
  const riverCurve = new THREE.CatmullRomCurve3(
    RIVER_WAYPOINTS.map(([rx, rz]) => new THREE.Vector3(rx, WATER_LEVEL - 0.02, rz)),
  );
  const riverSteps = 44;
  const riverHalfW = 7.6;
  const riverPositions: number[] = [];
  const riverUvs: number[] = [];
  const riverIndices: number[] = [];
  for (let i = 0; i <= riverSteps; i++) {
    const t = i / riverSteps;
    const pt = riverCurve.getPointAt(t);
    const tan = riverCurve.getTangentAt(t);
    const nx = -tan.z;
    const nz = tan.x;
    const nLen = Math.hypot(nx, nz) || 1;
    const sx = (nx / nLen) * riverHalfW;
    const sz = (nz / nLen) * riverHalfW;
    riverPositions.push(
      pt.x - sx, pt.y, pt.z - sz,
      pt.x, pt.y, pt.z,
      pt.x + sx, pt.y, pt.z + sz,
    );
    riverUvs.push(0, t * 8, 0.5, t * 8, 1, t * 8);
    if (i < riverSteps) {
      const base = i * 3;
      riverIndices.push(
        base, base + 1, base + 3,
        base + 1, base + 4, base + 3,
        base + 1, base + 2, base + 4,
        base + 2, base + 5, base + 4,
      );
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverPositions, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(riverUvs, 2));
  riverGeo.setIndex(riverIndices);
  riverGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(riverGeo, waterMat);
  riverMesh.receiveShadow = true;
  scene.add(riverMesh);
  disposables.push(riverGeo);

  // Waterfall on northern Crystal Lake ridge (42, y, -4)
  const wfGeo = new THREE.CylinderGeometry(2.6, 3.6, 11.5, 10, 6, true);
  const wfMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const waterfallMesh = new THREE.Mesh(wfGeo, wfMat);
  waterfallMesh.position.set(42, 4.0, -5.5);
  scene.add(waterfallMesh);
  disposables.push(wfGeo, wfMat);

  // 3. Instanced Grass Tufts with GPU Wind Sway
  const grassBladeGeo = new THREE.ConeGeometry(0.11, 0.55, 4);
  grassBladeGeo.translate(0, 0.275, 0);
  const grassUniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.2 },
  };
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4d8b4f, roughness: 0.9 });
  grassMat.userData.grassUniforms = grassUniforms;
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.uniforms.uWind = grassUniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWind;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float bladeTip = clamp(position.y / 0.55, 0.0, 1.0);
        #ifdef USE_INSTANCING
          vec2 grassXZ = instanceMatrix[3].xz;
        #else
          vec2 grassXZ = vec2(0.0);
        #endif
        float gust = sin(uTime * (2.1 + uWind * 2.4) + grassXZ.x * 0.23 + grassXZ.y * 0.19);
        float amp = (0.045 + uWind * 0.13) * bladeTip * bladeTip;
        transformed.x += gust * amp;
        transformed.z += cos(uTime * 1.7 + grassXZ.y * 0.25) * amp * 0.55;`,
      );
  };
  grassMat.customProgramCacheKey = () => 'terra-wind-grass-v1';
  const grassInstanced = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();
  const gColor = new THREE.Color();
  let placedGrass = 0;
  let attempts = 0;
  while (placedGrass < grassCount && attempts < grassCount * 4) {
    attempts++;
    const x = (hash2(attempts, 1.3) - 0.5) * (WORLD_BOUNDARY * 1.8);
    const z = (hash2(2.7, attempts) - 0.5) * (WORLD_BOUNDARY * 1.8);
    const y = groundHeightAt(x, z);
    if (y < WATER_LEVEL + 0.5 || y > 10 || groundSlopeAt(x, z) > 0.5) continue;
    dummy.position.set(x, y, z);
    dummy.rotation.set(
      (hash2(x, z) - 0.5) * 0.2,
      hash2(z, x) * Math.PI * 2,
      (hash2(x + 2, z) - 0.5) * 0.2,
    );
    const sc = 0.75 + hash2(x, z + 5) * 0.7;
    dummy.scale.set(sc, sc * (0.8 + hash2(z, x) * 0.5), sc);
    dummy.updateMatrix();
    grassInstanced.setMatrixAt(placedGrass, dummy.matrix);
    gColor.setHSL(0.28 + hash2(x, z) * 0.06, 0.42, 0.34 + hash2(z, x) * 0.14);
    grassInstanced.setColorAt(placedGrass, gColor);
    placedGrass++;
  }
  grassInstanced.count = placedGrass;
  grassInstanced.instanceMatrix.needsUpdate = true;
  if (grassInstanced.instanceColor) grassInstanced.instanceColor.needsUpdate = true;
  grassInstanced.computeBoundingSphere();
  scene.add(grassInstanced);
  disposables.push(grassBladeGeo, grassMat);

  // 3b. Seasonal Instanced Meadow Wildflowers
  const flowerCount = Math.max(90, Math.min(260, Math.floor(grassCount * 0.2)));
  const flowerGeo = new THREE.DodecahedronGeometry(0.14, 0);
  flowerGeo.scale(1.15, 0.55, 1.15);
  flowerGeo.translate(0, 0.22, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const flowerInstanced = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerPalette = [0xf472b6, 0xfde047, 0xc084fc, 0xfb923c, 0x93c5fd];
  let placedFlowers = 0;
  let fAttempts = 0;
  while (placedFlowers < flowerCount && fAttempts < flowerCount * 5) {
    fAttempts++;
    const x = (hash2(fAttempts * 2.1, 4.7) - 0.5) * (WORLD_BOUNDARY * 1.55);
    const z = (hash2(6.3, fAttempts * 1.9) - 0.5) * (WORLD_BOUNDARY * 1.55);
    const y = groundHeightAt(x, z);
    if (
      y < WATER_LEVEL + 0.85 ||
      y > 8.5 ||
      groundSlopeAt(x, z) > 0.42 ||
      valleyPathBlendAt(x, z) > 0.2 ||
      (x >= -4.5 && x <= 7.8 && z >= 2.5 && z <= 13.5) ||
      (x >= -5 && x <= 13 && z >= 19.5 && z <= 36.5)
    ) {
      continue;
    }
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, hash2(x, z) * Math.PI * 2, 0);
    const fSc = 0.75 + hash2(z, x + 3) * 0.6;
    dummy.scale.setScalar(fSc);
    dummy.updateMatrix();
    flowerInstanced.setMatrixAt(placedFlowers, dummy.matrix);
    gColor.setHex(flowerPalette[placedFlowers % flowerPalette.length]);
    flowerInstanced.setColorAt(placedFlowers, gColor);
    placedFlowers++;
  }
  flowerInstanced.count = placedFlowers;
  flowerInstanced.instanceMatrix.needsUpdate = true;
  if (flowerInstanced.instanceColor) flowerInstanced.instanceColor.needsUpdate = true;
  flowerInstanced.computeBoundingSphere();
  scene.add(flowerInstanced);
  disposables.push(flowerGeo, flowerMat);

  // 4. Harvestable Resource Nodes
  const nodes: HarvestNode[] = [];
  let nodeIdx = 0;

  const pushNode = (
    kind: HarvestNode['kind'],
    x: number,
    z: number,
    mesh: THREE.Group,
    hp: number,
    radius: number,
    drops: { itemId: string; quantity: number }[],
  ) => {
    const y = groundHeightAt(x, z);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    nodeIdx += 1;
    nodes.push({
      id: `node_${kind}_${nodeIdx}`,
      kind,
      position: new THREE.Vector3(x, y, z),
      hp,
      maxHp: hp,
      respawnTimer: 0,
      mesh,
      colliderRadius: radius,
      drops,
    });
    if (radius > 0.55) {
      staticObstacleBoxes.push({ x, y: y + 1.5, z, rx: radius, ry: 2.5, rz: radius });
    }
  };

  // Trees across Green Forest & valley
  const sharedTrunkMat = new THREE.MeshStandardMaterial({ color: 0x543a27, roughness: 0.92 });
  const pineLeafMatA = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.85 });
  const pineLeafMatB = new THREE.MeshStandardMaterial({ color: 0x265c44, roughness: 0.85 });
  const broadLeafMatA = new THREE.MeshStandardMaterial({ color: 0x3b7a57, roughness: 0.84 });
  const broadLeafMatB = new THREE.MeshStandardMaterial({ color: 0x4ca96e, roughness: 0.84 });
  const pineLeafMats = [pineLeafMatA, pineLeafMatB];
  const broadLeafMats = [broadLeafMatA, broadLeafMatB];
  const broadLeafCanopies: THREE.Mesh[] = [];
  const treeEntries: TreeAnimEntry[] = [];
  disposables.push(sharedTrunkMat, pineLeafMatA, pineLeafMatB, broadLeafMatA, broadLeafMatB);

  for (let i = 0; i < 64; i++) {
    const angle = i * 2.39996;
    const dist = 14 + (i / 64) * 106;
    const x = Math.cos(angle) * dist - 14;
    const z = Math.sin(angle) * dist;
    if (Math.abs(x) > WORLD_BOUNDARY - 8 || Math.abs(z) > WORLD_BOUNDARY - 8) continue;
    const y = groundHeightAt(x, z);
    if (y < WATER_LEVEL + 0.9 || y > 13.5 || groundSlopeAt(x, z) > 0.58) continue;
    if (
      Math.hypot(x - 56, z + 54) < 15 ||
      Math.hypot(x + 58, z - 56) < 15 ||
      Math.hypot(x - 14, z + 8) < 22 ||
      Math.hypot(x - 2, z - 8) < 11 ||
      Math.hypot(x - 4, z - 28) < 11.5
    ) {
      continue;
    }
    const variant = i % 3;
    const sc = 0.85 + hash2(i, 9) * 0.45;
    const treeGroup = createTreeGroup(
      variant,
      sc,
      sharedTrunkMat,
      pineLeafMats[i % pineLeafMats.length],
      broadLeafMats[i % broadLeafMats.length],
      broadLeafCanopies,
    );
    treeEntries.push({
      group: treeGroup,
      baseScale: sc,
      phase: i * 0.73,
      isBroadleaf: variant % 2 !== 0,
    });
    pushNode('tree', x, z, treeGroup, 50, 0.65, [
      { itemId: 'wood', quantity: 3 },
      { itemId: 'leaves', quantity: 2 },
    ]);
  }

  // Stone Boulders
  for (let i = 0; i < 28; i++) {
    const x = (hash2(i * 3.1, 7.2) - 0.5) * 230;
    const z = (hash2(4.4, i * 2.9) - 0.5) * 230;
    const y = groundHeightAt(x, z);
    if (
      y < WATER_LEVEL + 0.4 ||
      Math.hypot(x + 8, z - 14) < 10 ||
      Math.hypot(x - 14, z + 8) < 22 ||
      Math.hypot(x - 2, z - 8) < 11 ||
      Math.hypot(x - 4, z - 28) < 11.5
    ) {
      continue;
    }
    pushNode('stone', x, z, createBoulderGroup('stone'), 60, 1.0, [
      { itemId: 'stone', quantity: 3 },
    ]);
  }

  // Iron Ore Veins (highlands + valley outcrops)
  const ironSpots: [number, number][] = [
    [-16, -54], [-28, -62], [-8, -68], [-24, -74], [-35, -48],
    [12, -45], [22, -52], [35, -40], [-42, -28], [-32, 32],
    [16, 46], [-12, -25],
  ];
  for (const [x, z] of ironSpots) {
    pushNode('iron', x, z, createBoulderGroup('iron'), 75, 1.0, [
      { itemId: 'iron_ore', quantity: 2 },
      { itemId: 'stone', quantity: 2 },
    ]);
  }

  // Crystal & Energy Shard clusters (Crystal Lake island, Echo Cave, Ruins)
  const crystalSpots: [number, number, boolean][] = [
    [42, 24, true], // Crystal Lake Island
    [45, 21, false],
    [39, 26, false],
    [-20, -75, true], // Echo Cave
    [-17, -77, false],
    [-58, 59, true], // Ancient Ruins
    [-63, 52, true],
    [24, 14, false], // Shoreline
  ];
  for (const [x, z, hasShard] of crystalSpots) {
    pushNode('crystal', x, z, createBoulderGroup('crystal'), 80, 0.95, [
      { itemId: 'crystal', quantity: 2 },
      ...(hasShard ? [{ itemId: 'energy_shard', quantity: 1 }] : []),
    ]);
  }

  // Berry & Fiber Bushes
  for (let i = 0; i < 32; i++) {
    const x = (hash2(i * 5.7, 1.9) - 0.5) * 190;
    const z = (hash2(8.1, i * 4.3) - 0.5) * 190;
    const y = groundHeightAt(x, z);
    if (y < WATER_LEVEL + 0.6 || y > 9 || Math.hypot(x - 4, z - 28) < 11.5 || Math.hypot(x - 2, z - 8) < 10) {
      continue;
    }
    pushNode('bush', x, z, createBushGroup(), 20, 0.3, [
      { itemId: 'berries', quantity: 2 },
      { itemId: 'fiber', quantity: 2 },
      { itemId: 'leaves', quantity: 2 },
    ]);
  }

  // 5. Landmarks: Echo Cave Arch, Abandoned Research Station, Ancient Ruins
  const loreMeshes: { id: string; position: THREE.Vector3; mesh: THREE.Group }[] = [];
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x57606a,
    roughness: 0.88,
    bumpMap: groundBumpTex,
    bumpScale: 0.1,
  });
  const ruinMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.8,
    bumpMap: groundBumpTex,
    bumpScale: 0.12,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.6 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5, metalness: 0.3 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  disposables.push(stoneMat, ruinMat, metalMat, accentMat, runeMat);

  // Scenic Wooden Footbridge from West Shore to Crystal Lake Island
  {
    const bridgeGroup = new THREE.Group();
    const bridgeWoodMat = new THREE.MeshStandardMaterial({
      color: 0x7c5334,
      roughness: 0.86,
      bumpMap: groundBumpTex,
      bumpScale: 0.08,
    });
    const bridgePostMat = new THREE.MeshStandardMaterial({ color: 0x583822, roughness: 0.9 });
    disposables.push(bridgeWoodMat, bridgePostMat);

    const spanLen = BRIDGE_MAX_X - BRIDGE_MIN_X;
    const centerX = (BRIDGE_MIN_X + BRIDGE_MAX_X) * 0.5;
    const plankCount = 26;
    const plankGeo = new THREE.BoxGeometry(0.42, 0.12, BRIDGE_HALF_W * 2);
    for (let i = 0; i < plankCount; i++) {
      const px = BRIDGE_MIN_X + 0.25 + (i / (plankCount - 1)) * (spanLen - 0.5);
      const plank = new THREE.Mesh(plankGeo, bridgeWoodMat);
      plank.position.set(px, BRIDGE_DECK_Y - 0.06, BRIDGE_Z);
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridgeGroup.add(plank);
    }
    const beamGeo = new THREE.BoxGeometry(spanLen, 0.18, 0.18);
    for (const side of [-1.1, 1.1]) {
      const beam = new THREE.Mesh(beamGeo, bridgePostMat);
      beam.position.set(centerX, BRIDGE_DECK_Y - 0.16, BRIDGE_Z + side);
      bridgeGroup.add(beam);
      const rail = new THREE.Mesh(beamGeo, bridgeWoodMat);
      rail.position.set(centerX, BRIDGE_DECK_Y + 0.85, BRIDGE_Z + side * 1.12);
      rail.castShadow = true;
      bridgeGroup.add(rail);
    }
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8);
    for (let i = 0; i < 6; i++) {
      const px = BRIDGE_MIN_X + 0.4 + (i / 5) * (spanLen - 0.8);
      for (const side of [-1.22, 1.22]) {
        const post = new THREE.Mesh(postGeo, bridgePostMat);
        post.position.set(px, BRIDGE_DECK_Y - 0.2, BRIDGE_Z + side);
        post.castShadow = true;
        bridgeGroup.add(post);
      }
    }
    const bridgeLantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 }),
    );
    bridgeLantern.position.set(BRIDGE_MIN_X + 0.4, BRIDGE_DECK_Y + 1.18, BRIDGE_Z - 1.22);
    bridgeGroup.add(bridgeLantern);
    disposables.push(plankGeo, beamGeo, postGeo);
    scene.add(bridgeGroup);

    // Walkable bridge deck collider for Rapier physics
    staticObstacleBoxes.push({
      x: centerX,
      y: BRIDGE_DECK_Y - 0.25,
      z: BRIDGE_Z,
      rx: spanLen * 0.5,
      ry: 0.25,
      rz: BRIDGE_HALF_W,
    });
  }

  // Area 3: Echo Cave at (-20, -76)
  {
    const caveY = groundHeightAt(-20, -76);
    const caveGroup = new THREE.Group();
    caveGroup.position.set(-20, caveY, -76);
    const leftRock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), stoneMat);
    leftRock.position.set(-3.2, 2.2, 0);
    const rightRock = leftRock.clone();
    rightRock.position.x = 3.2;
    const roofRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), stoneMat);
    roofRock.scale.set(1.6, 0.75, 1.2);
    roofRock.position.set(0, 4.6, -1.0);
    const backWall = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5, 1), stoneMat);
    backWall.position.set(0, 2.5, -5.0);
    caveGroup.add(leftRock, rightRock, roofRock, backWall);
    caveGroup.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    scene.add(caveGroup);
    staticObstacleBoxes.push({ x: -23.2, y: caveY + 2, z: -76, rx: 2.4, ry: 3, rz: 2.4 });
    staticObstacleBoxes.push({ x: -16.8, y: caveY + 2, z: -76, rx: 2.4, ry: 3, rz: 2.4 });
    staticObstacleBoxes.push({ x: -20, y: caveY + 2, z: -81, rx: 4, ry: 3, rz: 2 });

    // Cairn lore marker
    const cairn = new THREE.Group();
    const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.9, 6), stoneMat);
    cBase.position.y = 0.45;
    const cCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), runeMat);
    cCap.position.y = 1.15;
    cairn.add(cBase, cCap);
    cairn.position.set(-20, caveY, -72);
    scene.add(cairn);
    loreMeshes.push({ id: 'lore_cave_marker', position: cairn.position.clone(), mesh: cairn });
  }

  // Area 4: Abandoned Research Station at (56, -54)
  {
    const stY = groundHeightAt(56, -54);
    const stationGroup = new THREE.Group();
    stationGroup.position.set(56, stY, -54);

    // Main weathered prefab lab (open doorway facing south)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.25, 7.5), stoneMat);
    pad.position.y = 0.12;
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 0.3), metalMat);
    wallN.position.set(0, 1.7, -3.5);
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 7), metalMat);
    wallW.position.set(-3.9, 1.7, 0);
    const wallE = wallW.clone();
    wallE.position.x = 3.9;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.25, 7.6), accentMat);
    roof.position.set(0, 3.35, 0);
    const dishPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 8), metalMat);
    dishPole.position.set(2.4, 4.5, -1.6);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.55, 12, 1, true), metalMat);
    dish.rotation.x = Math.PI * 0.35;
    dish.position.set(2.4, 5.5, -1.4);
    // Crates outside
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), accentMat);
    crate1.position.set(-5.2, 0.55, 1.8);
    stationGroup.add(pad, wallN, wallW, wallE, roof, dishPole, dish, crate1);
    stationGroup.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    scene.add(stationGroup);
    staticObstacleBoxes.push({ x: 56, y: stY + 1.7, z: -57.5, rx: 4, ry: 2, rz: 0.4 });
    staticObstacleBoxes.push({ x: 52.1, y: stY + 1.7, z: -54, rx: 0.4, ry: 2, rz: 3.5 });
    staticObstacleBoxes.push({ x: 59.9, y: stY + 1.7, z: -54, rx: 0.4, ry: 2, rz: 3.5 });

    // Surveyor Terminal Lore Node
    const term = new THREE.Group();
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.7), metalMat);
    desk.position.y = 0.5;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.55, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xf59e0b, emissiveIntensity: 0.9 }),
    );
    screen.position.set(0, 1.3, 0);
    term.add(desk, screen);
    term.position.set(56, stY, -52);
    scene.add(term);
    loreMeshes.push({ id: 'lore_research_log_1', position: term.position.clone(), mesh: term });
  }

  // Area 5: Ancient Ruins at (-58, 56)
  {
    const rY = groundHeightAt(-58, 56);
    const ruinsGroup = new THREE.Group();
    ruinsGroup.position.set(-58, rY, 56);
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.0, 0.45, 8), ruinMat);
    dais.position.y = 0.22;
    ruinsGroup.add(dais);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 6.5;
      const pz = Math.sin(a) * 6.5;
      const h = i % 2 === 0 ? 4.4 : 2.9;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, h, 0.95), ruinMat);
      pillar.position.set(px, h / 2 + 0.4, pz);
      ruinsGroup.add(pillar);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.18, 1.02), runeMat);
      band.position.set(px, h * 0.7 + 0.4, pz);
      ruinsGroup.add(band);
      staticObstacleBoxes.push({ x: -58 + px, y: rY + 2, z: 56 + pz, rx: 0.65, ry: 2.5, rz: 0.65 });
    }
    ruinsGroup.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    scene.add(ruinsGroup);

    // Central Obelisk Lore Node
    const obelisk = new THREE.Group();
    const obMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 3.6, 4), ruinMat);
    obMesh.position.y = 1.8;
    const obCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), runeMat);
    obCrystal.position.y = 4.1;
    obelisk.add(obMesh, obCrystal);
    obelisk.position.set(-58, rY + 0.4, 56);
    scene.add(obelisk);
    loreMeshes.push({ id: 'lore_ruins_tablet', position: obelisk.position.clone(), mesh: obelisk });
  }

  // 6. Valley Village Plaza, Cottages, Garden, Market Stall & Benches
  const benches: WorldBench[] = [];
  {
    const vY = groundHeightAt(14, -8);
    const villageGroup = new THREE.Group();
    const plasterMat = new THREE.MeshStandardMaterial({
      color: 0xe7dfd1,
      roughness: 0.85,
      bumpMap: groundBumpTex,
      bumpScale: 0.05,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0x6b4423,
      roughness: 0.88,
      bumpMap: groundBumpTex,
      bumpScale: 0.07,
    });
    const roofTileMat = new THREE.MeshStandardMaterial({ color: 0x9f3a3a, roughness: 0.72 });
    const clinicRoofMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.75 });
    const cobbleMat = new THREE.MeshStandardMaterial({
      color: 0x7c8288,
      roughness: 0.9,
      bumpMap: groundBumpTex,
      bumpScale: 0.11,
    });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 });
    const cropMat = new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.8 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
    disposables.push(plasterMat, timberMat, roofTileMat, clinicRoofMat, cobbleMat, soilMat, cropMat, awningMat);

    // Central Cobble Plaza Pad
    const plazaPad = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.5, 0.14, 24), cobbleMat);
    plazaPad.position.set(14, vY + 0.04, -8);
    plazaPad.receiveShadow = true;
    villageGroup.add(plazaPad);

    // Plaza Center Lantern Planter
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.48, 10), stoneMat);
    planter.position.set(14, vY + 0.3, -8);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.5, 8), timberMat);
    pole.position.set(14, vY + 1.5, -8);
    const lampGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.45, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.1 }),
    );
    lampGlow.position.set(14, vY + 2.85, -8);
    villageGroup.add(planter, pole, lampGlow);
    staticObstacleBoxes.push({ x: 14, y: vY + 0.8, z: -8, rx: 1.25, ry: 1.2, rz: 1.25 });

    // Helper for cozy Village Cottages
    const addCottage = (cx: number, cz: number, rotY: number, isClinic = false) => {
      const cy = groundHeightAt(cx, cz);
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      cg.rotation.y = rotY;
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 3.8), plasterMat);
      base.position.y = 1.3;
      base.castShadow = true;
      base.receiveShadow = true;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(3.45, 1.9, 4),
        isClinic ? clinicRoofMat : roofTileMat,
      );
      roof.position.y = 3.5;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.65, 0.12), timberMat);
      door.position.set(0, 0.85, 1.92);
      const winL = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.65, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.4 }),
      );
      winL.position.set(-1.3, 1.45, 1.92);
      const winR = winL.clone();
      winR.position.x = 1.3;
      cg.add(base, roof, door, winL, winR);
      villageGroup.add(cg);
      staticObstacleBoxes.push({ x: cx, y: cy + 1.4, z: cz, rx: 2.3, ry: 2.2, rz: 2.1 });
    };

    addCottage(20, -2, -0.45, false);
    addCottage(10, -1, 0.35, false);
    addCottage(4, -12, 1.2, true);
    addCottage(22, -15, -0.8, false);

    // Clara's Hearth Market Stall at (11.2, -10.5)
    {
      const sy = groundHeightAt(11.2, -10.5);
      const stall = new THREE.Group();
      stall.position.set(11.2, sy, -10.5);
      stall.rotation.y = 0.55;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 1.1), timberMat);
      counter.position.y = 0.48;
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), timberMat);
      postL.position.set(-1.15, 1.15, -0.4);
      const postR = postL.clone();
      postR.position.x = 1.15;
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 1.5), awningMat);
      awning.position.set(0, 2.25, 0.08);
      awning.rotation.x = 0.18;
      stall.add(counter, postL, postR, awning);
      villageGroup.add(stall);
      staticObstacleBoxes.push({ x: 11.2, y: sy + 1, z: -10.5, rx: 1.4, ry: 1.5, rz: 0.8 });
    }

    // Elena's Raised Garden Beds at (8, -16)
    for (let i = 0; i < 2; i++) {
      const gx = 7 + i * 2.4;
      const gz = -16.5;
      const gy = groundHeightAt(gx, gz);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 2.6), timberMat);
      bed.position.set(gx, gy + 0.16, gz);
      const dirt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 2.35), soilMat);
      dirt.position.set(gx, gy + 0.18, gz);
      villageGroup.add(bed, dirt);
      for (let r = -1; r <= 1; r++) {
        const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), cropMat);
        plant.position.set(gx, gy + 0.45, gz + r * 0.72);
        villageGroup.add(plant);
      }
    }

    // Two Interactive Village Benches around Plaza
    const benchSpecs: { id: string; x: number; z: number; rotY: number }[] = [
      { id: 'bench_plaza_south', x: 14, z: -4.8, rotY: 0 },
      { id: 'bench_plaza_east', x: 17.2, z: -8, rotY: -Math.PI / 2 },
    ];
    for (const bs of benchSpecs) {
      const by = groundHeightAt(bs.x, bs.z);
      const bg = new THREE.Group();
      bg.position.set(bs.x, by, bs.z);
      bg.rotation.y = bs.rotY;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.56), timberMat);
      seat.position.y = 0.46;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.1), timberMat);
      back.position.set(0, 0.72, -0.23);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.48), stoneMat);
      legL.position.set(-0.72, 0.22, 0);
      const legR = legL.clone();
      legR.position.x = 0.72;
      bg.add(seat, back, legL, legR);
      villageGroup.add(bg);
      benches.push({ id: bs.id, position: new THREE.Vector3(bs.x, by, bs.z), rotationY: bs.rotY });
    }

    scene.add(villageGroup);
  }

  // 7. World Surface Details: Lake Shoreline Reeds, Scattered Pebbles & Trail Lantern Signposts
  {
    const reedGeo = new THREE.CylinderGeometry(0.025, 0.045, 1.25, 5);
    reedGeo.translate(0, 0.62, 0);
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x4b7f52, roughness: 0.84 });
    const reedCount = 110;
    const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
    let rIdx = 0;
    for (let i = 0; i < 220 && rIdx < reedCount; i++) {
      const ang = (i / 220) * Math.PI * 2 + hash2(i, 4.1) * 0.12;
      const rad = 26 + hash2(5.2, i) * 6.5;
      const rx = 42 + Math.cos(ang) * rad;
      const rz = 24 + Math.sin(ang) * rad;
      const ry = groundHeightAt(rx, rz);
      if (ry < WATER_LEVEL - 0.35 || ry > WATER_LEVEL + 0.65) continue;
      if (Math.abs(rz - 24) < 2.2 && rx < 36) continue; // Keep footbridge entrance clear
      dummy.position.set(rx, ry, rz);
      dummy.rotation.set((hash2(rx, rz) - 0.5) * 0.25, ang, (hash2(rz, rx) - 0.5) * 0.25);
      dummy.scale.set(1, 0.75 + hash2(i, 9.3) * 0.6, 1);
      dummy.updateMatrix();
      reedInst.setMatrixAt(rIdx++, dummy.matrix);
    }
    reedInst.count = rIdx;
    reedInst.instanceMatrix.needsUpdate = true;
    reedInst.computeBoundingSphere();
    scene.add(reedInst);
    disposables.push(reedGeo, reedMat);

    // Scattered Trail & Forest Pebbles
    const pebbleGeo = new THREE.DodecahedronGeometry(0.24, 0);
    pebbleGeo.scale(1.3, 0.55, 1.0);
    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9 });
    const pebbleCount = 95;
    const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
    let pIdx = 0;
    for (let i = 0; i < 200 && pIdx < pebbleCount; i++) {
      const px = (hash2(i * 4.7, 2.3) - 0.5) * 190;
      const pz = (hash2(7.1, i * 3.9) - 0.5) * 190;
      const py = groundHeightAt(px, pz);
      if (py < WATER_LEVEL + 0.45) continue;
      if (px >= -4.5 && px <= 7.8 && pz >= 2.5 && pz <= 13.5) continue;
      dummy.position.set(px, py + 0.04, pz);
      dummy.rotation.set(0, hash2(px, pz) * Math.PI * 2, 0);
      dummy.scale.setScalar(0.55 + hash2(pz, px) * 0.95);
      dummy.updateMatrix();
      pebbleInst.setMatrixAt(pIdx++, dummy.matrix);
    }
    pebbleInst.count = pIdx;
    pebbleInst.instanceMatrix.needsUpdate = true;
    pebbleInst.computeBoundingSphere();
    scene.add(pebbleInst);
    disposables.push(pebbleGeo, pebbleMat);

    // Valley Trail Lantern Signposts
    const signPostWoodMat = new THREE.MeshStandardMaterial({ color: 0x5d3d24, roughness: 0.86 });
    const signLanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
    });
    const postGeo = new THREE.CylinderGeometry(0.07, 0.09, 2.2, 7);
    const armGeo = new THREE.BoxGeometry(0.75, 0.14, 0.08);
    const lanternGeo = new THREE.BoxGeometry(0.2, 0.24, 0.2);
    disposables.push(signPostWoodMat, signLanternMat, postGeo, armGeo, lanternGeo);

    const signSpots: [number, number, number][] = [
      [-2.8, 16.4, 0.3], // Homestead to Camp junction
      [8.2, 4.6, -0.5], // Homestead to Village junction
      [18.8, 19.6, 0.0], // Trail to Crystal Lake bridge
      [7.8, 21.8, 1.4], // Farmyard entrance path
    ];
    for (const [sx, sz, sRot] of signSpots) {
      const sy = groundHeightAt(sx, sz);
      const sg = new THREE.Group();
      sg.position.set(sx, sy, sz);
      sg.rotation.y = sRot;
      const sp = new THREE.Mesh(postGeo, signPostWoodMat);
      sp.position.y = 1.1;
      sp.castShadow = true;
      const sa = new THREE.Mesh(armGeo, signPostWoodMat);
      sa.position.set(0.32, 1.88, 0);
      const sl = new THREE.Mesh(lanternGeo, signLanternMat);
      sl.position.set(0.62, 1.68, 0);
      sg.add(sp, sa, sl);
      scene.add(sg);
    }
  }

  return {
    terrainMesh,
    terrainMat,
    waterMesh,
    riverMesh,
    waterMat,
    waterBumpTex,
    waterfallMesh,
    grassInstanced,
    grassMat,
    flowerInstanced,
    flowerMat,
    pineLeafMats,
    broadLeafMats,
    broadLeafCanopies,
    treeEntries,
    nodes,
    loreMeshes,
    benches,
    staticObstacleBoxes,
    disposables,
  };
}

const _seasonTmpGround = new THREE.Color();
const _seasonTmpSnow = new THREE.Color(0xeef5fc);
const _seasonTmpGrass = new THREE.Color();
const _seasonTmpPine = new THREE.Color();
const _seasonTmpBroad = new THREE.Color();
const _seasonTmpBroadAlt = new THREE.Color(0xeab308);
const _seasonTmpWater = new THREE.Color();

export function applySeasonAndWeatherToWorld(
  world: WorldBuildResult,
  season: SeasonId,
  wetGroundFactor: number,
  windStrength: number,
  snowCover: number,
  elapsed: number,
  dt: number,
): void {
  const cfg = SEASON_CONFIGS[season];
  const lerpAlpha = Math.min(1, dt * 1.4);

  // Terrain tint + wet surface specular sheen + snow frost lift
  _seasonTmpGround.setHex(cfg.groundTintHex);
  if (snowCover > 0.02) {
    _seasonTmpGround.lerp(_seasonTmpSnow, Math.min(0.75, snowCover * 0.72));
  }
  if (wetGroundFactor > 0.05) {
    _seasonTmpGround.multiplyScalar(1 - wetGroundFactor * 0.14);
  }
  world.terrainMat.color.lerp(_seasonTmpGround, lerpAlpha);
  world.terrainMat.roughness = THREE.MathUtils.damp(
    world.terrainMat.roughness,
    0.92 - wetGroundFactor * 0.44 + snowCover * 0.06,
    2.5,
    dt,
  );
  world.terrainMat.metalness = THREE.MathUtils.damp(
    world.terrainMat.metalness,
    0.04 + wetGroundFactor * 0.16,
    2.5,
    dt,
  );

  // Grass tint
  _seasonTmpGrass.setHex(cfg.grassTintHex);
  if (snowCover > 0.1) {
    _seasonTmpGrass.lerp(_seasonTmpSnow, snowCover * 0.6);
  }
  world.grassMat.color.lerp(_seasonTmpGrass, lerpAlpha);

  // Pine & Broadleaf foliage tints
  _seasonTmpPine.setHex(cfg.pineLeafHex);
  if (snowCover > 0.25) {
    _seasonTmpPine.lerp(_seasonTmpSnow, (snowCover - 0.25) * 0.35);
  }
  for (let i = 0; i < world.pineLeafMats.length; i++) {
    world.pineLeafMats[i].color.lerp(_seasonTmpPine, lerpAlpha);
  }

  _seasonTmpBroad.setHex(cfg.broadLeafHex);
  if (season === 'autumn') {
    world.broadLeafMats[0]?.color.lerp(_seasonTmpBroad, lerpAlpha);
    world.broadLeafMats[1]?.color.lerp(_seasonTmpBroadAlt, lerpAlpha);
  } else {
    for (let i = 0; i < world.broadLeafMats.length; i++) {
      world.broadLeafMats[i].color.lerp(_seasonTmpBroad, lerpAlpha);
    }
  }

  const targetCanopyScale =
    season === 'winter' ? 0.66 : season === 'autumn' ? 0.94 : 1.0;
  for (let i = 0; i < world.broadLeafCanopies.length; i++) {
    const c = world.broadLeafCanopies[i];
    const nextS = THREE.MathUtils.damp(c.scale.x, targetCanopyScale, 2.0, dt);
    c.scale.setScalar(nextS);
  }

  // Seasonal meadow wildflowers tint & winter dormancy
  const flowerTargetScale =
    season === 'winter' ? 0.01 : season === 'autumn' ? 0.65 : season === 'summer' ? 1.08 : 1.0;
  const nextFlowerY = THREE.MathUtils.damp(world.flowerInstanced.scale.y, flowerTargetScale, 2.2, dt);
  world.flowerInstanced.scale.set(1, nextFlowerY, 1);
  world.flowerInstanced.visible = nextFlowerY > 0.04;

  // Water tint, animated ripple offset, GLSL wave & foam + wave roughness
  _seasonTmpWater.setHex(cfg.waterTintHex);
  world.waterMat.color.lerp(_seasonTmpWater, lerpAlpha);
  world.waterMat.roughness = THREE.MathUtils.damp(
    world.waterMat.roughness,
    0.09 + windStrength * 0.22,
    2.5,
    dt,
  );
  world.waterBumpTex.offset.x = (elapsed * (0.025 + windStrength * 0.04)) % 1;
  world.waterBumpTex.offset.y = (elapsed * 0.018) % 1;

  const waterUniforms = world.waterMat.userData.waterUniforms as
    | { uTime: { value: number }; uWind: { value: number } }
    | undefined;
  if (waterUniforms) {
    waterUniforms.uTime.value = elapsed;
    waterUniforms.uWind.value = windStrength;
  }

  const grassUniforms = world.grassMat.userData.grassUniforms as
    | { uTime: { value: number }; uWind: { value: number } }
    | undefined;
  if (grassUniforms) {
    grassUniforms.uTime.value = elapsed;
    grassUniforms.uWind.value = windStrength;
  }

  // Wind sway across standing trees (zero allocation)
  const swayAmp = 0.008 + windStrength * 0.036;
  const swayFreq = 1.4 + windStrength * 2.4;
  for (let i = 0; i < world.treeEntries.length; i++) {
    const entry = world.treeEntries[i];
    if (!entry.group.visible) continue;
    entry.group.rotation.z = Math.sin(elapsed * swayFreq + entry.phase) * swayAmp;
    entry.group.rotation.x = Math.cos(elapsed * swayFreq * 0.8 + entry.phase) * swayAmp * 0.6;
  }
}
