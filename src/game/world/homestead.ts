import * as THREE from 'three';

export interface HomeBoxCollider {
  x: number;
  z: number;
  rx: number;
  rz: number;
  label?: string;
}

export interface ChimneySmokePuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  phase: number;
}

export interface HomesteadRig {
  root: THREE.Group;
  roofGroup: THREE.Group;
  doorPivot: THREE.Group;
  doorAngle: number;
  bedBlanketMat: THREE.MeshStandardMaterial;
  bedFrameMat: THREE.MeshStandardMaterial;
  hearthLight: THREE.PointLight;
  ceilingLight: THREE.PointLight;
  bedLampLight: THREE.PointLight;
  windowMats: THREE.MeshStandardMaterial[];
  hearthFlame: THREE.Mesh;
  chimneyPuffs: ChimneySmokePuff[];
}

export const HOME_BOUNDS = {
  centerX: 2.0,
  centerZ: 8.0,
  floorY: 1.82,
  groundY: 1.65,
  minX: -2.5,
  maxX: 6.5,
  minZ: 4.2,
  maxZ: 11.72,
  doorX: 2.0,
  doorZ: 11.9,
  outsideEntryPos: new THREE.Vector3(2.0, 1.65, 13.15),
  insideEntryPos: new THREE.Vector3(2.0, 1.82, 10.75),
  bedPos: new THREE.Vector3(-1.05, 1.82, 5.55),
  bedStandPos: new THREE.Vector3(0.42, 1.82, 5.75),
  playerSleepPos: new THREE.Vector3(-0.58, 2.22, 5.55),
  partnerSleepPos: new THREE.Vector3(-1.5, 2.22, 5.55),
  sofaPlayerSeat: new THREE.Vector3(3.62, 1.82, 7.18),
  sofaPartnerSeat: new THREE.Vector3(2.78, 1.82, 7.18),
  sofaCenterPos: new THREE.Vector3(3.2, 1.82, 7.18),
  diningPlayerSeat: new THREE.Vector3(3.8, 1.82, 11.02),
  diningPartnerSeat: new THREE.Vector3(3.8, 1.82, 9.38),
  diningCenterPos: new THREE.Vector3(3.8, 1.82, 10.2),
  kitchenCookPos: new THREE.Vector3(5.05, 1.82, 9.25),
  porchSunsetPos: new THREE.Vector3(0.4, 1.65, 14.3),
  porchPartnerSunsetPos: new THREE.Vector3(1.25, 1.65, 14.3),
};

export function isPointInsideHomestead(x: number, z: number): boolean {
  return (
    x >= HOME_BOUNDS.minX - 0.1 &&
    x <= HOME_BOUNDS.maxX + 0.1 &&
    z >= HOME_BOUNDS.minZ - 0.1 &&
    z <= HOME_BOUNDS.maxZ + 0.1
  );
}

export function getHomeInteriorColliders(doorOpen: boolean): HomeBoxCollider[] {
  const boxes: HomeBoxCollider[] = [
    // Perimeter walls
    { x: 2.0, z: 3.95, rx: 4.85, rz: 0.25 }, // North back wall
    { x: -2.75, z: 8.0, rx: 0.25, rz: 4.15 }, // West wall
    { x: 6.75, z: 8.0, rx: 0.25, rz: 4.15 }, // East wall
    { x: -0.75, z: 11.95, rx: 2.05, rz: 0.25 }, // South-west wall
    { x: 4.75, z: 11.95, rx: 2.05, rz: 0.25 }, // South-east wall
    // Furniture inside
    { x: -1.05, z: 5.55, rx: 1.02, rz: 1.15, label: 'bed' }, // Double bed
    { x: 0.42, z: 4.65, rx: 0.34, rz: 0.34, label: 'nightstand' }, // Nightstand
    { x: -2.18, z: 8.2, rx: 0.4, rz: 0.72, label: 'wardrobe' }, // Wardrobe
    { x: 3.2, z: 4.42, rx: 0.85, rz: 0.38, label: 'fireplace' }, // Hearth
    { x: 3.2, z: 5.8, rx: 0.72, rz: 0.42, label: 'coffee_table' }, // Coffee table
    { x: 3.2, z: 7.22, rx: 1.08, rz: 0.45, label: 'sofa' }, // Sofa
    { x: 6.18, z: 5.4, rx: 0.35, rz: 0.75, label: 'bookshelf' }, // Bookshelf
    { x: 6.0, z: 9.3, rx: 0.5, rz: 1.55, label: 'kitchen_counter' }, // Kitchen counter & stove
    { x: 3.8, z: 10.2, rx: 0.72, rz: 0.52, label: 'dining_table' }, // Dining table
  ];

  if (!doorOpen) {
    boxes.push({ x: 2.0, z: 11.95, rx: 0.75, rz: 0.22, label: 'door' });
  }
  return boxes;
}

