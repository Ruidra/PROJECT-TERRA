import * as THREE from 'three';
import { CreatureSpeciesId } from '../types/game';

export interface CreatureVisualRig {
  root: THREE.Group;
  body: THREE.Group;
  head?: THREE.Object3D;
  tail?: THREE.Object3D;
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
  let head: THREE.Object3D | undefined;
  let tail: THREE.Object3D | undefined;
  let glowMaterial: THREE.MeshStandardMaterial | undefined;
  const isAquatic = species === 'river_trout' || species === 'crystal_shark';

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
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.34, 0.28);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), furMat);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), furMat);
      earL.position.set(-0.1, 0.16, -0.03);
      earL.rotation.z = 0.25;
      const earR = earL.clone();
      earR.position.x = 0.1;
      earR.rotation.z = -0.25;
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
      eyeL.position.set(-0.09, 0.03, 0.14);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.09;
      headGroup.add(skull, earL, earR, eyeL, eyeR);
      head = headGroup;

      const tailMesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), bellyMat);
      tailMesh.position.set(0, 0.26, -0.35);
      tail = tailMesh;
      body.add(torso, belly, headGroup, tailMesh);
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
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.18, 0.52);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.58, 8), coatMat);
      neck.position.set(0, 0.14, -0.04);
      neck.rotation.x = 0.32;
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.38), coatMat);
      skull.position.set(0, 0.4, 0.16);
      const antlerL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.52, 6), hornMat);
      antlerL.position.set(-0.14, 0.7, 0.1);
      antlerL.rotation.z = 0.35;
      const antlerR = antlerL.clone();
      antlerR.position.x = 0.14;
      antlerR.rotation.z = -0.35;
      headGroup.add(neck, skull, antlerL, antlerR);
      head = headGroup;

      const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), paleMat);
      tailMesh.position.set(0, 1.05, -0.62);
      tailMesh.rotation.x = -0.6;
      tail = tailMesh;
      body.add(torso, headGroup, tailMesh);

      for (const [lx, lz] of [
        [-0.18, 0.38],
        [0.18, 0.38],
        [-0.18, -0.38],
        [0.18, -0.38],
      ]) {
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
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.25, 1.05);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.74, 0.85), plateMat);
      skull.position.z = 0.2;
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 7), hornMat);
      hornL.rotation.x = Math.PI / 2 - 0.3;
      hornL.position.set(-0.28, 0.15, 0.67);
      const hornR = hornL.clone();
      hornR.position.x = 0.28;
      headGroup.add(skull, hornL, hornR);
      head = headGroup;

      const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 7), hideMat);
      tailMesh.rotation.x = -Math.PI / 2 - 0.2;
      tailMesh.position.set(0, 1.05, -1.35);
      tail = tailMesh;
      body.add(torso, ridge, headGroup, tailMesh);

      for (const [lx, lz] of [
        [-0.48, 0.68],
        [0.48, 0.68],
        [-0.48, -0.68],
        [0.48, -0.68],
      ]) {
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

    case 'meadow_fox': {
      const coatMat = new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.78 });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.74), coatMat);
      torso.position.y = 0.42;
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), creamMat);
      chest.position.set(0, 0.4, 0.3);
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.58, 0.42);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.26), coatMat);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), coatMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.02, 0.2);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), darkMat);
      nose.position.set(0, -0.01, 0.31);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), darkMat);
      earL.position.set(-0.08, 0.16, -0.02);
      const earR = earL.clone();
      earR.position.x = 0.08;
      headGroup.add(skull, snout, nose, earL, earR);
      head = headGroup;

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.44, -0.36);
      const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 7), coatMat);
      tailMain.rotation.x = -Math.PI / 2 + 0.25;
      tailMain.position.set(0, 0.06, -0.22);
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 7), creamMat);
      tailTip.position.set(0, 0.1, -0.44);
      tailPivot.add(tailMain, tailTip);
      tail = tailPivot;
      body.add(torso, chest, headGroup, tailPivot);

      for (const [lx, lz] of [
        [-0.1, 0.26],
        [0.1, 0.26],
        [-0.1, -0.26],
        [0.1, -0.26],
      ]) {
        const piv = new THREE.Group();
        piv.position.set(lx, 0.28, lz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.28, 6), darkMat);
        leg.position.y = -0.14;
        piv.add(leg);
        body.add(piv);
        limbs.push(piv);
      }
      break;
    }

    case 'wild_boar': {
      const bristleMat = new THREE.MeshStandardMaterial({ color: 0x4b3629, roughness: 0.92 });
      const maneMat = new THREE.MeshStandardMaterial({ color: 0x2a1d17, roughness: 0.95 });
      const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), bristleMat);
      torso.scale.set(0.95, 0.9, 1.38);
      torso.position.y = 0.56;
      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.95), maneMat);
      dorsal.position.set(0, 0.94, 0.05);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.56, 0.62);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.44), bristleMat);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 8), maneMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.26);
      const tuskL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 6), tuskMat);
      tuskL.position.set(-0.13, -0.04, 0.28);
      tuskL.rotation.x = 0.55;
      tuskL.rotation.z = 0.3;
      const tuskR = tuskL.clone();
      tuskR.position.x = 0.13;
      tuskR.rotation.z = -0.3;
      headGroup.add(skull, snout, tuskL, tuskR);
      head = headGroup;

      body.add(torso, dorsal, headGroup);
      for (const [lx, lz] of [
        [-0.2, 0.34],
        [0.2, 0.34],
        [-0.2, -0.34],
        [0.2, -0.34],
      ]) {
        const piv = new THREE.Group();
        piv.position.set(lx, 0.3, lz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.3, 6), maneMat);
        leg.position.y = -0.15;
        piv.add(leg);
        body.add(piv);
        limbs.push(piv);
      }
      break;
    }

    case 'timber_wolf': {
      const coatMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });
      const ruffMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.45,
      });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 1.06), coatMat);
      torso.position.y = 0.68;
      const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), ruffMat);
      ruff.position.set(0, 0.72, 0.42);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.86, 0.58);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.34), coatMat);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.26), ruffMat);
      snout.position.set(0, -0.05, 0.24);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 4), coatMat);
      earL.position.set(-0.1, 0.2, -0.02);
      const earR = earL.clone();
      earR.position.x = 0.1;
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
      eyeL.position.set(-0.1, 0.04, 0.16);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.1;
      headGroup.add(skull, snout, earL, earR, eyeL, eyeR);
      head = headGroup;

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.72, -0.52);
      const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 7), coatMat);
      tailMesh.rotation.x = -Math.PI / 2 - 0.35;
      tailMesh.position.set(0, -0.08, -0.22);
      tailPivot.add(tailMesh);
      tail = tailPivot;

      body.add(torso, ruff, headGroup, tailPivot);
      for (const [lx, lz] of [
        [-0.15, 0.38],
        [0.15, 0.38],
        [-0.15, -0.38],
        [0.15, -0.38],
      ]) {
        const piv = new THREE.Group();
        piv.position.set(lx, 0.46, lz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.045, 0.46, 6), coatMat);
        leg.position.y = -0.23;
        piv.add(leg);
        body.add(piv);
        limbs.push(piv);
      }
      break;
    }

    case 'river_otter': {
      const furMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.62 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.72 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.56, 6, 10), furMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 0.24;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bellyMat);
      belly.scale.set(0.9, 0.6, 1.8);
      belly.position.set(0, 0.18, 0.06);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.32, 0.42);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), furMat);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bellyMat);
      muzzle.position.set(0, -0.03, 0.12);
      headGroup.add(skull, muzzle);
      head = headGroup;

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.22, -0.4);
      const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 7), furMat);
      tailMesh.rotation.x = -Math.PI / 2;
      tailMesh.position.z = -0.26;
      tailPivot.add(tailMesh);
      tail = tailPivot;

      body.add(torso, belly, headGroup, tailPivot);
      for (const [lx, lz] of [
        [-0.12, 0.2],
        [0.12, 0.2],
        [-0.12, -0.2],
        [0.12, -0.2],
      ]) {
        const piv = new THREE.Group();
        piv.position.set(lx, 0.14, lz);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.12), furMat);
        leg.position.y = -0.06;
        piv.add(leg);
        body.add(piv);
        limbs.push(piv);
      }
      break;
    }

    case 'river_trout': {
      const scaleMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.25,
        metalness: 0.35,
      });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
      const finMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.55 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), scaleMat);
      torso.scale.set(0.65, 0.9, 2.3);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), bellyMat);
      belly.scale.set(0.58, 0.65, 1.9);
      belly.position.y = -0.03;
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), finMat);
      dorsal.rotation.x = -0.35;
      dorsal.position.set(0, 0.15, -0.02);
      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.1), finMat);
      finL.position.set(-0.11, -0.02, 0.08);
      finL.rotation.z = 0.35;
      const finR = finL.clone();
      finR.position.x = 0.11;
      finR.rotation.z = -0.35;

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.34);
      const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 4), finMat);
      tailFin.rotation.x = Math.PI / 2;
      tailFin.scale.set(0.25, 1, 1);
      tailFin.position.z = -0.1;
      tailPivot.add(tailFin);
      tail = tailPivot;

      body.add(torso, belly, dorsal, finL, finR, tailPivot);
      break;
    }

    case 'crystal_shark': {
      const sharkTopMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.26,
        metalness: 0.28,
      });
      const sharkBellyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });

      const hull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), sharkTopMat);
      hull.scale.set(0.88, 0.85, 2.85);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), sharkBellyMat);
      belly.scale.set(0.82, 0.64, 2.45);
      belly.position.y = -0.1;

      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.88, 10), sharkTopMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 0.02, 1.25);

      // Tall iconic dorsal fin that breaks crystal water surface
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 5), sharkTopMat);
      dorsal.scale.set(0.25, 1, 1.35);
      dorsal.rotation.x = -0.25;
      dorsal.position.set(0, 0.52, -0.05);

      const pecL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.38), sharkTopMat);
      pecL.position.set(-0.48, -0.12, 0.32);
      pecL.rotation.y = 0.42;
      pecL.rotation.z = 0.16;
      const pecR = pecL.clone();
      pecR.position.x = 0.48;
      pecR.rotation.y = -0.42;
      pecR.rotation.z = -0.16;

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
      eyeL.position.set(-0.22, 0.08, 1.02);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.22;

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.04, -1.18);
      const tailStem = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 7), sharkTopMat);
      tailStem.rotation.x = -Math.PI / 2;
      tailStem.position.z = -0.3;
      const tailUpper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.28), sharkTopMat);
      tailUpper.position.set(0, 0.26, -0.62);
      tailUpper.rotation.x = -0.42;
      const tailLower = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.22), sharkTopMat);
      tailLower.position.set(0, -0.18, -0.58);
      tailLower.rotation.x = 0.42;
      tailPivot.add(tailStem, tailUpper, tailLower);
      tail = tailPivot;

      body.add(hull, belly, snout, dorsal, pecL, pecR, eyeL, eyeR, tailPivot);
      break;
    }
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
    }
  });

  if (!isAquatic) {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(
        species === 'terradon_crusher' ? 1.1 : species === 'wild_boar' || species === 'timber_wolf' ? 0.56 : 0.42,
        16,
      ),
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
  }

  return { root, body, head, tail, limbs, wings, glowMaterial };
}

