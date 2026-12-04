import * as THREE from 'three';
import { ITEMS } from '../data/items';
import { CharacterProfile, EquipmentState, PlayerPose } from '../types/game';
import { buildHairMesh } from './npcModel';
import { createWeaponModel } from './weaponModels';

export interface PlayerVisualRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  hairAnchor: THREE.Group;
  torsoMesh: THREE.Mesh;
  collarMesh: THREE.Mesh;
  chestArmorMesh: THREE.Mesh;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  headGearMesh: THREE.Group;
  backpackGroup: THREE.Group;
  mainHandSocket: THREE.Group;
  offHandSocket: THREE.Group;
  lanternLight: THREE.PointLight;
  skinMat: THREE.MeshStandardMaterial;
  baseClothMat: THREE.MeshStandardMaterial;
  collarMat: THREE.MeshStandardMaterial;
  legMat: THREE.MeshStandardMaterial;
  bootMat: THREE.MeshStandardMaterial;
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  flameAura: THREE.Group;
  flameLight: THREE.PointLight;
  swingTimer: number;
  equipFlourish: number;
  landSquash: number;
  baseEyeScaleY: number;
}

const SET_COLORS: Record<string, { primary: number; accent: number; metal: number }> = {
  default: { primary: 0x3b4d61, accent: 0x8b5e3c, metal: 0.1 },
  protective: { primary: 0x5c7258, accent: 0x9c7b54, metal: 0.1 },
  explorer: { primary: 0x7c4d2d, accent: 0xd99b43, metal: 0.2 },
  reinforced: { primary: 0x64748b, accent: 0x94a3b8, metal: 0.78 },
  energy: { primary: 0x162938, accent: 0x2dd4bf, metal: 0.65 },
};

const OUTFIT_ACCENTS: Record<CharacterProfile['outfitStyle'], { accent: number; pants: number }> = {
  pioneer: { accent: 0xd99b43, pants: 0x2a3542 },
  meadow: { accent: 0x4ade80, pants: 0x3f4a3c },
  artisan: { accent: 0xf59e0b, pants: 0x3b2f26 },
  nomad: { accent: 0x38bdf8, pants: 0x1e293b },
};

