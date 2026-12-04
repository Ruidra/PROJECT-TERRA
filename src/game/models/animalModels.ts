import * as THREE from 'three';
import { AnimalAnimState, FarmAnimalSpeciesId, PetSpeciesId } from '../types/game';

/**
 * Procedural composite Three.js animal rigs for all 5 domestic pet species
 * and 7 farm livestock species. Serves cleanly as articulated 3D game models
 * until external rigged GLB animal assets are optionally introduced in Phase 7.
 */
export interface AnimalVisualRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Object3D;
  limbs: THREE.Object3D[];
  wings: THREE.Object3D[];
  tail: THREE.Object3D | null;
  readyMarker: THREE.Object3D | null;
  baseBodyY: number;
  baseHeadY: number;
  baseHeadRotX: number;
}

export function createPetModel(
  species: PetSpeciesId,
  colorHex: string,
  accentHex: string,
): AnimalVisualRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.8 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 });

  const limbs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let tail: THREE.Object3D | null = null;
  const headGroup = new THREE.Group();
  let baseHeadY = 0.48;

  if (species === 'dog') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.58), mainMat);
    torso.position.y = 0.34;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.22), accentMat);
    chest.position.set(0, 0.33, 0.22);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 14), collarMat);
    collar.rotation.x = Math.PI / 2.3;
    collar.position.set(0, 0.46, 0.24);
    body.add(torso, chest, collar);

    baseHeadY = 0.54;
    headGroup.position.set(0, baseHeadY, 0.34);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), mainMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.16), accentMat);
    snout.position.set(0, -0.04, 0.16);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), noseMat);
    nose.position.set(0, -0.01, 0.24);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 5), mainMat);
    earL.position.set(-0.09, 0.14, -0.02);
    earL.rotation.z = 0.22;
    const earR = earL.clone();
    earR.position.x = 0.09;
    earR.rotation.z = -0.22;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
    eyeL.position.set(-0.07, 0.04, 0.12);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    headGroup.add(skull, snout, nose, earL, earR, eyeL, eyeR);
    body.add(headGroup);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.42, -0.29);
    const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.28, 6), accentMat);
    tailMesh.position.set(0, 0.1, -0.08);
    tailMesh.rotation.x = -0.75;
    tailPivot.add(tailMesh);
    body.add(tailPivot);
    tail = tailPivot;

    const legCoords: [number, number][] = [
      [-0.1, 0.2],
      [0.1, 0.2],
      [-0.1, -0.2],
      [0.1, -0.2],
    ];
    for (const [lx, lz] of legCoords) {
      const p = new THREE.Group();
      p.position.set(lx, 0.22, lz);
      const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.22, 6), mainMat);
      lMesh.position.y = -0.11;
      p.add(lMesh);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'cat') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.44), mainMat);
    torso.position.y = 0.25;
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.34), accentMat);
    belly.position.set(0, 0.21, 0.02);
    body.add(torso, belly);

    baseHeadY = 0.4;
    headGroup.position.set(0, baseHeadY, 0.25);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mainMat);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), accentMat);
    muzzle.position.set(0, -0.03, 0.1);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 4), mainMat);
    earL.position.set(-0.075, 0.12, 0);
    earL.rotation.z = 0.2;
    const earR = earL.clone();
    earR.position.x = 0.075;
    earR.rotation.z = -0.2;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
    eyeL.position.set(-0.05, 0.02, 0.1);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.05;
    headGroup.add(skull, muzzle, earL, earR, eyeL, eyeR);
    body.add(headGroup);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.3, -0.22);
    const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.32, 6), mainMat);
    tMesh.position.set(0, 0.14, -0.05);
    tMesh.rotation.x = -0.35;
    tailPivot.add(tMesh);
    body.add(tailPivot);
    tail = tailPivot;

    for (const [lx, lz] of [
      [-0.07, 0.15],
      [0.07, 0.15],
      [-0.07, -0.15],
      [0.07, -0.15],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.17, lz);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.17, 6), accentMat);
      m.position.y = -0.085;
      p.add(m);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'rabbit') {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mainMat);
    torso.scale.set(0.95, 0.9, 1.3);
    torso.position.y = 0.17;
    const cottonTail = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), accentMat);
    cottonTail.position.set(0, 0.18, -0.22);
    body.add(torso, cottonTail);
    tail = cottonTail;

    baseHeadY = 0.28;
    headGroup.position.set(0, baseHeadY, 0.18);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mainMat);
    const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.15, 4, 6), accentMat);
    earL.position.set(-0.055, 0.15, -0.02);
    earL.rotation.z = 0.18;
    const earR = earL.clone();
    earR.position.x = 0.055;
    earR.rotation.z = -0.18;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
    eyeL.position.set(-0.055, 0.02, 0.09);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.055;
    headGroup.add(skull, earL, earR, eyeL, eyeR);
    body.add(headGroup);

    for (const [lx, lz] of [
      [-0.07, 0.1],
      [0.07, 0.1],
      [-0.08, -0.1],
      [0.08, -0.1],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.09, lz);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.09), accentMat);
      m.position.y = -0.045;
      p.add(m);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'fox') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.56), mainMat);
    torso.position.y = 0.32;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.18), accentMat);
    chest.position.set(0, 0.31, 0.22);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12), collarMat);
    collar.rotation.x = Math.PI / 2.2;
    collar.position.set(0, 0.42, 0.25);
    body.add(torso, chest, collar);

    baseHeadY = 0.49;
    headGroup.position.set(0, baseHeadY, 0.32);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), mainMat);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), mainMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.02, 0.16);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), noseMat);
    earL.position.set(-0.075, 0.13, -0.02);
    const earR = earL.clone();
    earR.position.x = 0.075;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eyeL.position.set(-0.07, 0.03, 0.1);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    headGroup.add(skull, snout, earL, earR, eyeL, eyeR);
    body.add(headGroup);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.36, -0.28);
    const tailBody = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.38, 7), mainMat);
    tailBody.rotation.x = -Math.PI / 2 + 0.22;
    tailBody.position.set(0, 0.04, -0.18);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 7), accentMat);
    tailTip.position.set(0, 0.08, -0.35);
    tailPivot.add(tailBody, tailTip);
    body.add(tailPivot);
    tail = tailPivot;

    for (const [lx, lz] of [
      [-0.085, 0.2],
      [0.085, 0.2],
      [-0.085, -0.2],
      [0.085, -0.2],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.21, lz);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.21, 6), noseMat);
      m.position.y = -0.105;
      p.add(m);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'turtle') {
    const shell = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), mainMat);
    shell.scale.set(1.05, 0.65, 1.25);
    shell.position.y = 0.18;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.038, 6, 12), accentMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.05, 1.22, 1);
    rim.position.y = 0.13;
    body.add(shell, rim);

    baseHeadY = 0.16;
    headGroup.position.set(0, baseHeadY, 0.32);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), accentMat);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    eyeL.position.set(-0.045, 0.025, 0.07);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.045;
    headGroup.add(skull, eyeL, eyeR);
    body.add(headGroup);

    const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 5), accentMat);
    tMesh.rotation.x = -Math.PI / 2;
    tMesh.position.set(0, 0.12, -0.32);
    body.add(tMesh);
    tail = tMesh;

    for (const [lx, lz] of [
      [-0.14, 0.14],
      [0.14, 0.14],
      [-0.14, -0.14],
      [0.14, -0.14],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.11, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.11, 6), accentMat);
      leg.position.y = -0.055;
      p.add(leg);
      body.add(p);
      limbs.push(p);
    }
  } else {
    // Parrot or Songbird
    const isParrot = species === 'parrot';
    const sc = isParrot ? 1.0 : 0.66;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.13 * sc, 10, 8), mainMat);
    torso.scale.set(0.95, 1.3, 1.05);
    torso.position.y = 0.26 * sc;
    const breast = new THREE.Mesh(new THREE.SphereGeometry(0.1 * sc, 8, 8), accentMat);
    breast.position.set(0, 0.25 * sc, 0.05 * sc);
    body.add(torso, breast);

    baseHeadY = 0.44 * sc;
    headGroup.position.set(0, baseHeadY, 0.06 * sc);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.095 * sc, 10, 8), mainMat);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.036 * sc, 0.11 * sc, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.01, 0.11 * sc);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018 * sc, 6, 6), eyeMat);
    eyeL.position.set(-0.05 * sc, 0.02 * sc, 0.06 * sc);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.05 * sc;
    headGroup.add(skull, beak, eyeL, eyeR);
    if (isParrot) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 5), accentMat);
      crest.position.set(0, 0.11, -0.02);
      headGroup.add(crest);
    }
    body.add(headGroup);

    const wingL = new THREE.Group();
    wingL.position.set(-0.11 * sc, 0.3 * sc, 0);
    const wLM = new THREE.Mesh(new THREE.BoxGeometry(0.04 * sc, 0.18 * sc, 0.2 * sc), accentMat);
    wLM.position.set(-0.02 * sc, -0.05 * sc, -0.02 * sc);
    wingL.add(wLM);
    const wingR = new THREE.Group();
    wingR.position.set(0.11 * sc, 0.3 * sc, 0);
    const wRM = new THREE.Mesh(new THREE.BoxGeometry(0.04 * sc, 0.18 * sc, 0.2 * sc), accentMat);
    wRM.position.set(0.02 * sc, -0.05 * sc, -0.02 * sc);
    wingR.add(wRM);
    wings.push(wingL, wingR);

    const tailFeathers = new THREE.Mesh(
      new THREE.BoxGeometry(0.07 * sc, 0.02, 0.24 * sc),
      accentMat,
    );
    tailFeathers.position.set(0, 0.16 * sc, -0.15 * sc);
    tailFeathers.rotation.x = -0.4;
    tail = tailFeathers;

    for (const lx of [-0.045 * sc, 0.045 * sc]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.12 * sc, 5),
        beakMat,
      );
      leg.position.set(lx, 0.06 * sc, 0);
      body.add(leg);
      limbs.push(leg);
    }
    body.add(wingL, wingR, tailFeathers);
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(species === 'dog' ? 0.32 : 0.22, 12),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  return {
    root,
    body,
    head: headGroup,
    limbs,
    wings,
    tail,
    readyMarker: null,
    baseBodyY: body.position.y,
    baseHeadY,
    baseHeadRotX: 0,
  };
}