export function animateCreatureRig(
  rig: CreatureVisualRig,
  species: CreatureSpeciesId,
  speed: number,
  elapsed: number,
  behaviorState?: string,
): void {
  if (species === 'river_trout' || species === 'crystal_shark') {
    const tailFreq = speed > 2.2 ? 12 : 6.5;
    const tailAmp = species === 'crystal_shark' ? 0.32 : 0.46;
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(elapsed * tailFreq) * tailAmp;
    }
    rig.body.rotation.y = -Math.sin(elapsed * tailFreq) * 0.08;
    rig.body.position.y = Math.sin(elapsed * 2.2) * 0.03;
    return;
  }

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
    } else if (behaviorState === 'forage') {
      rig.body.position.y = Math.sin(elapsed * 7) * 0.04;
    } else {
      rig.body.position.y = Math.sin(elapsed * 3) * 0.02;
    }
    return;
  }

  if (rig.tail) {
    rig.tail.rotation.y = Math.sin(elapsed * (speed > 1.5 ? 9 : 3)) * 0.25;
  }
  if (rig.head) {
    const targetHeadRotX =
      behaviorState === 'forage'
        ? 0.45 + Math.sin(elapsed * 6.5) * 0.14
        : behaviorState === 'alert' || behaviorState === 'windup'
          ? -0.22
          : 0;
    rig.head.rotation.x += (targetHeadRotX - rig.head.rotation.x) * 0.18;
  }

  // Quadruped locomotion
  if (speed > 0.2 && rig.limbs.length === 4) {
    const freq =
      species === 'terradon_crusher'
        ? 6
        : species === 'meadow_fox' || species === 'timber_wolf'
          ? 12
          : 9;
    const amp = speed > 5 ? 0.68 : 0.48;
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
