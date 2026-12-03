import * as THREE from 'three';
import {
  HairStyle,
  NpcActivityState,
  NpcAppearance,
  NpcMood,
  NpcWorkStyle,
} from '../types/game';

export interface NpcVisualRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  moodIndicator: THREE.Mesh;
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  mouth: THREE.Mesh;
  umbrellaGroup: THREE.Group;
}

export function buildHairMesh(
  style: HairStyle,
  colorHex: string,
): THREE.Group {
  const hairGroup = new THREE.Group();
  const hairMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.82,
    metalness: 0.05,
  });

  // Sculpted hemisphere hair cap wrapping rounded cranium
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.152, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  crown.scale.set(0.96, 1.05, 1.03);
  crown.position.set(0, 0.012, -0.008);
  crown.rotation.x = -0.18;
  crown.castShadow = true;
  hairGroup.add(crown);

  switch (style) {
    case 'short_crop': {
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), hairMat);
      back.scale.set(0.94, 0.82, 0.72);
      back.position.set(0, 0.01, -0.045);
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.06), hairMat);
      fringe.position.set(0, 0.108, 0.105);
      fringe.rotation.x = 0.25;
      hairGroup.add(back, fringe);
      break;
    }
    case 'long_waves': {
      const drapeBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.165, 0.34, 12),
        hairMat,
      );
      drapeBack.scale.set(1.0, 1, 0.65);
      drapeBack.position.set(0, -0.12, -0.07);
      drapeBack.castShadow = true;

      const sideL = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.24, 6, 10), hairMat);
      sideL.position.set(-0.135, -0.08, 0.0);
      sideL.rotation.z = 0.08;
      const sideR = sideL.clone();
      sideR.position.x = 0.135;
      sideR.rotation.z = -0.08;
      hairGroup.add(drapeBack, sideL, sideR);
      break;
    }
    case 'ponytail': {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.038, 0.012, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }),
      );
      band.position.set(0, 0.035, -0.15);
      const tail = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.042, 0.24, 6, 10),
        hairMat,
      );
      tail.position.set(0, -0.08, -0.19);
      tail.rotation.x = 0.32;
      tail.castShadow = true;
      hairGroup.add(band, tail);
      break;
    }
    case 'curly_bob': {
      const puffPositions: [number, number, number, number][] = [
        [-0.125, 0.03, -0.02, 0.082],
        [0.125, 0.03, -0.02, 0.082],
        [-0.105, -0.05, -0.08, 0.085],
        [0.105, -0.05, -0.08, 0.085],
        [0, 0.02, -0.125, 0.095],
        [0, -0.06, -0.115, 0.09],
      ];
      for (const [px, py, pz, r] of puffPositions) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), hairMat);
        puff.position.set(px, py, pz);
        puff.castShadow = true;
        hairGroup.add(puff);
      }
      break;
    }
    case 'ranger_sweep': {
      const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.15, 5, 8), hairMat);
      bang.position.set(0.02, 0.11, 0.105);
      bang.rotation.z = Math.PI * 0.44;
      bang.rotation.y = -0.2;
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.13, 6, 10), hairMat);
      back.scale.set(1.15, 1, 0.68);
      back.position.set(0, -0.03, -0.095);
      hairGroup.add(bang, back);
      break;
    }
  }

  return hairGroup;
}

