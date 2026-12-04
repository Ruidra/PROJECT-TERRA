import * as THREE from 'three';
import { BuildingType } from '../types/game';

export function createBuildingModel(
  type: BuildingType,
  isPreview = false,
): THREE.Group {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5334, roughness: 0.85, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4f3420, roughness: 0.9, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x436045, roughness: 0.92, metalness: 0.02 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.88, metalness: 0.08 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.3, metalness: 0.8 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.2,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.4,
  });

  switch (type) {
    case 'campfire': {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stoneMat);
        stone.position.set(Math.cos(a) * 0.56, 0.1, Math.sin(a) * 0.56);
        stone.scale.set(1.1, 0.7, 1.1);
        g.add(stone);
      }
      for (let i = 0; i < 4; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.75, 7), darkWoodMat);
        log.rotation.z = Math.PI / 2 - 0.3;
        log.rotation.y = (i / 4) * Math.PI;
        log.position.y = 0.14;
        g.add(log);
      }
      const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), emberMat);
      ember.position.y = 0.14;
      ember.name = 'campfire_ember';
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.52, 7),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.88 }),
      );
      flame.position.y = 0.42;
      flame.name = 'campfire_flame';
      g.add(ember, flame);
      if (!isPreview) {
        const light = new THREE.PointLight(0xff8c32, 3.0, 16, 1.6);
        light.position.y = 0.75;
        light.name = 'campfire_light';
        g.add(light);
      }
      break;
    }

    case 'basic_workbench': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 1.0), woodMat);
      top.position.y = 0.92;
      for (const [lx, lz] of [
        [-0.75, -0.38],
        [0.75, -0.38],
        [-0.75, 0.38],
        [0.75, 0.38],
      ]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), darkWoodMat);
        leg.position.set(lx, 0.45, lz);
        g.add(leg);
      }
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.76), darkWoodMat);
      shelf.position.y = 0.32;
      const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.24), ironMat);
      anvil.position.set(-0.48, 1.1, 0);
      const mallet = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), brassMat);
      mallet.rotation.z = Math.PI / 2;
      mallet.position.set(0.35, 1.04, 0.15);
      g.add(top, shelf, anvil, mallet);
      break;
    }

    case 'advanced_workbench': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 1.15), ironMat);
      base.position.y = 0.45;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.14, 1.25), darkWoodMat);
      deck.position.y = 0.96;
      const gantry = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.18), brassMat);
      gantry.position.set(0, 1.75, -0.45);
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), ironMat);
      postL.position.set(-0.88, 1.38, -0.45);
      const postR = postL.clone();
      postR.position.x = 0.88;
      const forgeCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), crystalMat);
      forgeCore.position.set(0, 1.32, 0);
      forgeCore.name = 'station_crystal';
      g.add(base, deck, gantry, postL, postR, forgeCore);
      break;
    }

    case 'research_station': {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.22, 8), stoneMat);
      plinth.position.y = 0.11;
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.86, 1.0), ironMat);
      desk.position.y = 0.56;
      const consolePanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.5, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: 0x0284c7,
          emissiveIntensity: 0.75,
          roughness: 0.2,
        }),
      );
      consolePanel.position.set(-0.28, 1.32, -0.25);
      consolePanel.rotation.x = -0.22;
      const scannerRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 18), brassMat);
      scannerRing.position.set(0.48, 1.35, 0);
      scannerRing.rotation.x = Math.PI / 3;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), crystalMat);
      orb.position.set(0.48, 1.35, 0);
      orb.name = 'station_crystal';
      g.add(plinth, desk, consolePanel, scannerRing, orb);
      break;
    }

    case 'repair_station': {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.88, 1.0), darkWoodMat);
      bench.position.y = 0.44;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.08), ironMat);
      top.position.y = 0.92;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 14), stoneMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(-0.48, 1.24, 0);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.1), brassMat);
      rack.position.set(0.4, 1.25, -0.38);
      g.add(bench, top, wheel, rack);
      break;
    }

    case 'storage_box': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.65, 0.8), woodMat);
      body.position.y = 0.34;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.85), darkWoodMat);
      lid.position.y = 0.74;
      const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.86), ironMat);
      strapL.position.set(-0.38, 0.42, 0);
      const strapR = strapL.clone();
      strapR.position.x = 0.38;
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), brassMat);
      lock.position.set(0, 0.66, 0.43);
      g.add(body, lid, strapL, strapR, lock);
      break;
    }

    case 'wooden_shelter': {
      // A-frame survival shelter
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 2.8), darkWoodMat);
      floor.position.y = 0.06;
      const roofL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 2.9), roofMat);
      roofL.position.set(-0.88, 1.05, 0);
      roofL.rotation.z = -0.62;
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 2.9), roofMat);
      roofR.position.set(0.88, 1.05, 0);
      roofR.rotation.z = 0.62;
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8), woodMat);
      ridge.rotation.x = Math.PI / 2;
      ridge.position.y = 2.02;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.4, 0.14), woodMat);
      back.position.set(0, 0.75, -1.35);
      g.add(floor, roofL, roofR, ridge, back);
      break;
    }

    case 'wooden_house': {
      const foundation = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 4.4), stoneMat);
      foundation.position.y = 0.125;
      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.4, 0.22), woodMat);
      wallBack.position.set(0, 1.45, -1.95);
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 4.1), woodMat);
      wallL.position.set(-1.95, 1.45, 0);
      const wallR = wallL.clone();
      wallR.position.x = 1.95;
      // Front walls leaving open doorway
      const frontL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.4, 0.22), woodMat);
      frontL.position.set(-1.38, 1.45, 1.95);
      const frontR = frontL.clone();
      frontR.position.x = 1.38;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.22), darkWoodMat);
      lintel.position.set(0, 2.38, 1.95);
      // Pitched roof
      const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.18, 4.65), roofMat);
      roofL.position.set(-1.12, 3.1, 0);
      roofL.rotation.z = 0.48;
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.18, 4.65), roofMat);
      roofR.position.set(1.12, 3.1, 0);
      roofR.rotation.z = -0.48;
      const porchLantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), emberMat);
      porchLantern.position.set(0.85, 2.15, 2.15);
      g.add(foundation, wallBack, wallL, wallR, frontL, frontR, lintel, roofL, roofR, porchLantern);
      if (!isPreview) {
        const lamp = new THREE.PointLight(0xffb347, 1.6, 12, 1.6);
        lamp.position.set(0, 2.1, 0);
        g.add(lamp);
      }
      break;
    }

    case 'stone_lantern': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 6), stoneMat);
      base.position.y = 0.11;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 6), stoneMat);
      post.position.y = 0.65;
      const chamber = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), emberMat);
      chamber.position.y = 1.26;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 6), stoneMat);
      cap.position.y = 1.56;
      g.add(base, post, chamber, cap);
      if (!isPreview) {
        const l = new THREE.PointLight(0xfbbf24, 2.0, 14, 1.7);
        l.position.y = 1.3;
        g.add(l);
      }
      break;
    }

    case 'crystal_totem': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.35, 6), stoneMat);
      base.position.y = 0.18;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.35, 6), stoneMat);
      pillar.position.y = 1.0;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), crystalMat);
      shard.scale.set(0.8, 1.5, 0.8);
      shard.position.y = 2.05;
      shard.name = 'station_crystal';
      g.add(base, pillar, shard);
      break;
    }

    case 'wooden_fence': {
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), darkWoodMat);
      postL.position.set(-0.9, 0.52, 0);
      const postR = postL.clone();
      postR.position.x = 0.9;
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 0.08), woodMat);
      railTop.position.set(0, 0.82, 0);
      const railBot = railTop.clone();
      railBot.position.y = 0.42;
      g.add(postL, postR, railTop, railBot);
      break;
    }

    case 'pet_bed': {
      const cushionMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 });
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 18), darkWoodMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.12;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.12, 16), cushionMat);
      pad.position.y = 0.08;
      g.add(rim, pad);
      break;
    }

    case 'pet_house': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 1.15), woodMat);
      box.position.y = 0.36;
      const door = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 }));
      door.rotation.x = Math.PI / 2;
      door.position.set(0, 0.3, 0.56);
      const roofL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 1.3), roofMat);
      roofL.position.set(-0.34, 0.92, 0);
      roofL.rotation.z = 0.52;
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 1.3), roofMat);
      roofR.position.set(0.34, 0.92, 0);
      roofR.rotation.z = -0.52;
      g.add(box, door, roofL, roofR);
      break;
    }

    case 'chicken_coop': {
      const stilts = [
        [-0.75, -0.55],
        [0.75, -0.55],
        [-0.75, 0.55],
        [0.75, 0.55],
      ];
      for (const [sx, sz] of stilts) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), darkWoodMat);
        post.position.set(sx, 0.25, sz);
        g.add(post);
      }
      const coopBody = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 1.4), woodMat);
      coopBody.position.y = 0.98;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 1.65), roofMat);
      roof.position.y = 1.56;
      roof.rotation.z = 0.14;
      const nestBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 1.1), darkWoodMat);
      nestBox.position.set(-1.05, 0.78, 0);
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.1), darkWoodMat);
      ramp.position.set(0, 0.25, 1.05);
      ramp.rotation.x = 0.42;
      g.add(coopBody, roof, nestBox, ramp);
      break;
    }

    case 'animal_barn': {
      const barnRed = new THREE.MeshStandardMaterial({ color: 0x9f3330, roughness: 0.8 });
      const foundation = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 4.0), stoneMat);
      foundation.position.y = 0.11;
      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, 0.2), barnRed);
      wallBack.position.set(0, 1.3, -1.8);
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 3.8), barnRed);
      wallL.position.set(-2.0, 1.3, 0);
      const wallR = wallL.clone();
      wallR.position.x = 2.0;
      const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 4.3), darkWoodMat);
      roofL.position.set(-1.05, 2.9, 0);
      roofL.rotation.z = 0.46;
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 4.3), darkWoodMat);
      roofR.position.set(1.05, 2.9, 0);
      roofR.rotation.z = -0.46;
      const hay = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.8), brassMat);
      hay.position.set(-1.1, 0.5, -0.8);
      g.add(foundation, wallBack, wallL, wallR, roofL, roofR, hay);
      break;
    }

    case 'feeding_trough': {
      const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.7), darkWoodMat);
      baseL.position.set(-0.72, 0.28, 0);
      const baseR = baseL.clone();
      baseR.position.x = 0.72;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.34, 0.62), woodMat);
      box.position.y = 0.46;
      const feed = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.48), brassMat);
      feed.position.y = 0.6;
      g.add(baseL, baseR, box, feed);
      break;
    }

    case 'garden_plot': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 1.6), woodMat);
      frame.position.y = 0.12;
      const soil = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.26, 1.38),
        new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.96 }),
      );
      soil.position.y = 0.13;
      g.add(frame, soil);
      break;
    }

    case 'greenhouse': {
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xc8f0ff,
        transparent: true,
        opacity: 0.3,
        roughness: 0.1,
        metalness: 0.06,
        transmission: 0.35,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const floorPlankMat = new THREE.MeshStandardMaterial({ color: 0x8a5e3c, roughness: 0.88 });
      // Perimeter stone curbs (leaving 2.0m front doorway gap at +Z)
      const backCurb = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.34, 0.24), stoneMat);
      backCurb.position.set(0, 0.17, -2.85);
      const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 5.7), stoneMat);
      leftCurb.position.set(-2.85, 0.17, 0);
      const rightCurb = leftCurb.clone();
      rightCurb.position.x = 2.85;
      const frontCurbL = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.34, 0.24), stoneMat);
      frontCurbL.position.set(-1.97, 0.17, 2.85);
      const frontCurbR = frontCurbL.clone();
      frontCurbR.position.x = 1.97;
      const threshold = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.08, 0.55), floorPlankMat);
      threshold.position.set(0, 0.04, 2.85);
      // Central timber walkway inside greenhouse (4 corner quadrants fit raised planter beds)
      const aisleZ = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 5.4), floorPlankMat);
      aisleZ.position.set(0, 0.03, 0.1);
      const aisleX = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.06, 0.72), floorPlankMat);
      aisleX.position.set(0, 0.03, -0.25);
      g.add(backCurb, leftCurb, rightCurb, frontCurbL, frontCurbR, threshold, aisleZ, aisleX);

      // Timber corner & doorway framing posts
      for (const [cx, cz] of [
        [-2.82, -2.82],
        [2.82, -2.82],
        [-2.82, 2.82],
        [2.82, 2.82],
        [-1.02, 2.82],
        [1.02, 2.82],
      ]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.45, 0.16), darkWoodMat);
        post.position.set(cx, 1.35, cz);
        g.add(post);
      }
      // Doorway lintel beam
      const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.2), darkWoodMat);
      doorLintel.position.set(0, 2.45, 2.82);
      g.add(doorLintel);

      // Open-doorway glass wall panels
      const glassBack = new THREE.Mesh(new THREE.BoxGeometry(5.55, 2.15, 0.08), glassMat);
      glassBack.position.set(0, 1.42, -2.82);
      const glassL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 5.55), glassMat);
      glassL.position.set(-2.82, 1.42, 0);
      const glassR = glassL.clone();
      glassR.position.x = 2.82;
      const glassFrontL = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.15, 0.08), glassMat);
      glassFrontL.position.set(-1.92, 1.42, 2.82);
      const glassFrontR = glassFrontL.clone();
      glassFrontR.position.x = 1.92;
      const glassTransom = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.42, 0.08), glassMat);
      glassTransom.position.set(0, 2.68, 2.82);

      // Pyramidal crystal roof dome
      const roofDome = new THREE.Mesh(new THREE.ConeGeometry(4.15, 1.55, 4), glassMat);
      roofDome.rotation.y = Math.PI / 4;
      roofDome.position.y = 3.35;
      const ridgeFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 5.65), woodMat);
      ridgeFrame.position.y = 2.58;
      const crossFrame = new THREE.Mesh(new THREE.BoxGeometry(5.65, 0.16, 0.16), woodMat);
      crossFrame.position.y = 2.58;
      const warmLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), emberMat);
      warmLamp.position.y = 2.92;
      g.add(
        glassBack,
        glassL,
        glassR,
        glassFrontL,
        glassFrontR,
        glassTransom,
        roofDome,
        ridgeFrame,
        crossFrame,
        warmLamp,
      );
      if (!isPreview) {
        const light = new THREE.PointLight(0xfef08a, 1.85, 13, 1.5);
        light.position.y = 2.7;
        g.add(light);
      }
      break;
    }
  }

  g.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = !isPreview;
      obj.receiveShadow = !isPreview;
    }
  });
  return g;
}

export function applyPreviewTint(group: THREE.Group, valid: boolean): void {
  const col = valid ? 0x2dd4bf : 0xef4444;
  group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      m.material = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
    }
  });
}