export function resolveHomeCollisions(
  pos: THREE.Vector3,
  radius: number,
  doorOpen: boolean,
  skipFurniture = false,
): void {
  const colliders = getHomeInteriorColliders(doorOpen);
  for (const box of colliders) {
    if (skipFurniture && box.label) continue;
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

export function buildHomestead(scene: THREE.Scene): HomesteadRig {
  const root = new THREE.Group();
  const baseY = HOME_BOUNDS.groundY;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9, metalness: 0.06 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5234, roughness: 0.82, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b311e, roughness: 0.86, metalness: 0.05 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x9b6e44, roughness: 0.76, metalness: 0.04 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b3a3a, roughness: 0.74, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.3, metalness: 0.82 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.92 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x3b4d61, roughness: 0.86 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 });
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.75 });
  const bedBlanketMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.84 });

  // Stone foundation & wooden interior floor (center at x=2, z=8)
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.24, 8.2), stoneMat);
  foundation.position.set(2, baseY + 0.06, 8);
  foundation.receiveShadow = true;

  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.06, 7.7), floorMat);
  interiorFloor.position.set(2, HOME_BOUNDS.floorY - 0.02, 8);
  interiorFloor.receiveShadow = true;

  // Front Porch & Steps at z = 12.1 .. 13.7
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 1.5), darkWoodMat);
  porchDeck.position.set(2, baseY + 0.08, 12.75);
  porchDeck.receiveShadow = true;
  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.55), woodMat);
  porchStep.position.set(2, baseY + 0.03, 13.68);
  root.add(foundation, interiorFloor, porchDeck, porchStep);

  // Exterior & Interior Walls (height 2.85)
  const wallH = 2.85;
  const wallY = HOME_BOUNDS.floorY + wallH / 2;

  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(9.7, wallH, 0.24), plasterMat);
  wallBack.position.set(2, wallY, 3.98);
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 8.1), plasterMat);
  wallLeft.position.set(-2.72, wallY, 8.0);
  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 8.1), plasterMat);
  wallRight.position.set(6.72, wallY, 8.0);
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(4.06, wallH, 0.24), plasterMat);
  frontLeft.position.set(-0.75, wallY, 11.95);
  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(4.06, wallH, 0.24), plasterMat);
  frontRight.position.set(4.75, wallY, 11.95);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.26), darkWoodMat);
  lintel.position.set(2.0, HOME_BOUNDS.floorY + 2.49, 11.95);
  root.add(wallBack, wallLeft, wallRight, frontLeft, frontRight, lintel);

  // Corner Timber Beams
  for (const [bx, bz] of [
    [-2.74, 4.0],
    [6.74, 4.0],
    [-2.74, 11.95],
    [6.74, 11.95],
  ]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH + 0.05, 0.32), darkWoodMat);
    beam.position.set(bx, wallY, bz);
    root.add(beam);
  }

  // Glowing Windows with Timber Frames
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.1,
    });
    windowMats.push(winMat);
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 0.28), darkWoodMat);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.82, 0.3), winMat);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.32), darkWoodMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 0.32), darkWoodMat);
    wg.add(frame, glass, mullionV, mullionH);
    root.add(wg);
  };
  addWindow(-0.7, HOME_BOUNDS.floorY + 1.48, 11.95, 0);
  addWindow(4.7, HOME_BOUNDS.floorY + 1.48, 11.95, 0);
  addWindow(-2.72, HOME_BOUNDS.floorY + 1.48, 6.2, Math.PI / 2);
  addWindow(6.72, HOME_BOUNDS.floorY + 1.48, 9.6, Math.PI / 2);

  // Hinged Animated Front Door (pivot at left jamb x=1.34, z=11.95)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(1.34, HOME_BOUNDS.floorY, 11.95);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.1, 0.1), woodMat);
  doorPanel.position.set(0.66, 1.05, 0);
  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 0.12), darkWoodMat);
  doorTrim.position.set(0.66, 1.05, 0);
  const knobOut = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), brassMat);
  knobOut.position.set(1.14, 0.98, 0.08);
  const knobIn = knobOut.clone();
  knobIn.position.z = -0.08;
  doorPivot.add(doorPanel, doorTrim, knobOut, knobIn);
  root.add(doorPivot);

  // Porch Lantern & Mailbox
  const porchLantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.28, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.0 }),
  );
  porchLantern.position.set(2.95, HOME_BOUNDS.floorY + 2.05, 12.18);
  const mailboxPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.0, 8), darkWoodMat);
  mailboxPost.position.set(3.85, baseY + 0.5, 13.5);
  const mailboxTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.45), cushionMat);
  mailboxTop.position.set(3.85, baseY + 1.08, 13.5);
  root.add(porchLantern, mailboxPost, mailboxTop);

  // ========================================================
  // INTERIOR FURNITURE (Bed, Nightstand, Sofa, Hearth, Kitchen, Dining)
  // ========================================================
  const fy = HOME_BOUNDS.floorY;

  // 1. BEDROOM (West / North-West)
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-1.05, fy, 5.55);
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.34, 2.2), bedFrameMat);
  bedBase.position.y = 0.2;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.95, 0.14), bedFrameMat);
  headboard.position.set(0, 0.55, -1.06);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 2.04), pillowMat);
  mattress.position.set(0, 0.42, 0.02);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.12, 1.38), bedBlanketMat);
  blanket.position.set(0, 0.5, 0.32);
  const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.4), pillowMat);
  pillowL.position.set(-0.44, 0.56, -0.72);
  const pillowR = pillowL.clone();
  pillowR.position.x = 0.44;
  bedGroup.add(bedBase, headboard, mattress, blanket, pillowL, pillowR);
  root.add(bedGroup);

  // Nightstand & Bedside Lamp
  const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 0.55), darkWoodMat);
  nightstand.position.set(0.42, fy + 0.28, 4.65);
  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.25, 8), brassMat);
  lampStand.position.set(0.42, fy + 0.68, 4.65);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.7 }),
  );
  lampShade.position.set(0.42, fy + 0.88, 4.65);
  root.add(nightstand, lampStand, lampShade);

  // Wardrobe
  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.9, 1.3), darkWoodMat);
  wardrobe.position.set(-2.18, fy + 0.95, 8.2);
  root.add(wardrobe);

  // 2. LIVING ROOM (Center)
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.02, 2.3), rugMat);
  rug.position.set(3.2, fy + 0.015, 6.0);
  root.add(rug);

  // Fireplace Hearth
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.25, 0.65), stoneMat);
  hearth.position.set(3.2, fy + 0.62, 4.42);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.0, 0.5), stoneMat);
  chimney.position.set(3.2, fy + 2.0, 4.42);
  const firebox = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.62, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }),
  );
  firebox.position.set(3.2, fy + 0.38, 4.62);
  const hearthFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.36, 6),
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  );
  hearthFlame.position.set(3.2, fy + 0.32, 4.65);
  root.add(hearth, chimney, firebox, hearthFlame);

  // Framed Family Photograph on Wall beside Hearth
  const photoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.06), brassMat);
  photoFrame.position.set(1.55, fy + 1.65, 4.12);
  const photoCanvas = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.4, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 }),
  );
  photoCanvas.position.set(1.55, fy + 1.65, 4.13);
  root.add(photoFrame, photoCanvas);

  // Sofa & Coffee Table
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(3.2, fy, 7.22);
  const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.34, 0.76), cushionMat);
  sofaSeat.position.y = 0.28;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 0.18), cushionMat);
  sofaBack.position.set(0, 0.62, 0.29);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.48, 0.78), darkWoodMat);
  armL.position.set(-0.92, 0.42, 0);
  const armR = armL.clone();
  armR.position.x = 0.92;
  sofaGroup.add(sofaSeat, sofaBack, armL, armR);
  root.add(sofaGroup);

  const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.38, 0.72), woodMat);
  coffeeTable.position.set(3.2, fy + 0.19, 5.8);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 8), pillowMat);
  mug.position.set(3.45, fy + 0.44, 5.75);
  const bookshelf = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.75, 1.35), woodMat);
  bookshelf.position.set(6.18, fy + 0.88, 5.4);
  root.add(coffeeTable, mug, bookshelf);

  // Bookshelf colored book spines
  const bookPalette = [0xb91c1c, 0x1d4ed8, 0x047857, 0xd97706, 0x7e22ce];
  for (let b = 0; b < 10; b++) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.24, 0.07),
      new THREE.MeshStandardMaterial({ color: bookPalette[b % bookPalette.length], roughness: 0.72 }),
    );
    const shelfRow = b < 5 ? 0.56 : 1.16;
    const slotOffset = ((b % 5) - 2) * 0.18;
    book.position.set(6.02, fy + shelfRow, 5.4 + slotOffset);
    root.add(book);
  }

  // Nursery Corner: Kids Play Rug, Wooden Cradle & Toy Blocks (South-West Indoor Corner)
  const playRug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 0.02, 18),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.92 }),
  );
  playRug.position.set(-1.35, fy + 0.014, 9.75);
  const cradleBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.64), bedFrameMat);
  cradleBody.position.set(-1.55, fy + 0.34, 9.7);
  const cradleBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.12, 0.54),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.86 }),
  );
  cradleBlanket.position.set(-1.55, fy + 0.48, 9.7);
  const toyBlockA = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 }),
  );
  toyBlockA.position.set(-0.78, fy + 0.09, 10.25);
  const toyBlockB = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 }),
  );
  toyBlockB.position.set(-0.6, fy + 0.09, 10.12);
  toyBlockB.rotation.y = 0.5;
  root.add(playRug, cradleBody, cradleBlanket, toyBlockA, toyBlockB);

  // Indoor Potted Plant beside West Wall & Porch Flower Planter Box
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.82 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 10), potMat);
  pot.position.set(-2.1, fy + 0.17, 11.25);
  const fern = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), leafMat);
  fern.position.set(-2.1, fy + 0.52, 11.25);
  root.add(pot, fern);

  const porchPlanter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.34), darkWoodMat);
  porchPlanter.position.set(0.35, baseY + 0.24, 12.28);
  const porchSoil = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.95 }),
  );
  porchSoil.position.set(0.35, baseY + 0.34, 12.28);
  root.add(porchPlanter, porchSoil);
  for (let f = 0; f < 4; f++) {
    const fl = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({ color: f % 2 === 0 ? 0xf472b6 : 0xfacc15, roughness: 0.7 }),
    );
    fl.position.set(-0.02 + f * 0.24, baseY + 0.44, 12.28);
    root.add(fl);
  }

  // 3. KITCHEN & DINING (East / South-East)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.9, 2.95), woodMat);
  counter.position.set(6.0, fy + 0.45, 9.3);
  const stoveTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.08, 0.95),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 }),
  );
  stoveTop.position.set(6.0, fy + 0.92, 9.25);
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.22, 10), brassMat);
  kettle.position.set(5.92, fy + 1.08, 9.25);
  root.add(counter, stoveTop, kettle);

  // Dining Table + Plates, Fruit Bowl & 2 Chairs
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.92), woodMat);
  tableTop.position.set(3.8, fy + 0.76, 10.2);
  const fruitBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.1, 12), brassMat);
  fruitBowl.position.set(3.8, fy + 0.85, 10.2);
  const plateA = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.025, 12), pillowMat);
  plateA.position.set(3.8, fy + 0.82, 10.48);
  const plateB = plateA.clone();
  plateB.position.z = 9.92;
  root.add(fruitBowl, plateA, plateB);
  for (const [lx, lz] of [
    [3.22, 9.82],
    [4.38, 9.82],
    [3.22, 10.58],
    [4.38, 10.58],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), darkWoodMat);
    leg.position.set(lx, fy + 0.37, lz);
    root.add(leg);
  }
  const addChair = (cx: number, cz: number, rotY: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, fy, cz);
    cg.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), darkWoodMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.08), darkWoodMat);
    back.position.set(0, 0.72, -0.2);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.42), woodMat);
    base.position.y = 0.22;
    cg.add(seat, back, base);
    root.add(cg);
  };
  addChair(3.8, 11.02, Math.PI);
  addChair(3.8, 9.38, 0);
  root.add(tableTop);

  // Interior Warm Lights
  const ceilingLight = new THREE.PointLight(0xffdfb0, 1.35, 16, 1.5);
  ceilingLight.position.set(2.2, fy + 2.55, 8.2);
  const bedLampLight = new THREE.PointLight(0xffbe73, 0.95, 7.5, 1.6);
  bedLampLight.position.set(0.42, fy + 1.05, 4.65);
  const hearthLight = new THREE.PointLight(0xff8c3b, 1.2, 8.5, 1.6);
  hearthLight.position.set(3.2, fy + 0.65, 5.1);
  root.add(ceilingLight, bedLampLight, hearthLight);

  // Pitched Roof (hidden smoothly when player is inside)
  const roofGroup = new THREE.Group();
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 9.0), roofMat);
  roofL.position.set(-0.35, HOME_BOUNDS.floorY + 3.65, 8.0);
  roofL.rotation.z = 0.44;
  roofL.castShadow = true;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 9.0), roofMat);
  roofR.position.set(4.35, HOME_BOUNDS.floorY + 3.65, 8.0);
  roofR.rotation.z = -0.44;
  roofR.castShadow = true;
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9.1, 8), darkWoodMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(2.0, HOME_BOUNDS.floorY + 4.8, 8.0);
  const gableFront = new THREE.Mesh(new THREE.ConeGeometry(4.95, 2.0, 4), plasterMat);
  gableFront.scale.set(1.38, 1, 0.05);
  gableFront.rotation.y = Math.PI / 4;
  gableFront.position.set(2.0, HOME_BOUNDS.floorY + 3.55, 11.95);
  const gableBack = gableFront.clone();
  gableBack.position.z = 3.98;
  const roofChimney = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.85, 0.56), stoneMat);
  roofChimney.position.set(3.2, HOME_BOUNDS.floorY + 4.35, 4.42);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.72), darkWoodMat);
  chimneyCap.position.set(3.2, HOME_BOUNDS.floorY + 5.28, 4.42);
  roofGroup.add(roofL, roofR, ridge, gableFront, gableBack, roofChimney, chimneyCap);

  // Rising chimney smoke puffs
  const smokeGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const chimneyPuffs: ChimneySmokePuff[] = [];
  for (let i = 0; i < 8; i++) {
    const smMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(smokeGeo, smMat);
    puff.position.set(3.2, HOME_BOUNDS.floorY + 5.4, 4.42);
    roofGroup.add(puff);
    chimneyPuffs.push({ mesh: puff, mat: smMat, phase: i / 8 });
  }
  root.add(roofGroup);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !chimneyPuffs.some((p) => p.mesh === obj)) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  scene.add(root);

  return {
    root,
    roofGroup,
    doorPivot,
    doorAngle: 0,
    bedBlanketMat,
    bedFrameMat,
    hearthLight,
    ceilingLight,
    bedLampLight,
    windowMats,
    hearthFlame,
    chimneyPuffs,
  };
}