function buildAccessory(
  appearance: NpcAppearance,
  headGroup: THREE.Group,
  bodyPivot: THREE.Group,
): void {
  const acc = appearance.accessory ?? 'none';
  if (acc === 'none') return;

  if (acc === 'glasses') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.3,
      metalness: 0.72,
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.42,
    });
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.005, 6, 16), frameMat);
    ringL.position.set(-0.052, 0.02, 0.146);
    const ringR = ringL.clone();
    ringR.position.x = 0.052;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.006), frameMat);
    bridge.position.set(0, 0.024, 0.148);
    const lensL = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), lensMat);
    lensL.position.set(-0.052, 0.02, 0.145);
    const lensR = lensL.clone();
    lensR.position.x = 0.052;
    headGroup.add(ringL, ringR, bridge, lensL, lensR);
  } else if (acc === 'sunhat') {
    const strawMat = new THREE.MeshStandardMaterial({ color: 0xe3c27a, roughness: 0.86 });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: appearance.accentColor,
      roughness: 0.65,
    });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.02, 18), strawMat);
    brim.position.set(0, 0.13, -0.01);
    brim.rotation.x = -0.08;
    brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.155, 0.09, 14), strawMat);
    crown.position.set(0, 0.175, -0.015);
    crown.rotation.x = -0.08;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.158, 0.022, 14), ribbonMat);
    band.position.set(0, 0.142, -0.012);
    band.rotation.x = -0.08;
    headGroup.add(brim, crown, band);
  } else if (acc === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({
      color: appearance.accentColor,
      roughness: 0.72,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.156, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      capMat,
    );
    dome.position.set(0, 0.04, 0);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.016, 12, 1, false, -0.9, 1.8), capMat);
    visor.position.set(0, 0.06, 0.08);
    visor.rotation.x = 0.16;
    headGroup.add(dome, visor);
  } else if (acc === 'apron') {
    const apronMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.03), apronMat);
    bib.position.set(0, 1.12, 0.135);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.22, 0.34, 12, 1, false, -1.1, 2.2), apronMat);
    skirt.position.set(0, 0.82, 0.03);
    skirt.scale.set(1.04, 1, 0.75);
    bodyPivot.add(bib, skirt);
  } else if (acc === 'satchel') {
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.76 });
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.54, 0.28), leatherMat);
    strap.position.set(0.02, 1.12, 0);
    strap.rotation.z = -0.58;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.18), leatherMat);
    bag.position.set(-0.22, 0.88, 0.02);
    bag.castShadow = true;
    bodyPivot.add(strap, bag);
  } else if (acc === 'stethoscope') {
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 18, Math.PI * 1.4), tubeMat);
    loop.position.set(0, 1.35, 0.02);
    loop.rotation.x = Math.PI * 0.45;
    loop.rotation.z = -Math.PI * 0.2;
    const chestPiece = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 10), metalMat);
    chestPiece.rotation.x = Math.PI / 2;
    chestPiece.position.set(0.05, 1.21, 0.145);
    bodyPivot.add(loop, chestPiece);
  }
}

export function createNpcModel(appearance: NpcAppearance): NpcVisualRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: appearance.skinTone,
    roughness: 0.68,
    metalness: 0.02,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: appearance.outfitColor,
    roughness: 0.78,
    metalness: 0.06,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: appearance.accentColor,
    roughness: 0.58,
    metalness: 0.16,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: appearance.pantsColor ?? '#2d3748',
    roughness: 0.86,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x452c1b,
    roughness: 0.78,
    metalness: 0.08,
  });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.72 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.32, metalness: 0.78 });

  const isMale = appearance.gender === 'male';
  const shoulderHalf = isMale ? 0.24 : 0.21;

  // Pelvis + Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.185, 0.16, 14), legMat);
  pelvis.scale.set(1.12, 1, 0.74);
  pelvis.position.y = 0.82;
  pelvis.castShadow = true;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.05, 14), beltMat);
  belt.scale.set(1.12, 1, 0.74);
  belt.position.y = 0.88;

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.048, 0.03), buckleMat);
  buckle.position.set(0, 0.88, 0.135);

  // Sculpted tapered torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(isMale ? 0.215 : 0.188, isMale ? 0.17 : 0.155, 0.47, 14),
    outfitMat,
  );
  torso.scale.set(1.06, 1, 0.65);
  torso.position.y = 1.125;
  torso.castShadow = true;

  // Collar / scarf ring
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 8, 16), accentMat);
  scarf.rotation.x = Math.PI * 0.48;
  scarf.position.y = 1.36;
  scarf.castShadow = true;

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.12, 10), skinMat);
  neck.position.y = 1.42;

  bodyPivot.add(pelvis, belt, buckle, torso, scarf, neck);

  // Head + Natural Facial Features + Hairstyle
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.144, 16, 14), skinMat);
  cranium.scale.set(0.94, 1.06, 1.0);
  cranium.castShadow = true;

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.096, 12, 10), skinMat);
  jaw.scale.set(0.92, 0.88, 0.88);
  jaw.position.set(0, -0.058, 0.025);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.052, 7), skinMat);
  nose.position.set(0, -0.004, 0.145);
  nose.rotation.x = Math.PI * 0.42;

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 8), skinMat);
  earL.scale.set(0.42, 0.9, 0.72);
  earL.position.set(-0.135, 0.0, -0.008);
  const earR = earL.clone();
  earR.position.x = 0.135;

  // Expressive Eyes (sclera + iris)
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25 });

  const createEye = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.02, 0.123);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), scleraMat);
    sclera.scale.set(1.12, 0.82, 0.45);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), irisMat);
    iris.position.z = 0.007;
    g.add(sclera, iris);
    return g;
  };
  const eyeL = createEye(-0.052);
  const eyeR = createEye(0.052);

  const browMat = new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.8 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.013, 0.018), browMat);
  browL.position.set(-0.052, 0.054, 0.132);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.013, 0.018), browMat);
  browR.position.set(0.052, 0.054, 0.132);

  const mouth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.011, 0.036, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x9f5f52, roughness: 0.52 }),
  );
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.062, 0.132);

  const hair = buildHairMesh(appearance.hairStyle, appearance.hairColor);
  headGroup.add(cranium, jaw, nose, earL, earR, eyeL, eyeR, browL, browR, mouth, hair);
  bodyPivot.add(headGroup);

  // Build outfit/head accessories
  buildAccessory(appearance, headGroup, bodyPivot);

  // Floating subtle diamond marker above friendly/quest NPCs
  const moodIndicator = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
    }),
  );
  moodIndicator.position.set(0, 2.08, 0);
  moodIndicator.visible = false;
  root.add(moodIndicator);

  // Sculpted Arms (Shoulder + Upper Arm + Forearm + Hand)
  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (shoulderHalf + 0.045), 1.33, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), outfitMat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.19, 6, 10), outfitMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.19, 6, 10), skinMat);
    fore.position.y = -0.35;
    fore.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skinMat);
    hand.scale.set(0.85, 1.1, 0.72);
    hand.position.y = -0.5;
    pivot.add(shoulder, upper, fore, hand);
    return pivot;
  };
  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // Sculpted Legs (Thigh + Shin + Boot)
  const buildLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.108, 0.79, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.24, 6, 10), legMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.25, 6, 10), legMat);
    shin.position.y = -0.45;
    shin.castShadow = true;
    const bootUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.14, 10), bootMat);
    bootUpper.position.set(0, -0.64, 0);
    bootUpper.castShadow = true;
    const bootSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.1, 6, 10), bootMat);
    bootSole.rotation.x = Math.PI / 2;
    bootSole.scale.set(1.1, 1, 0.75);
    bootSole.position.set(0, -0.73, 0.035);
    bootSole.castShadow = true;
    pivot.add(thigh, shin, bootUpper, bootSole);
    return pivot;
  };
  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 18),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Rain umbrella prop (shown outdoors when raining)
  const umbrellaGroup = new THREE.Group();
  const umbrellaPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const umbrellaCanopyMat = new THREE.MeshStandardMaterial({
    color: appearance.accentColor,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.15, 8), umbrellaPoleMat);
  shaft.position.set(0.28, 1.48, 0.14);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.24, 8, 1, true), umbrellaCanopyMat);
  canopy.position.set(0.28, 1.98, 0.14);
  canopy.castShadow = true;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.09, 6), umbrellaPoleMat);
  tip.position.set(0.28, 2.12, 0.14);
  umbrellaGroup.add(shaft, canopy, tip);
  umbrellaGroup.visible = false;
  bodyPivot.add(umbrellaGroup);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    moodIndicator,
    eyeL,
    eyeR,
    browL,
    browR,
    mouth,
    umbrellaGroup,
  };
}