export function createFarmAnimalModel(
  species: FarmAnimalSpeciesId,
  colorHex: string,
  accentHex: string,
  isYoung: boolean,
): AnimalVisualRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.78 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const readyMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const limbs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let tail: THREE.Object3D | null = null;
  const headGroup = new THREE.Group();
  let baseHeadY = 0.6;

  if (species === 'chicken' || species === 'duck') {
    const isDuck = species === 'duck';
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mainMat);
    torso.scale.set(0.95, 0.9, 1.28);
    torso.position.y = 0.26;
    body.add(torso);

    baseHeadY = 0.46;
    headGroup.position.set(0, baseHeadY, 0.2);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mainMat);
    const beak = new THREE.Mesh(
      isDuck
        ? new THREE.BoxGeometry(0.09, 0.035, 0.13)
        : new THREE.ConeGeometry(0.035, 0.1, 6),
      beakMat,
    );
    if (!isDuck) beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.12);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    eyeL.position.set(-0.06, 0.03, 0.07);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.06;
    headGroup.add(headMesh, beak, eyeL, eyeR);
    if (!isDuck) {
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.1), accentMat);
      comb.position.set(0, 0.12, 0.01);
      headGroup.add(comb);
    }
    body.add(headGroup);

    const wingL = new THREE.Group();
    wingL.position.set(-0.18, 0.28, 0);
    const wLM = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.26), accentMat);
    wLM.position.x = -0.02;
    wingL.add(wLM);
    const wingR = new THREE.Group();
    wingR.position.set(0.18, 0.28, 0);
    const wRM = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.26), accentMat);
    wRM.position.x = 0.02;
    wingR.add(wRM);
    wings.push(wingL, wingR);

    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 5), accentMat);
    tailMesh.position.set(0, 0.34, -0.26);
    tailMesh.rotation.x = -0.5;
    tail = tailMesh;

    for (const lx of [-0.07, 0.07]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.12, 0);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 5), beakMat);
      l.position.y = -0.06;
      p.add(l);
      body.add(p);
      limbs.push(p);
    }
    body.add(wingL, wingR, tailMesh);
  } else if (species === 'cow') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 1.56), mainMat);
    torso.position.y = 0.92;
    const spot1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.52), accentMat);
    spot1.position.set(0, 1.0, 0.2);
    const spot2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.36, 0.44), accentMat);
    spot2.position.set(0, 0.85, -0.45);
    body.add(torso, spot1, spot2);

    baseHeadY = 1.15;
    headGroup.position.set(0, baseHeadY, 0.92);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.52), mainMat);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.2), accentMat);
    muzzle.position.set(0, -0.1, 0.3);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), beakMat);
    hornL.position.set(-0.22, 0.26, 0);
    hornL.rotation.z = 0.45;
    const hornR = hornL.clone();
    hornR.position.x = 0.22;
    hornR.rotation.z = -0.45;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
    eyeL.position.set(-0.18, 0.08, 0.26);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.18;
    headGroup.add(skull, muzzle, hornL, hornR, eyeL, eyeR);
    body.add(headGroup);

    const tPiv = new THREE.Group();
    tPiv.position.set(0, 1.1, -0.78);
    const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.55, 6), accentMat);
    tMesh.position.y = -0.26;
    tPiv.add(tMesh);
    body.add(tPiv);
    tail = tPiv;

    for (const [lx, lz] of [
      [-0.26, 0.52],
      [0.26, 0.52],
      [-0.26, -0.52],
      [0.26, -0.52],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.56, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.56, 7), mainMat);
      leg.position.y = -0.28;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.08, 7), hoofMat);
      hoof.position.y = -0.53;
      p.add(leg, hoof);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'goat' || species === 'sheep') {
    const isSheep = species === 'sheep';
    const torso = new THREE.Mesh(
      isSheep ? new THREE.SphereGeometry(0.46, 12, 10) : new THREE.BoxGeometry(0.46, 0.44, 0.92),
      mainMat,
    );
    if (isSheep) torso.scale.set(0.95, 0.9, 1.32);
    torso.position.y = 0.62;
    body.add(torso);

    baseHeadY = 0.84;
    headGroup.position.set(0, baseHeadY, 0.56);
    const skull = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.38),
      isSheep ? accentMat : mainMat,
    );
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.08), accentMat);
    earL.position.set(-0.18, 0.05, -0.02);
    earL.rotation.z = 0.25;
    const earR = earL.clone();
    earR.position.x = 0.18;
    earR.rotation.z = -0.25;
    headGroup.add(skull, earL, earR);
    if (!isSheep) {
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 6), hoofMat);
      hornL.position.set(-0.08, 0.22, -0.05);
      hornL.rotation.x = -0.35;
      const hornR = hornL.clone();
      hornR.position.x = 0.08;
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), accentMat);
      beard.position.set(0, -0.18, 0.12);
      beard.rotation.x = Math.PI;
      headGroup.add(hornL, hornR, beard);
    }
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    eyeL.position.set(-0.12, 0.05, 0.18);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;
    headGroup.add(eyeL, eyeR);
    body.add(headGroup);

    const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), accentMat);
    tMesh.position.set(0, 0.72, -0.52);
    tMesh.rotation.x = -0.45;
    body.add(tMesh);
    tail = tMesh;

    for (const [lx, lz] of [
      [-0.16, 0.3],
      [0.16, 0.3],
      [-0.16, -0.3],
      [0.16, -0.3],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.42, lz);
      const l = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.045, 0.42, 6),
        isSheep ? accentMat : mainMat,
      );
      l.position.y = -0.21;
      p.add(l);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'pig') {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mainMat);
    torso.scale.set(0.95, 0.85, 1.38);
    torso.position.y = 0.42;
    body.add(torso);

    baseHeadY = 0.48;
    headGroup.position.set(0, baseHeadY, 0.52);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mainMat);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 8), accentMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.21);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), accentMat);
    earL.position.set(-0.12, 0.18, 0.04);
    earL.rotation.x = 0.4;
    const earR = earL.clone();
    earR.position.x = 0.12;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
    eyeL.position.set(-0.09, 0.05, 0.18);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    headGroup.add(skull, snout, earL, earR, eyeL, eyeR);
    body.add(headGroup);

    const curlyTail = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 10), accentMat);
    curlyTail.position.set(0, 0.46, -0.52);
    body.add(curlyTail);
    tail = curlyTail;

    for (const [lx, lz] of [
      [-0.16, 0.26],
      [0.16, 0.26],
      [-0.16, -0.26],
      [0.16, -0.26],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.22, lz);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.22, 6), mainMat);
      l.position.y = -0.11;
      p.add(l);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'alpaca') {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 10), mainMat);
    torso.scale.set(0.9, 0.85, 1.38);
    torso.position.y = 0.78;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.72, 8), mainMat);
    neck.position.set(0, 1.24, 0.44);
    neck.rotation.x = 0.12;
    body.add(torso, neck);

    baseHeadY = 1.62;
    headGroup.position.set(0, baseHeadY, 0.5);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), accentMat);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.18), accentMat);
    muzzle.position.set(0, -0.04, 0.16);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 5), mainMat);
    earL.position.set(-0.09, 0.2, -0.02);
    const earR = earL.clone();
    earR.position.x = 0.09;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
    eyeL.position.set(-0.09, 0.04, 0.15);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    headGroup.add(skull, muzzle, earL, earR, eyeL, eyeR);
    body.add(headGroup);

    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 7), mainMat);
    tMesh.position.set(0, 0.86, -0.58);
    body.add(tMesh);
    tail = tMesh;

    for (const [lx, lz] of [
      [-0.17, 0.34],
      [0.17, 0.34],
      [-0.17, -0.34],
      [0.17, -0.34],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.52, lz);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.52, 7), mainMat);
      l.position.y = -0.26;
      p.add(l);
      body.add(p);
      limbs.push(p);
    }
  } else if (species === 'goose') {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mainMat);
    torso.scale.set(0.88, 0.85, 1.38);
    torso.position.y = 0.36;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.38, 7), mainMat);
    neck.position.set(0, 0.58, 0.24);
    neck.rotation.x = 0.22;
    body.add(torso, neck);

    baseHeadY = 0.78;
    headGroup.position.set(0, baseHeadY, 0.3);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.095, 9, 8), mainMat);
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.038, 0.14), beakMat);
    bill.position.set(0, -0.02, 0.11);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    eyeL.position.set(-0.05, 0.03, 0.06);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.05;
    headGroup.add(skull, bill, eyeL, eyeR);
    body.add(headGroup);

    const wingL = new THREE.Group();
    wingL.position.set(-0.2, 0.38, 0);
    const wLM = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.32), accentMat);
    wLM.position.x = -0.02;
    wingL.add(wLM);
    const wingR = new THREE.Group();
    wingR.position.set(0.2, 0.38, 0);
    const wRM = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.32), accentMat);
    wRM.position.x = 0.02;
    wingR.add(wRM);
    wings.push(wingL, wingR);

    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 5), accentMat);
    tailMesh.position.set(0, 0.42, -0.34);
    tailMesh.rotation.x = -0.55;
    tail = tailMesh;

    for (const lx of [-0.085, 0.085]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.18, 0);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 5), beakMat);
      l.position.y = -0.09;
      p.add(l);
      body.add(p);
      limbs.push(p);
    }
    body.add(wingL, wingR, tailMesh);
  } else {
    // Horse
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 1.72), mainMat);
    torso.position.y = 1.18;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.38), mainMat);
    neck.position.set(0, 1.56, 0.78);
    neck.rotation.x = 0.36;
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.16), accentMat);
    mane.position.set(0, 1.62, 0.62);
    mane.rotation.x = 0.36;
    body.add(torso, neck, mane);

    baseHeadY = 1.88;
    headGroup.position.set(0, baseHeadY, 1.02);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.62), mainMat);
    skull.rotation.x = 0.28;
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 5), mainMat);
    earL.position.set(-0.09, 0.2, -0.14);
    const earR = earL.clone();
    earR.position.x = 0.09;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeL.position.set(-0.14, 0.06, 0.04);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.14;
    headGroup.add(skull, earL, earR, eyeL, eyeR);
    body.add(headGroup);

    const tPiv = new THREE.Group();
    tPiv.position.set(0, 1.38, -0.86);
    const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.78, 7), accentMat);
    tMesh.position.set(0, -0.34, -0.1);
    tMesh.rotation.x = 0.22;
    tPiv.add(tMesh);
    body.add(tPiv);
    tail = tPiv;

    for (const [lx, lz] of [
      [-0.22, 0.64],
      [0.22, 0.64],
      [-0.22, -0.64],
      [0.22, -0.64],
    ]) {
      const p = new THREE.Group();
      p.position.set(lx, 0.88, lz);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.88, 7), mainMat);
      l.position.y = -0.44;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.09, 7), hoofMat);
      hoof.position.y = -0.84;
      p.add(l, hoof);
      body.add(p);
      limbs.push(p);
    }
  }

  // Product ready indicator orb floating gently above ready livestock
  const readyMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), readyMat);
  readyMarker.position.set(0, baseHeadY + 0.55, 0);
  readyMarker.visible = false;
  body.add(readyMarker);

  if (isYoung) {
    body.scale.setScalar(0.64);
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== readyMarker) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const shadowRadius =
    species === 'cow' || species === 'horse'
      ? 0.78
      : species === 'chicken' || species === 'duck'
        ? 0.24
        : 0.45;
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(shadowRadius * (isYoung ? 0.7 : 1), 14),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  return {
    root,
    body,
    head: headGroup,
    limbs,
    wings,
    tail,
    readyMarker,
    baseBodyY: body.position.y,
    baseHeadY,
    baseHeadRotX: 0,
  };
}