export function createPlayerRig(): PlayerVisualRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b998, roughness: 0.68, metalness: 0.02 });
  const baseClothMat = new THREE.MeshStandardMaterial({ color: 0x3b4d61, roughness: 0.78, metalness: 0.06 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.58, metalness: 0.14 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x5c7258, roughness: 0.55, metalness: 0.25 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2a3542, roughness: 0.85, metalness: 0.05 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x452d1a, roughness: 0.78, metalness: 0.1 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.72 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.32, metalness: 0.78 });

  // Pelvis & Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.185, 0.16, 14), legMat);
  pelvis.scale.set(1.12, 1, 0.74);
  pelvis.position.y = 0.82;
  pelvis.castShadow = true;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.05, 14), beltMat);
  belt.scale.set(1.12, 1, 0.74);
  belt.position.y = 0.88;

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.048, 0.03), buckleMat);
  buckle.position.set(0, 0.88, 0.135);
  bodyPivot.add(pelvis, belt, buckle);

  // Sculpted Torso
  const torsoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.165, 0.48, 14),
    baseClothMat,
  );
  torsoMesh.scale.set(1.04, 1, 0.65);
  torsoMesh.position.y = 1.125;
  torsoMesh.castShadow = true;
  bodyPivot.add(torsoMesh);

  // Casual outfit scarf/collar trim
  const collarMesh = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.032, 8, 16), collarMat);
  collarMesh.rotation.x = Math.PI * 0.48;
  collarMesh.position.y = 1.36;
  collarMesh.castShadow = true;
  bodyPivot.add(collarMesh);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.12, 10), skinMat);
  neck.position.y = 1.42;
  bodyPivot.add(neck);

  // Outer armor vest overlay (toggled/styled by armor set)
  const chestArmorMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.19, 0.46, 14),
    armorMat,
  );
  chestArmorMesh.scale.set(1.06, 1, 0.72);
  chestArmorMesh.position.y = 1.13;
  chestArmorMesh.visible = false;
  chestArmorMesh.castShadow = true;
  bodyPivot.add(chestArmorMesh);

  // Head + Expressive Face + Hair Anchor
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), skinMat);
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
  earL.position.set(-0.135, 0, -0.008);
  const earR = earL.clone();
  earR.position.x = 0.135;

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

  const browMat = new THREE.MeshStandardMaterial({ color: 0x281e18, roughness: 0.8 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.02), browMat);
  browL.position.set(-0.052, 0.054, 0.132);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.02), browMat);
  browR.position.set(0.052, 0.054, 0.132);

  const mouthMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.011, 0.036, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x9f5f52, roughness: 0.52 }),
  );
  mouthMesh.rotation.z = Math.PI / 2;
  mouthMesh.position.set(0, -0.062, 0.132);

  const hairAnchor = new THREE.Group();
  hairAnchor.add(buildHairMesh('ponytail', '#3A261B'));

  headGroup.add(
    cranium,
    jaw,
    nose,
    earL,
    earR,
    eyeL,
    eyeR,
    browL,
    browR,
    mouthMesh,
    hairAnchor,
  );
  bodyPivot.add(headGroup);

  const headGearMesh = new THREE.Group();
  headGroup.add(headGearMesh);

  // Backpack anchor
  const backpackGroup = new THREE.Group();
  backpackGroup.position.set(0, 1.14, -0.17);
  bodyPivot.add(backpackGroup);

  // Sculpted Arms
  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.275, 1.33, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), baseClothMat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.19, 6, 10), baseClothMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.19, 6, 10), skinMat);
    fore.position.y = -0.35;
    fore.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
    hand.scale.set(0.85, 1.1, 0.72);
    hand.position.y = -0.5;
    pivot.add(shoulder, upper, fore, hand);
    return pivot;
  };
  const leftArmPivot = buildArm(-1);
  bodyPivot.add(leftArmPivot);

  const offHandSocket = new THREE.Group();
  offHandSocket.position.set(0, -0.52, 0.08);
  leftArmPivot.add(offHandSocket);

  const lanternLight = new THREE.PointLight(0xffb347, 0, 14, 1.8);
  lanternLight.position.set(0, -0.5, 0.25);
  leftArmPivot.add(lanternLight);

  const rightArmPivot = buildArm(1);
  bodyPivot.add(rightArmPivot);

  const mainHandSocket = new THREE.Group();
  mainHandSocket.position.set(0, -0.53, 0.11);
  mainHandSocket.rotation.x = Math.PI * 0.42;
  rightArmPivot.add(mainHandSocket);

  // Sculpted Legs
  const buildLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.11, 0.79, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.24, 6, 10), legMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.25, 6, 10), legMat);
    shin.position.y = -0.45;
    shin.castShadow = true;
    const bootUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.08, 0.14, 10), bootMat);
    bootUpper.position.set(0, -0.64, 0);
    bootUpper.castShadow = true;
    const bootSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.1, 6, 10), bootMat);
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

  // Soft contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 20),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // 3D Fire Hazard Flame Aura (hidden unless player catches fire)
  const flameAura = new THREE.Group();
  flameAura.position.y = 0.92;
  const flameMatOuter = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const flameMatInner = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 6), i % 2 === 0 ? flameMatOuter : flameMatInner);
    tongue.position.set(Math.cos(a) * 0.18, 0.05 + (i % 2) * 0.14, Math.sin(a) * 0.18);
    tongue.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.16;
    flameAura.add(tongue);
  }
  const flameLight = new THREE.PointLight(0xff7a1a, 0, 10, 1.8);
  flameLight.position.y = 0.45;
  flameAura.add(flameLight);
  flameAura.visible = false;
  bodyPivot.add(flameAura);

  return {
    root,
    bodyPivot,
    headGroup,
    hairAnchor,
    torsoMesh,
    collarMesh,
    chestArmorMesh,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    headGearMesh,
    backpackGroup,
    mainHandSocket,
    offHandSocket,
    lanternLight,
    skinMat,
    baseClothMat,
    collarMat,
    legMat,
    bootMat,
    eyeL,
    eyeR,
    browL,
    browR,
    mouthMesh,
    flameAura,
    flameLight,
    swingTimer: 0,
    equipFlourish: 0,
    landSquash: 0,
    baseEyeScaleY: 1,
  };
}

