import * as THREE from 'three';

function enableShadow(group: THREE.Group): THREE.Group {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
    }
  });
  return group;
}

export function createWeaponModel(itemId: string): THREE.Group {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.85, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b311d, roughness: 0.9, metalness: 0.05 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7b8694, roughness: 0.88, metalness: 0.1 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 0.35, metalness: 0.85 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc59348, roughness: 0.3, metalness: 0.85 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    roughness: 0.15,
    metalness: 0.25,
  });
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.25,
    roughness: 0.1,
    metalness: 0.3,
  });
  const fiberMat = new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.9, metalness: 0 });

  switch (itemId) {
    case 'stone_sword': {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.24, 8), darkWoodMat);
      grip.position.y = 0.08;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.06), woodMat);
      guard.position.y = 0.21;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.025), stoneMat);
      blade.position.y = 0.5;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), stoneMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 0.84;
      g.add(grip, guard, blade, tip);
      break;
    }

    case 'ancient_blade': {
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), bronzeMat);
      pommel.position.y = -0.02;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 8), darkWoodMat);
      grip.position.y = 0.1;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.065), bronzeMat);
      guard.position.y = 0.22;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.66, 0.02), ironMat);
      blade.position.y = 0.57;
      const runeCore = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.45, 0.028), crystalMat);
      runeCore.position.y = 0.54;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 4), ironMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 0.96;
      g.add(pommel, grip, guard, blade, runeCore, tip);
      break;
    }

    case 'energy_sword': {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.26, 10), ironMat);
      hilt.position.y = 0.11;
      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.07, 10), bronzeMat);
      emitter.position.y = 0.25;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.72, 0.018), plasmaMat);
      core.position.y = 0.64;
      const aura = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.75, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.35 }),
      );
      aura.position.y = 0.65;
      g.add(hilt, emitter, core, aura);
      break;
    }

    case 'wooden_bow':
    case 'crystal_bow': {
      const isCrystal = itemId === 'crystal_bow';
      const limbMat = isCrystal ? crystalMat : woodMat;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.52, -0.14),
        new THREE.Vector3(0, -0.22, 0.08),
        new THREE.Vector3(0, 0, 0.12),
        new THREE.Vector3(0, 0.22, 0.08),
        new THREE.Vector3(0, 0.52, -0.14),
      ]);
      const stave = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.026, 8, false), limbMat);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 8), darkWoodMat);
      grip.position.set(0, 0, 0.11);
      const strGeo = new THREE.CylinderGeometry(0.005, 0.005, 1.04, 5);
      const str = new THREE.Mesh(strGeo, isCrystal ? plasmaMat : fiberMat);
      str.position.set(0, 0, -0.14);
      g.add(stave, grip, str);
      if (isCrystal) {
        const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), plasmaMat);
        crest.position.set(0, 0.53, -0.14);
        const crest2 = crest.clone();
        crest2.position.y = -0.53;
        g.add(crest, crest2);
      }
      g.rotation.x = Math.PI * 0.05;
      break;
    }

    case 'energy_blaster': {
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.17, 0.08), darkWoodMat);
      grip.position.set(0, 0.05, -0.03);
      grip.rotation.x = -0.25;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.42), ironMat);
      body.position.set(0, 0.16, 0.12);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.34), bronzeMat);
      rail.position.set(0, 0.24, 0.14);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), plasmaMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.17, 0.22);
      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.08, 10), ironMat);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(0, 0.16, 0.36);
      g.add(grip, body, rail, core, muzzle);
      break;
    }

    case 'mining_tool': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.72, 8), woodMat);
      shaft.position.y = 0.32;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), ironMat);
      collar.position.y = 0.64;
      const leftPick = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 6), ironMat);
      leftPick.rotation.z = Math.PI / 2 + 0.2;
      leftPick.position.set(-0.15, 0.62, 0);
      const rightPick = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 6), ironMat);
      rightPick.rotation.z = -Math.PI / 2 - 0.2;
      rightPick.position.set(0.15, 0.62, 0);
      g.add(shaft, collar, leftPick, rightPick);
      break;
    }

    case 'woodcutting_axe': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.68, 8), woodMat);
      shaft.position.y = 0.3;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.055), ironMat);
      head.position.set(0.05, 0.58, 0);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.025), stoneMat);
      edge.position.set(0.14, 0.58, 0);
      g.add(shaft, head, edge);
      break;
    }

    case 'repair_tool': {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.5, 8), darkWoodMat);
      handle.position.y = 0.22;
      const mallet = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 10), bronzeMat);
      mallet.rotation.z = Math.PI / 2;
      mallet.position.y = 0.48;
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.16), ironMat);
      clamp.position.y = 0.48;
      g.add(handle, mallet, clamp);
      break;
    }

    case 'field_lantern': {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 8), ironMat);
      cap.position.y = 0.16;
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.4,
          roughness: 0.2,
        }),
      );
      glass.position.y = 0.04;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 8), ironMat);
      base.position.y = -0.06;
      g.add(cap, glass, base);
      break;
    }

    case 'crystal_buckler': {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14), ironMat);
      rim.rotation.x = Math.PI / 2;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 8), crystalMat);
      plate.rotation.x = Math.PI / 2;
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), bronzeMat);
      boss.position.z = 0.03;
      g.add(rim, plate, boss);
      break;
    }

    default: {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), woodMat);
      box.position.y = 0.2;
      g.add(box);
    }
  }

  return enableShadow(g);
}