export function updateNpcExpression(
  rig: NpcVisualRig,
  mood: NpcMood,
  activity: NpcActivityState,
): void {
  if (activity === 'sleep') {
    rig.eyeL.scale.y = 0.2;
    rig.eyeR.scale.y = 0.2;
    rig.browL.position.y = 0.05;
    rig.browR.position.y = 0.05;
    rig.browL.rotation.z = 0;
    rig.browR.rotation.z = 0;
    rig.mouth.scale.set(0.85, 0.85, 1);
    return;
  }

  if (mood === 'joyful' || activity === 'greet' || activity === 'talk') {
    rig.eyeL.scale.y = 1.05;
    rig.eyeR.scale.y = 1.05;
    rig.browL.position.y = 0.06;
    rig.browR.position.y = 0.06;
    rig.browL.rotation.z = 0.08;
    rig.browR.rotation.z = -0.08;
    rig.mouth.scale.set(1.25, 1.35, 1);
  } else if (mood === 'busy' || activity === 'work') {
    rig.eyeL.scale.y = 0.88;
    rig.eyeR.scale.y = 0.88;
    rig.browL.position.y = 0.05;
    rig.browR.position.y = 0.05;
    rig.browL.rotation.z = -0.14;
    rig.browR.rotation.z = 0.14;
    rig.mouth.scale.set(0.9, 0.9, 1);
  } else if (mood === 'tired') {
    rig.eyeL.scale.y = 0.62;
    rig.eyeR.scale.y = 0.62;
    rig.browL.position.y = 0.048;
    rig.browR.position.y = 0.048;
    rig.browL.rotation.z = 0.14;
    rig.browR.rotation.z = -0.14;
    rig.mouth.scale.set(0.8, 0.8, 1);
  } else {
    rig.eyeL.scale.y = 1;
    rig.eyeR.scale.y = 1;
    rig.browL.position.y = 0.054;
    rig.browR.position.y = 0.054;
    rig.browL.rotation.z = 0;
    rig.browR.rotation.z = 0;
    rig.mouth.scale.set(1, 1, 1);
  }
}

