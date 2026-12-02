import * as THREE from 'three';
import { CreatureSpeciesId } from '../types/game';

export interface CreatureVisualRig {
  root: THREE.Group;
  body: THREE.Group;
  limbs: THREE.Object3D[];
  wings?: THREE.Object3D[];
  glowMaterial?: THREE.MeshStandardMaterial;
}

export function createCreatureModel(species: CreatureSpeciesId): CreatureVisualRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const limbs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let glowMaterial: THREE.MeshStandardMaterial | undefined;

  switch (species) {
    case 'moss_pika': {
      const furMat = new THREE.MeshStandardMaterial({ color: 0x5c7f4d, roughness: 0.9 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xc2b99b, roughness: 0.85 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), furMat);
      torso.scale.set(1, 0.85, 1.35);
      torso.position.y = 0.24;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bellyMat);
      belly.position.set(0, 0.2, 0.04);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), furMat);
      head.position.set(0, 0.34, 0.28);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), furMat);
      earL.position.set(-0.1, 0.5, 0.25);
      earL.rotation.z = 0.25;
      const earR = earL.clone();
      earR.position.x = 0.1;
      earR.rotation.z = -0.25;
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), bellyMat);
      tail.position.set(0, 0.26, -0.35);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
      eyeL.position.set(-0.09, 0.37, 0.42);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.09;
      body.add(torso, belly, head, earL, earR, tail, eyeL, eyeR);
      break;
    }

    case 'skyfin_finch': {
      const featherMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.5, metalness: 0.15 });
      const chestMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
      const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });

      const torso = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), featherMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 0.2;
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), chestMat);
      chest.position.set(0, 0.18, 0.12);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.21, 0.27);

      const wingL = new THREE.Group();
      wingL.position.set(-0.11, 0.22, 0.02);
      const wingLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.18), featherMat);
      wingLMesh.position.x = -0.18;
      wingL.add(wingLMesh);

      const wingR = new THREE.Group();
      wingR.position.set(0.11, 0.22, 0.02);
      const wingRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.18), featherMat);
      wingRMesh.position.x = 0.18;
      wingR.add(wingRMesh);

      wings.push(wingL, wingR);
      body.add(torso, chest, beak, wingL, wingR);
      break;
    }

    case 'sylvan_stag': {
      const coatMat = new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.75 });
      const paleMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.8 });
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 1.18), coatMat);
      torso.position.y = 0.96;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.58, 8), coatMat);
      neck.position.set(0, 1.32, 0.48);
      neck.rotation.x = 0.32;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.38), coatMat);
      head.position.set(0, 1.58, 0.68);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), paleMat);
      tail.position.set(0, 1.05, -0.62);
      tail.rotation.x = -0.6;

      // Antlers
      const antlerL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.52, 6), hornMat);
      antlerL.position.set(-0.14, 1.88, 0.62);
      antlerL.rotation.z = 0.35;
      const antlerR = antlerL.clone();
      antlerR.position.x = 0.14;
      antlerR.rotation.z = -0.35;
      body.add(torso, neck, head, tail, antlerL, antlerR);

      const legOffsets: [number, number][] = [
        [-0.18, 0.38],
        [0.18, 0.38],
        [-0.18, -0.38],
        [0.18, -0.38],
      ];
      for (const [lx, lz] of legOffsets) {
        const pivot = new THREE.Group();
        pivot.position.set(lx, 0.72, lz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.72, 7), coatMat);
        leg.position.y = -0.36;
        pivot.add(leg);
        body.add(pivot);
        limbs.push(pivot);
      }
      break;
    }

    case 'terradon_crusher': {
      const hideMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.15 });
      const plateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
      const hornMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 2.0), hideMat);
      torso.position.y = 1.15;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 1.6), plateMat);
      ridge.position.set(0, 1.72, 0.05);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.74, 0.85), plateMat);
      head.position.set(0, 1.25, 1.25);
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 7), hornMat);
      hornL.rotation.x = Math.PI / 2 - 0.3;
      hornL.position.set(-0.28, 1.4, 1.72);
      const hornR = hornL.clone();
      hornR.position.x = 0.28;
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 7), hideMat);
      tail.rotation.x = -Math.PI / 2 - 0.2;
      tail.position.set(0, 1.05, -1.35);
      body.add(torso, ridge, head, hornL, hornR, tail);

      const legPos: [number, number][] = [
        [-0.48, 0.68],
        [0.48, 0.68],
        [-0.48, -0.68],
        [0.48, -0.68],
      ];
      for (const [lx, lz] of legPos) {
        const pivot = new THREE.Group();
        pivot.position.set(lx, 0.72, lz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.74, 8), hideMat);
        leg.position.y = -0.36;
        pivot.add(leg);
        body.add(pivot);
        limbs.push(pivot);
      }
      break;
    }

    case 'astral_lumina': {
      const shellMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.25, metalness: 0.65 });
      glowMaterial = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.3,
        roughness: 0.15,
        metalness: 0.3,
      });

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 1), glowMaterial);
      core.position.y = 1.15;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.04, 8, 24), shellMat);
      halo.rotation.x = Math.PI / 2.4;
      halo.position.y = 1.15;
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 6), glowMaterial);
      crest.position.set(0, 1.75, 0.1);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.22), glowMaterial);
      wingL.position.set(-0.65, 1.25, -0.1);
      wingL.rotation.z = 0.25;
      const wingR = wingL.clone();
      wingR.position.x = 0.65;
      wingR.rotation.z = -0.25;
      wings.push(wingL, wingR);
      body.add(core, halo, crest, wingL, wingR);
      break;
    }
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
    }
  });

  // Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(species === 'terradon_crusher' ? 1.1 : 0.45, 16),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  return { root, body, limbs, wings, glowMaterial };
}