export function applyCharacterCustomization(
  rig: PlayerVisualRig,
  profile: CharacterProfile,
): void {
  rig.skinMat.color.set(profile.skinTone);
  rig.baseClothMat.color.set(profile.outfitColor);
  const stylePal = OUTFIT_ACCENTS[profile.outfitStyle] ?? OUTFIT_ACCENTS.pioneer;
  rig.collarMat.color.setHex(stylePal.accent);

  // Silhouette differences between male/female builds
  const widthScale = profile.gender === 'male' ? 1.12 : 0.94;
  rig.torsoMesh.scale.set(widthScale, 1, 0.65);
  rig.collarMesh.scale.set(widthScale, widthScale, 1);
  const armX = profile.gender === 'male' ? 0.295 : 0.255;
  rig.leftArmPivot.position.x = -armX;
  rig.rightArmPivot.position.x = armX;

  // Rebuild hairstyle mesh cleanly
  rig.hairAnchor.clear();
  rig.hairAnchor.add(buildHairMesh(profile.hairStyle, profile.hairColor));
  (rig.browL.material as THREE.MeshStandardMaterial).color.set(profile.hairColor);

  // Face style proportions
  const eyeScaleY =
    profile.faceStyle === 'bright' ? 1.22 : profile.faceStyle === 'keen' ? 0.78 : 1.0;
  rig.baseEyeScaleY = profile.expression === 'tired' ? 0.55 : eyeScaleY;
  rig.eyeL.scale.set(1, rig.baseEyeScaleY, 1);
  rig.eyeR.scale.set(1, rig.baseEyeScaleY, 1);

  // Expression tuning (eyebrows + mouth)
  if (profile.expression === 'happy') {
    rig.browL.position.y = 0.064;
    rig.browR.position.y = 0.064;
    rig.browL.rotation.z = 0.08;
    rig.browR.rotation.z = -0.08;
    rig.mouthMesh.scale.set(1.28, 1.35, 1);
  } else if (profile.expression === 'focused') {
    rig.browL.position.y = 0.048;
    rig.browR.position.y = 0.048;
    rig.browL.rotation.z = -0.22;
    rig.browR.rotation.z = 0.22;
    rig.mouthMesh.scale.set(0.85, 0.85, 1);
  } else if (profile.expression === 'tired') {
    rig.browL.position.y = 0.046;
    rig.browR.position.y = 0.046;
    rig.browL.rotation.z = 0.2;
    rig.browR.rotation.z = -0.2;
    rig.mouthMesh.scale.set(0.75, 0.8, 1);
  } else {
    rig.browL.position.y = 0.054;
    rig.browR.position.y = 0.054;
    rig.browL.rotation.z = 0;
    rig.browR.rotation.z = 0;
    rig.mouthMesh.scale.set(1, 1, 1);
  }
}