export function animateNpcRig(
  rig: NpcVisualRig,
  activity: NpcActivityState,
  speed: number,
  workStyle: NpcWorkStyle,
  elapsed: number,
  dt: number,
): void {
  // Natural unsynchronized eye blinking when awake
  if (activity !== 'sleep') {
    const blinkCycle = (elapsed + (rig.root.id % 19) * 0.37) % 4.3;
    if (blinkCycle < 0.13) {
      rig.eyeL.scale.y *= 0.15;
      rig.eyeR.scale.y *= 0.15;
    }
  }

  if (activity === 'sleep') {
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -Math.PI * 0.46, 8, dt);
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 8, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.24, 8, dt);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0.06, 8, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, -0.06, 8, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, 0.15, 8, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, 0.15, 8, dt);
    rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0, 8, dt);
    return;
  }

  if (activity === 'sit') {
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.06, 10, dt);
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 10, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, -0.34, 10, dt);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, -1.42, 10, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, -1.42, 10, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, -0.35, 10, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, -0.35, 10, dt);
    rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0, 10, dt);
    rig.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.14;
    return;
  }

  rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0, 10, dt);

  if (activity === 'walk' || activity === 'run' || speed > 0.25) {
    const isRun = activity === 'run' || speed > 3.5;
    const freq = isRun ? 11.2 : 7.4;
    const amp = isRun ? 0.72 : 0.46;
    const phase = elapsed * freq;
    rig.bodyPivot.position.y = Math.abs(Math.cos(phase)) * (isRun ? 0.065 : 0.032);
    rig.bodyPivot.rotation.z = Math.sin(phase) * (isRun ? 0.045 : 0.024);
    rig.leftLegPivot.rotation.x = Math.sin(phase) * amp;
    rig.rightLegPivot.rotation.x = -Math.sin(phase) * amp;
    rig.leftArmPivot.rotation.x = -Math.sin(phase) * amp * 0.75;
    rig.rightArmPivot.rotation.x = Math.sin(phase) * amp * 0.75;
    rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0, 10, dt);
    rig.headGroup.rotation.y = Math.sin(elapsed * 1.3) * 0.08;
    return;
  }

  rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 8, dt);

  // Stationary poses
  rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0, 10, dt);
  rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0, 10, dt);

  if (activity === 'greet') {
    // Friendly raised-hand wave
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.015, 8, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, 0.05, 8, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, -2.15, 10, dt);
    rig.rightArmPivot.rotation.z = -0.35 + Math.sin(elapsed * 9.5) * 0.28;
    rig.headGroup.rotation.y = Math.sin(elapsed * 2.2) * 0.08;
    return;
  }

  rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0, 10, dt);

  if (activity === 'talk') {
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, Math.sin(elapsed * 2.2) * 0.015, 8, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(
      rig.leftArmPivot.rotation.x,
      -0.32 + Math.cos(elapsed * 4.2) * 0.16,
      8,
      dt,
    );
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(
      rig.rightArmPivot.rotation.x,
      -0.78 + Math.sin(elapsed * 5.6) * 0.24,
      8,
      dt,
    );
    rig.headGroup.rotation.y = Math.sin(elapsed * 2.4) * 0.14;
    return;
  }

  if (activity === 'work') {
    const workWave = Math.sin(elapsed * 4.5);
    if (workStyle === 'garden') {
      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.22, 6, dt);
      rig.leftArmPivot.rotation.x = -0.65 + workWave * 0.18;
      rig.rightArmPivot.rotation.x = -0.75 - workWave * 0.22;
    } else if (workStyle === 'craft' || workStyle === 'cook') {
      rig.leftArmPivot.rotation.x = -0.58 + workWave * 0.1;
      rig.rightArmPivot.rotation.x = -0.95 + Math.abs(workWave) * 0.45;
    } else if (workStyle === 'research' || workStyle === 'heal' || workStyle === 'archive') {
      rig.leftArmPivot.rotation.x = -0.52;
      rig.rightArmPivot.rotation.x = -0.62 + Math.sin(elapsed * 3.1) * 0.14;
    } else {
      // fish / scout
      rig.leftArmPivot.rotation.x = -0.22;
      rig.rightArmPivot.rotation.x = -0.45 + Math.sin(elapsed * 2.1) * 0.12;
    }
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0, 8, dt);
    rig.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.18;
    return;
  }

  // Idle breathing
  const breath = Math.sin(elapsed * 2.1) * 0.025;
  rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, breath * 0.5, 8, dt);
  rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, breath, 8, dt);
  rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, -breath, 8, dt);
  rig.headGroup.rotation.y = Math.sin(elapsed * 1.0) * 0.16;
}