export function animateCreatureRig(
  rig: CreatureVisualRig,
  species: CreatureSpeciesId,
  speed: number,
  elapsed: number,
): void {
  if (species === 'astral_lumina') {
    rig.body.position.y = Math.sin(elapsed * 2.6) * 0.2;
    rig.body.rotation.y = Math.sin(elapsed * 0.9) * 0.15;
    if (rig.wings && rig.wings.length >= 2) {
      rig.wings[0].rotation.z = 0.25 + Math.sin(elapsed * 4) * 0.25;
      rig.wings[1].rotation.z = -0.25 - Math.sin(elapsed * 4) * 0.25;
    }
    return;
  }

  if (species === 'skyfin_finch') {
    rig.body.position.y = 1.8 + Math.sin(elapsed * 3.4) * 0.35;
    if (rig.wings && rig.wings.length >= 2) {
      const flap = Math.sin(elapsed * 14) * 0.65;
      rig.wings[0].rotation.z = flap;
      rig.wings[1].rotation.z = -flap;
    }
    return;
  }

  if (species === 'moss_pika') {
    if (speed > 0.2) {
      rig.body.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.18;
    } else {
      rig.body.position.y = Math.sin(elapsed * 3) * 0.02;
    }
    return;
  }

  // Quadruped walking (Sylvan Stag / Terradon Crusher)
  if (speed > 0.2 && rig.limbs.length === 4) {
    const freq = species === 'terradon_crusher' ? 6 : 9;
    const amp = 0.5;
    const p = elapsed * freq;
    rig.limbs[0].rotation.x = Math.sin(p) * amp;
    rig.limbs[3].rotation.x = Math.sin(p) * amp;
    rig.limbs[1].rotation.x = -Math.sin(p) * amp;
    rig.limbs[2].rotation.x = -Math.sin(p) * amp;
    rig.body.position.y = Math.abs(Math.cos(p)) * 0.05;
  } else {
    rig.limbs.forEach((l) => {
      l.rotation.x *= 0.85;
    });
    rig.body.position.y = Math.sin(elapsed * 2) * 0.02;
  }
}