export function syncPlayerVisualEquipment(
  rig: PlayerVisualRig,
  equipment: EquipmentState,
): void {
  // Body Armor visual
  const bodyDef = equipment.body ? ITEMS[equipment.body.itemId] : null;
  const setKey = bodyDef?.armorSet ?? 'default';
  const palette = SET_COLORS[setKey] ?? SET_COLORS.default;
  const chestMat = rig.chestArmorMesh.material as THREE.MeshStandardMaterial;
  chestMat.color.setHex(palette.primary);
  chestMat.metalness = palette.metal;
  chestMat.emissive.setHex(setKey === 'energy' ? 0x0d9488 : 0x000000);
  chestMat.emissiveIntensity = setKey === 'energy' ? 0.55 : 0;
  rig.chestArmorMesh.visible = Boolean(bodyDef);

  // Legs & Boots visual tint
  const legDef = equipment.legs ? ITEMS[equipment.legs.itemId] : null;
  const legPalette = SET_COLORS[legDef?.armorSet ?? 'default'];
  rig.legMat.color.setHex(legDef ? legPalette.primary : 0x2a3542);
  rig.legMat.metalness = legDef ? legPalette.metal * 0.8 : 0.05;

  const bootDef = equipment.feet ? ITEMS[equipment.feet.itemId] : null;
  const bootPalette = SET_COLORS[bootDef?.armorSet ?? 'default'];
  rig.bootMat.color.setHex(bootDef ? bootPalette.accent : 0x452d1a);

  // Headgear
  rig.headGearMesh.clear();
  if (equipment.head) {
    const hDef = ITEMS[equipment.head.itemId];
    const hPal = SET_COLORS[hDef?.armorSet ?? 'protective'];
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({
        color: hPal.primary,
        roughness: 0.42,
        metalness: hPal.metal,
      }),
    );
    helm.position.y = 0.03;
    rig.headGearMesh.add(helm);
    if (hDef?.armorSet === 'energy') {
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14, 1, false, -0.75, 1.5),
        new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          emissive: 0x14b8a6,
          emissiveIntensity: 1.1,
        }),
      );
      visor.position.set(0, 0.025, 0.01);
      rig.headGearMesh.add(visor);
    } else if (hDef?.armorSet === 'explorer') {
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.25, 0.025, 16),
        new THREE.MeshStandardMaterial({ color: hPal.accent, roughness: 0.7 }),
      );
      brim.position.set(0, 0.08, 0.02);
      rig.headGearMesh.add(brim);
    }
  }

  // Backpack
  rig.backpackGroup.clear();
  if (equipment.backpack) {
    const isExp = equipment.backpack.itemId === 'expedition_pack';
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.44, 0.2),
      new THREE.MeshStandardMaterial({
        color: isExp ? 0x334155 : 0x7c5a3b,
        roughness: 0.75,
        metalness: isExp ? 0.45 : 0.05,
      }),
    );
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.13, 0.22),
      new THREE.MeshStandardMaterial({
        color: isExp ? 0xd99b43 : 0x5c4128,
        roughness: 0.65,
      }),
    );
    flap.position.y = 0.18;
    rig.backpackGroup.add(pack, flap);
  }

  // Main hand weapon
  rig.mainHandSocket.clear();
  if (equipment.mainHand) {
    const model = createWeaponModel(equipment.mainHand.itemId);
    rig.mainHandSocket.add(model);
    rig.equipFlourish = 1;
  }

  // Secondary hand item
  rig.offHandSocket.clear();
  if (equipment.secondaryHand) {
    const model = createWeaponModel(equipment.secondaryHand.itemId);
    rig.offHandSocket.add(model);
    rig.lanternLight.intensity = equipment.secondaryHand.itemId === 'field_lantern' ? 2.2 : 0;
  } else {
    rig.lanternLight.intensity = 0;
  }
}