export function animateAnimalRig(
  rig: AnimalVisualRig,
  species: PetSpeciesId | FarmAnimalSpeciesId,
  anim: AnimalAnimState,
  speed: number,
  elapsed: number,
): void {
  const isBird =
    species === 'parrot' ||
    species === 'songbird' ||
    species === 'chicken' ||
    species === 'duck' ||
    species === 'goose';

  if (rig.readyMarker && rig.readyMarker.visible) {
    rig.readyMarker.rotation.y = elapsed * 2.4;
    rig.readyMarker.position.y = rig.baseHeadY + 0.52 + Math.sin(elapsed * 3.5) * 0.07;
  }

  // Reset vertical crouch/hop offsets cleanly
  let targetBodyY = rig.baseBodyY;
  let targetHeadRotX = rig.baseHeadRotX;
  let targetHeadRotY = Math.sin(elapsed * 1.1) * 0.12;

  if (anim === 'sleep') {
    targetBodyY = rig.baseBodyY - 0.14;
    rig.body.scale.y = 0.88 + Math.sin(elapsed * 1.6) * 0.02;
    targetHeadRotX = 0.35;
    targetHeadRotY = 0.15;
    for (const limb of rig.limbs) limb.rotation.x *= 0.85;
  } else {
    rig.body.scale.y = 1;
  }

  if (anim === 'sit') {
    targetBodyY = rig.baseBodyY - 0.1;
    targetHeadRotX = -0.1;
    for (let i = 0; i < rig.limbs.length; i++) {
      rig.limbs[i].rotation.x = i >= 2 ? -0.55 : 0.1;
    }
  } else if (anim === 'eat' || anim === 'drink') {
    targetHeadRotX = 0.62 + Math.sin(elapsed * (anim === 'drink' ? 7 : 5.5)) * 0.16;
    targetHeadRotY = Math.sin(elapsed * 2.2) * 0.1;
    for (const limb of rig.limbs) limb.rotation.x *= 0.85;
  } else if (anim === 'play') {
    targetBodyY = rig.baseBodyY + Math.abs(Math.sin(elapsed * 8.5)) * 0.18;
    rig.body.rotation.y = Math.sin(elapsed * 5) * 0.35;
    if (rig.tail) rig.tail.rotation.z = Math.sin(elapsed * 14) * 0.45;
  } else {
    rig.body.rotation.y *= 0.85;
  }

  if (anim === 'walk' || anim === 'run' || anim === 'follow' || speed > 0.15) {
    const strideFreq = anim === 'run' ? 12 : 7.5;
    const strideAmp = anim === 'run' ? 0.65 : 0.42;

    if (species === 'rabbit') {
      targetBodyY = rig.baseBodyY + Math.abs(Math.sin(elapsed * 9.5)) * 0.16;
    } else if (species === 'parrot' || species === 'songbird') {
      targetBodyY = rig.baseBodyY + 0.35 + Math.sin(elapsed * 6) * 0.12;
      if (rig.wings.length >= 2) {
        const flap = Math.sin(elapsed * 16) * 0.72;
        rig.wings[0].rotation.z = flap;
        rig.wings[1].rotation.z = -flap;
      }
    } else {
      for (let i = 0; i < rig.limbs.length; i++) {
        const phase = i === 0 || i === 3 ? 0 : Math.PI;
        rig.limbs[i].rotation.x = Math.sin(elapsed * strideFreq + phase) * strideAmp;
      }
      if (isBird && rig.wings.length >= 2) {
        const wFlap = Math.sin(elapsed * 10) * 0.18;
        rig.wings[0].rotation.z = wFlap;
        rig.wings[1].rotation.z = -wFlap;
      }
    }
  } else if (anim !== 'sit' && anim !== 'sleep') {
    for (const limb of rig.limbs) limb.rotation.x *= 0.85;
    if (isBird && rig.wings.length >= 2) {
      rig.wings[0].rotation.z *= 0.85;
      rig.wings[1].rotation.z *= 0.85;
    }
  }

  if (rig.tail && anim !== 'play') {
    rig.tail.rotation.z = Math.sin(elapsed * (species === 'dog' ? 7 : 2.5)) * 0.25;
  }

  rig.body.position.y += (targetBodyY - rig.body.position.y) * 0.25;
  rig.head.position.y = rig.baseHeadY;
  rig.head.rotation.x += (targetHeadRotX - rig.head.rotation.x) * 0.25;
  rig.head.rotation.y += (targetHeadRotY - rig.head.rotation.y) * 0.2;
}