export function updateHomestead(
  rig: HomesteadRig,
  dt: number,
  elapsed: number,
  isPlayerInside: boolean,
  worldTime: number,
  doorOpenTarget: boolean,
  bedQuality: number,
): void {
  // Smooth swinging door animation
  const targetAngle = doorOpenTarget ? -Math.PI * 0.56 : 0;
  rig.doorAngle = THREE.MathUtils.damp(rig.doorAngle, targetAngle, 9, dt);
  rig.doorPivot.rotation.y = rig.doorAngle;

  // Hide roof when inside for clean indoor view
  rig.roofGroup.visible = !isPlayerInside;

  // Bed visual quality styling
  if (bedQuality >= 3) {
    rig.bedBlanketMat.color.setHex(0x1e3a8a); // Royal Starlight quilt
    rig.bedFrameMat.color.setHex(0x7c5228);
  } else if (bedQuality === 2) {
    rig.bedBlanketMat.color.setHex(0xb45309); // Cozy Amber quilt
    rig.bedFrameMat.color.setHex(0x5c3a21);
  } else {
    rig.bedBlanketMat.color.setHex(0x64748b); // Simple linen
    rig.bedFrameMat.color.setHex(0x475569);
  }

  // Lighting: hearth flicker, evening window glow, warm indoor illumination
  const isNight = worldTime >= 18.5 || worldTime < 6.5;
  const winGlow = isNight ? 0.95 : 0.22;
  for (const wm of rig.windowMats) {
    wm.emissiveIntensity = winGlow;
  }

  const flicker = 1 + Math.sin(elapsed * 8.3) * 0.14 + Math.cos(elapsed * 13.7) * 0.08;
  rig.hearthLight.intensity = (isPlayerInside ? 1.45 : 0.5) * flicker;
  rig.hearthFlame.scale.set(1, 0.9 + Math.sin(elapsed * 11) * 0.18, 1);

  rig.ceilingLight.intensity = isPlayerInside ? (isNight ? 1.75 : 1.35) : isNight ? 0.65 : 0.15;
  rig.bedLampLight.intensity = isPlayerInside || isNight ? 1.05 : 0.25;

  // Chimney smoke rising above cottage roof
  if (!isPlayerInside) {
    for (let i = 0; i < rig.chimneyPuffs.length; i++) {
      const p = rig.chimneyPuffs[i];
      const cycle = (elapsed * 0.22 + p.phase) % 1;
      p.mesh.position.set(
        3.2 + cycle * 0.9 + Math.sin(elapsed * 1.4 + i) * 0.14,
        HOME_BOUNDS.floorY + 5.38 + cycle * 3.1,
        4.42 + Math.cos(elapsed * 1.1 + i) * 0.12,
      );
      const sc = 0.7 + cycle * 1.65;
      p.mesh.scale.setScalar(sc);
      p.mat.opacity = Math.sin(cycle * Math.PI) * 0.34;
    }
  }
}