export function animatePlayerRig(
  rig: PlayerVisualRig,
  dt: number,
  speed: number,
  isGrounded: boolean,
  elapsed: number,
  pose: PlayerPose = 'standing',
  turnLean = 0,
  onFire = false,
  isSwimming = false,
): void {
  if (rig.swingTimer > 0) rig.swingTimer = Math.max(0, rig.swingTimer - dt * 4.5);
  if (rig.equipFlourish > 0) rig.equipFlourish = Math.max(0, rig.equipFlourish - dt * 3.0);
  if (rig.landSquash > 0) rig.landSquash = Math.max(0, rig.landSquash - dt * 5.2);

  // Flame aura animation
  rig.flameAura.visible = onFire;
  if (onFire) {
    rig.flameAura.rotation.y = elapsed * 5.2;
    const flick = 1 + Math.sin(elapsed * 24) * 0.16;
    rig.flameAura.scale.set(flick, 0.9 + Math.cos(elapsed * 20) * 0.24, flick);
    rig.flameLight.intensity = 2.8 + Math.sin(elapsed * 26) * 0.9;
  } else {
    rig.flameLight.intensity = 0;
  }

  // Natural blinking (closed when sleeping)
  if (pose === 'sleeping') {
    rig.eyeL.scale.y = 0.2;
    rig.eyeR.scale.y = 0.2;
  } else {
    const blinkWin = elapsed % 4.5 < 0.12;
    const targetEye = blinkWin ? rig.baseEyeScaleY * 0.12 : rig.baseEyeScaleY;
    rig.eyeL.scale.y = targetEye;
    rig.eyeR.scale.y = targetEye;
  }

  if (pose === 'sitting') {
    rig.bodyPivot.scale.set(1, 1, 1);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, 0, 10, dt);
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.06, 10, dt);
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 10, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, -0.34, 10, dt);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, -1.45, 10, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, -1.45, 10, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, -0.4, 10, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, -0.4, 10, dt);
    return;
  }

  if (pose === 'sleeping') {
    rig.bodyPivot.scale.set(1, 1, 1);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, 0, 10, dt);
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -Math.PI * 0.48, 8, dt);
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 8, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.22, 8, dt);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0.05, 8, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, -0.05, 8, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, 0.15, 8, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, 0.15, 8, dt);
    return;
  }

  if (isSwimming) {
    rig.bodyPivot.scale.set(1, 1, 1);
    const swimFwd = speed > 0.35 ? 0.62 : 0.14;
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, swimFwd, 8, dt);
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, Math.sin(elapsed * 5) * 0.08, 8, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, -0.18 + Math.sin(elapsed * 3.5) * 0.05, 8, dt);
    const stroke = elapsed * (speed > 0.35 ? 6.5 : 3.2);
    rig.leftArmPivot.rotation.x = -0.95 + Math.sin(stroke) * 0.85;
    if (rig.swingTimer <= 0) {
      rig.rightArmPivot.rotation.x = -0.95 - Math.sin(stroke) * 0.85;
    }
    rig.leftLegPivot.rotation.x = Math.sin(stroke * 1.4) * 0.45;
    rig.rightLegPivot.rotation.x = -Math.sin(stroke * 1.4) * 0.45;
    return;
  }

  const fwdLean = isGrounded ? (speed > 6.5 ? 0.1 : speed > 0.4 ? 0.04 : 0) : -0.04;
  rig.bodyPivot.rotation.x = THREE.MathUtils.damp(
    rig.bodyPivot.rotation.x,
    fwdLean + rig.landSquash * 0.18,
    12,
    dt,
  );
  rig.bodyPivot.rotation.z = THREE.MathUtils.damp(
    rig.bodyPivot.rotation.z,
    THREE.MathUtils.clamp(turnLean, -0.14, 0.14),
    10,
    dt,
  );
  rig.headGroup.rotation.z = THREE.MathUtils.damp(
    rig.headGroup.rotation.z,
    THREE.MathUtils.clamp(-turnLean * 0.42, -0.08, 0.08),
    10,
    dt,
  );

  const sq = rig.landSquash * 0.12;
  const airStretch = !isGrounded ? 0.035 : 0;
  rig.bodyPivot.scale.set(
    1 + sq * 0.45 - airStretch * 0.4,
    1 - sq + airStretch,
    1 + sq * 0.45 - airStretch * 0.4,
  );

  if (!isGrounded) {
    // Jump pose
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0.45, 10, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, -0.35, 10, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, -0.6, 10, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, -0.5, 10, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0.02, 10, dt);
  } else if (speed > 0.4) {
    const freq = speed > 6.5 ? 12.5 : 8.5;
    const amp = speed > 6.5 ? 0.78 : 0.48;
    const phase = elapsed * freq;
    rig.leftLegPivot.rotation.x = Math.sin(phase) * amp;
    rig.rightLegPivot.rotation.x = -Math.sin(phase) * amp;
    rig.leftArmPivot.rotation.x = -Math.sin(phase) * amp * 0.75;
    rig.bodyPivot.position.y =
      Math.abs(Math.cos(phase)) * (speed > 6.5 ? 0.08 : 0.04) - rig.landSquash * 0.14;
    if (rig.swingTimer <= 0) {
      rig.rightArmPivot.rotation.x = Math.sin(phase) * amp * 0.65;
    }
  } else {
    // Idle breathing
    const breath = Math.sin(elapsed * 2.2) * 0.03;
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0, 10, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0, 10, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, breath, 10, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(
      rig.bodyPivot.position.y,
      breath * 0.5 - rig.landSquash * 0.14,
      8,
      dt,
    );
    if (rig.swingTimer <= 0) {
      rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(
        rig.rightArmPivot.rotation.x,
        -0.12 - breath - rig.equipFlourish * 0.7,
        10,
        dt,
      );
    }
  }

  if (rig.swingTimer > 0) {
    const arc = Math.sin(rig.swingTimer * Math.PI);
    rig.rightArmPivot.rotation.x = -1.35 * arc + 0.35;
    rig.rightArmPivot.rotation.z = -0.35 * arc;
  } else {
    rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0, 12, dt);
  }
}
