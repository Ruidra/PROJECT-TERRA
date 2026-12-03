import * as THREE from 'three';
import { groundHeightAt } from '../world/terrain';
import {
  GraphicsPreset,
  SeasonId,
  WeatherSimulationState,
  WeatherType,
} from '../types/game';
import { SEASON_CONFIGS } from './weatherSystem';

export interface EnvironmentUpdateResult {
  periodLabel: string;
  ambientTempC: number;
  didStrikeLightning: boolean;
  lightningIntensity: number;
}

export interface EnvironmentRig {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  skyColor: THREE.Color;
  fog: THREE.FogExp2;
  weatherTimer: number;
  update: (
    dt: number,
    worldTime: number,
    weatherState: WeatherSimulationState,
    season: SeasonId,
    effectiveWeather: WeatherType,
    playerPos: THREE.Vector3,
    preset: GraphicsPreset,
    elapsed: number,
  ) => EnvironmentUpdateResult;
  dispose: () => void;
}

const C_MORNING = new THREE.Color(0xdbeafe).lerp(new THREE.Color(0xfde68a), 0.35);
const C_AFTERNOON = new THREE.Color(0x9ecae8);
const C_EVENING = new THREE.Color(0xd97757);
const C_NIGHT = new THREE.Color(0x0b1528);
const C_CLOUDY = new THREE.Color(0x7c8b99);
const C_RAIN = new THREE.Color(0x4b5c6b);
const C_STORM = new THREE.Color(0x283546);
const C_SNOW = new THREE.Color(0xcbd9e6);
const C_FOG = new THREE.Color(0xb8c6d1);

export function createEnvironmentRig(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
): EnvironmentRig {
  const skyColor = new THREE.Color(0x9ecae8);
  scene.background = skyColor;
  const fog = new THREE.FogExp2(0x9ecae8, 0.0085);
  scene.fog = fog;

  const hemiLight = new THREE.HemisphereLight(0xbbe1fa, 0x3b4a36, 0.72);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.5);
  sunLight.position.set(45, 70, 35);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 160;
  const d = 42;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Thunderstorm lightning directional flash (lightweight, non-shadow)
  const lightningLight = new THREE.DirectionalLight(0xdbeafe, 0);
  lightningLight.position.set(-25, 65, -20);
  scene.add(lightningLight);

  // 1. Pooled Rain Streaks (LineSegments tilted by wind)
  const maxDrops = 720;
  const rainSeeds = new Float32Array(maxDrops * 3);
  const rainVerts = new Float32Array(maxDrops * 6);
  for (let i = 0; i < maxDrops; i++) {
    const rx = (Math.random() - 0.5) * 44;
    const ry = Math.random() * 22;
    const rz = (Math.random() - 0.5) * 44;
    rainSeeds[i * 3] = rx;
    rainSeeds[i * 3 + 1] = ry;
    rainSeeds[i * 3 + 2] = rz;
    rainVerts[i * 6] = rx;
    rainVerts[i * 6 + 1] = ry;
    rainVerts[i * 6 + 2] = rz;
    rainVerts[i * 6 + 3] = rx;
    rainVerts[i * 6 + 4] = ry - 0.85;
    rainVerts[i * 6 + 5] = rz;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainVerts, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcbe7ff,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // 2. Pooled Snow Flakes
  const maxSnow = 520;
  const snowPos = new Float32Array(maxSnow * 3);
  const snowPhase = new Float32Array(maxSnow);
  for (let i = 0; i < maxSnow; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 42;
    snowPos[i * 3 + 1] = Math.random() * 20;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 42;
    snowPhase[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    color: 0xf1f5f9,
    size: 0.22,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.visible = false;
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // 3. Seasonal Floating Particles (Autumn leaves, Spring blossoms/butterflies, Summer motes, Winter frost)
  const maxAmbient = 180;
  const ambientPos = new Float32Array(maxAmbient * 3);
  const ambientPhase = new Float32Array(maxAmbient);
  for (let i = 0; i < maxAmbient; i++) {
    ambientPos[i * 3] = (Math.random() - 0.5) * 34;
    ambientPos[i * 3 + 1] = 0.6 + Math.random() * 12;
    ambientPos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    ambientPhase[i] = Math.random() * Math.PI * 2;
  }
  const ambientGeo = new THREE.BufferGeometry();
  ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3));
  const ambientMat = new THREE.PointsMaterial({
    color: 0xfbbf24,
    size: 0.26,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
  ambientPoints.frustumCulled = false;
  scene.add(ambientPoints);

  // 4. Drifting 3D Cloud Deck
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const cloudPuffGeo = new THREE.DodecahedronGeometry(4.2, 1);
  const cloudClusters: { group: THREE.Group; speed: number; offsetX: number; offsetZ: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const ox = ((i * 37) % 140) - 70;
    const oz = ((i * 53) % 140) - 70;
    const puffs = 3 + (i % 2);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
      puff.position.set((p - 1) * 3.8, (p % 2) * 1.1, ((p * 2) % 3 - 1) * 1.6);
      puff.scale.set(1.4, 0.52, 1.15);
      cg.add(puff);
    }
    cg.position.set(ox, 38 + (i % 4) * 3.5, oz);
    cloudGroup.add(cg);
    cloudClusters.push({ group: cg, speed: 0.7 + (i % 3) * 0.28, offsetX: ox, offsetZ: oz });
  }
  scene.add(cloudGroup);

  // 5. Reflective Wet Ground Puddles around Camp, Homestead & Village
  const puddleGroup = new THREE.Group();
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x3b5b70,
    roughness: 0.06,
    metalness: 0.78,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const puddleGeo = new THREE.CircleGeometry(1.4, 14);
  puddleGeo.rotateX(-Math.PI / 2);
  const puddleSpots: [number, number, number][] = [
    [-6.5, 12.2, 1.1],
    [-10.2, 15.8, 0.95],
    [1.4, 13.8, 1.25],
    [5.8, 14.5, 0.9],
    [9.4, 12.6, 1.05],
    [13.5, -5.2, 1.3],
    [16.2, -9.8, 1.15],
    [3.2, 22.4, 1.2],
  ];
  for (const [px, pz, pScale] of puddleSpots) {
    const py = groundHeightAt(px, pz) + 0.03;
    const puddle = new THREE.Mesh(puddleGeo, puddleMat);
    puddle.position.set(px, py, pz);
    puddle.scale.set(pScale, 1, pScale * 0.78);
    puddle.receiveShadow = true;
    puddleGroup.add(puddle);
  }
  puddleGroup.visible = false;
  scene.add(puddleGroup);

  const tmpSunColor = new THREE.Color();
  const tmpSeasonSky = new THREE.Color();
  const tmpCloudColor = new THREE.Color();
  let flashRemaining = 0;
  let nextBoltTimer = 7.5;

  const update = (
    dt: number,
    worldTime: number,
    weatherState: WeatherSimulationState,
    season: SeasonId,
    effectiveWeather: WeatherType,
    playerPos: THREE.Vector3,
    preset: GraphicsPreset,
    elapsed: number,
  ): EnvironmentUpdateResult => {
    const seasonCfg = SEASON_CONFIGS[season];
    const sunrise = seasonCfg.sunriseHour;
    const sunset = seasonCfg.sunsetHour;

    // Sun arc scaled by seasonal sunrise/sunset length
    const daySpan = Math.max(8, sunset - sunrise);
    const sunProgress = (worldTime - sunrise) / daySpan;
    const sunAngle = sunProgress * Math.PI;
    const isDaylight = worldTime >= sunrise && worldTime <= sunset;
    const sunY = isDaylight ? Math.sin(sunAngle) * 76 : 16;
    const sunX = isDaylight ? Math.cos(sunAngle) * -76 : 45;
    sunLight.position.set(playerPos.x + sunX, Math.max(10, sunY), playerPos.z + 32);
    sunLight.target.position.copy(playerPos);

    let periodLabel = 'Afternoon';
    if (worldTime >= sunrise - 0.5 && worldTime < sunrise + 3.2) {
      periodLabel = 'Morning';
      const t = (worldTime - (sunrise - 0.5)) / 3.7;
      skyColor.copy(C_NIGHT).lerp(C_MORNING, Math.min(1, t * 1.35));
      tmpSunColor.setHex(0xffd7a8);
      sunLight.intensity = 0.45 + Math.min(1, t) * 0.95;
      hemiLight.intensity = 0.42 + Math.min(1, t) * 0.34;
    } else if (worldTime >= sunrise + 3.2 && worldTime < sunset - 2.6) {
      periodLabel = 'Afternoon';
      tmpSeasonSky.setHex(seasonCfg.skyWarmthHex);
      skyColor.copy(C_AFTERNOON).lerp(tmpSeasonSky, 0.55);
      tmpSunColor.setHex(season === 'summer' ? 0xfff8e7 : season === 'winter' ? 0xeef6ff : 0xfff3de);
      sunLight.intensity = season === 'summer' ? 1.65 : season === 'winter' ? 1.2 : 1.48;
      hemiLight.intensity = season === 'winter' ? 0.68 : 0.78;
    } else if (worldTime >= sunset - 2.6 && worldTime < sunset + 1.0) {
      periodLabel = 'Evening';
      const t = (worldTime - (sunset - 2.6)) / 3.6;
      skyColor.copy(C_AFTERNOON).lerp(C_EVENING, Math.min(1, t * 1.25));
      if (t > 0.65) skyColor.lerp(C_NIGHT, (t - 0.65) / 0.35);
      tmpSunColor.setHex(0xff9e5e);
      sunLight.intensity = Math.max(0.26, 1.4 * (1 - t * 0.84));
      hemiLight.intensity = 0.6 - t * 0.28;
    } else {
      periodLabel = 'Night';
      skyColor.copy(C_NIGHT);
      tmpSunColor.setHex(0x8bb8ff);
      sunLight.intensity = 0.32;
      hemiLight.intensity = 0.28;
    }

    // Weather atmosphere blending
    let targetFogDensity = 0.0062;
    if (effectiveWeather === 'sunny') {
      sunLight.intensity *= 1.12;
      targetFogDensity = 0.005;
    } else if (effectiveWeather === 'cloudy' || effectiveWeather === 'windy') {
      skyColor.lerp(C_CLOUDY, 0.42 + weatherState.cloudCoverage * 0.2);
      sunLight.intensity *= 0.72;
      targetFogDensity = 0.0095;
    } else if (effectiveWeather === 'light_rain') {
      skyColor.lerp(C_RAIN, 0.58);
      sunLight.intensity *= 0.52;
      targetFogDensity = 0.0135;
    } else if (effectiveWeather === 'heavy_rain') {
      skyColor.lerp(C_RAIN, 0.76);
      sunLight.intensity *= 0.38;
      targetFogDensity = 0.0185;
    } else if (effectiveWeather === 'thunderstorm') {
      skyColor.lerp(C_STORM, 0.82);
      sunLight.intensity *= 0.28;
      targetFogDensity = 0.022;
    } else if (effectiveWeather === 'fog') {
      skyColor.lerp(C_FOG, 0.7);
      sunLight.intensity *= 0.55;
      targetFogDensity = 0.03;
    } else if (effectiveWeather === 'frost') {
      skyColor.lerp(C_SNOW, 0.35);
      targetFogDensity = 0.01;
    } else if (effectiveWeather === 'snow') {
      skyColor.lerp(C_SNOW, 0.68);
      sunLight.intensity *= 0.62;
      targetFogDensity = 0.019;
    }

    // Lightning strikes during thunderstorm
    let didStrikeLightning = false;
    let lightningIntensity = 0;
    if (effectiveWeather === 'thunderstorm') {
      nextBoltTimer -= dt;
      if (nextBoltTimer <= 0) {
        flashRemaining = 0.32;
        nextBoltTimer = 6.5 + Math.random() * 9.5;
        didStrikeLightning = true;
      }
    } else {
      flashRemaining = 0;
    }
    if (flashRemaining > 0) {
      flashRemaining = Math.max(0, flashRemaining - dt);
      const pulse = Math.sin((flashRemaining / 0.32) * Math.PI * 3);
      lightningIntensity = Math.max(0, Math.abs(pulse) * (flashRemaining / 0.32));
      lightningLight.intensity = lightningIntensity * 4.2;
      skyColor.lerp(C_SNOW, lightningIntensity * 0.45);
    } else {
      lightningLight.intensity = 0;
    }

    sunLight.color.copy(tmpSunColor);
    fog.color.copy(skyColor);
    fog.density = THREE.MathUtils.damp(fog.density, targetFogDensity, 2.2, dt);

    // Drifting Cloud Deck
    cloudGroup.visible = preset !== 'low' || weatherState.cloudCoverage > 0.35;
    if (cloudGroup.visible) {
      cloudGroup.position.set(playerPos.x, 0, playerPos.z);
      const cloudAlpha = Math.max(0.14, Math.min(0.88, weatherState.cloudCoverage * 0.9));
      cloudMat.opacity = THREE.MathUtils.damp(cloudMat.opacity, cloudAlpha, 2.0, dt);
      tmpCloudColor.setHex(
        effectiveWeather === 'thunderstorm'
          ? 0x475569
          : effectiveWeather === 'heavy_rain' || effectiveWeather === 'light_rain'
            ? 0x94a3b8
            : periodLabel === 'Evening'
              ? 0xfdba74
              : periodLabel === 'Night'
                ? 0x334155
                : 0xf8fafc,
      );
      cloudMat.color.lerp(tmpCloudColor, Math.min(1, dt * 2));
      const windPush = 0.8 + weatherState.windStrength * 3.8;
      for (let i = 0; i < cloudClusters.length; i++) {
        const cl = cloudClusters[i];
        let cx = cl.group.position.x + dt * cl.speed * windPush;
        if (cx > 75) cx = -75;
        cl.group.position.x = cx;
        const cScale = 0.72 + weatherState.cloudCoverage * 0.68;
        cl.group.scale.set(cScale, 0.85, cScale);
      }
    }

    // Wet puddles visibility & opacity
    if (weatherState.wetGroundFactor > 0.08 && preset !== 'low') {
      puddleGroup.visible = true;
      const puddleCap = preset === 'ultra' ? 0.84 : 0.74;
      puddleMat.opacity = Math.min(puddleCap, weatherState.wetGroundFactor * 0.82);
    } else {
      puddleGroup.visible = false;
    }

    // Rain Streak Particles
    const rainActive = weatherState.rainIntensity > 0.08 && effectiveWeather !== 'snow';
    if (rainActive && preset !== 'low') {
      rainLines.visible = true;
      rainLines.position.set(playerPos.x, playerPos.y, playerPos.z);
      const scaleMax =
        preset === 'ultra' ? maxDrops : preset === 'high' ? 520 : Math.floor(maxDrops * 0.48);
      const activeDrops = Math.max(60, Math.floor(scaleMax * weatherState.rainIntensity));
      rainGeo.setDrawRange(0, activeDrops * 2);
      const fallSpeed = 20 + weatherState.rainIntensity * 14;
      const windSlant = weatherState.windStrength * 6.5;
      const streakLen = 0.65 + weatherState.rainIntensity * 0.55;
      for (let i = 0; i < activeDrops; i++) {
        let rx = rainSeeds[i * 3] + windSlant * dt;
        let ry = rainSeeds[i * 3 + 1] - fallSpeed * dt;
        const rz = rainSeeds[i * 3 + 2];
        if (ry < -1) ry = 21;
        if (rx > 22) rx = -22;
        rainSeeds[i * 3] = rx;
        rainSeeds[i * 3 + 1] = ry;

        const base = i * 6;
        rainVerts[base] = rx;
        rainVerts[base + 1] = ry;
        rainVerts[base + 2] = rz;
        rainVerts[base + 3] = rx - windSlant * 0.04;
        rainVerts[base + 4] = ry - streakLen;
        rainVerts[base + 5] = rz;
      }
      (rainGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      rainMat.opacity = 0.28 + weatherState.rainIntensity * 0.42;
    } else {
      rainLines.visible = false;
    }

    // Snow Flakes
    if (effectiveWeather === 'snow' && preset !== 'low') {
      snowPoints.visible = true;
      snowPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      const activeSnow = preset === 'ultra' ? maxSnow : preset === 'high' ? 380 : 240;
      snowGeo.setDrawRange(0, activeSnow);
      const windDrift = 0.8 + weatherState.windStrength * 4.5;
      for (let i = 0; i < activeSnow; i++) {
        const ph = snowPhase[i];
        let sx = snowPos[i * 3] + (windDrift + Math.sin(elapsed * 1.4 + ph) * 0.7) * dt;
        let sy = snowPos[i * 3 + 1] - (2.4 + (i % 3) * 0.5) * dt;
        let sz = snowPos[i * 3 + 2] + Math.cos(elapsed * 1.1 + ph) * 0.5 * dt;
        if (sy < -1) sy = 19;
        if (sx > 21) sx = -21;
        if (sz > 21) sz = -21;
        if (sz < -21) sz = 21;
        snowPos[i * 3] = sx;
        snowPos[i * 3 + 1] = sy;
        snowPos[i * 3 + 2] = sz;
      }
      (snowGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      snowPoints.visible = false;
    }

    // Seasonal Floating Ambient Particles (Leaves, Petals, Golden Motes, Frost Sparkles)
    const showAmbient = !rainActive && effectiveWeather !== 'snow' && preset !== 'low';
    if (showAmbient) {
      ambientPoints.visible = true;
      ambientPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      const count = preset === 'ultra' ? maxAmbient : preset === 'high' ? 125 : 80;
      ambientGeo.setDrawRange(0, count);

      if (season === 'autumn') {
        ambientMat.color.setHex(0xea580c);
        ambientMat.size = 0.28;
        ambientMat.opacity = 0.82;
      } else if (season === 'spring') {
        ambientMat.color.setHex(0xf9a8d4);
        ambientMat.size = 0.22;
        ambientMat.opacity = 0.76;
      } else if (season === 'summer') {
        ambientMat.color.setHex(0xfde047);
        ambientMat.size = 0.16;
        ambientMat.opacity = 0.62;
      } else {
        ambientMat.color.setHex(0xbae6fd);
        ambientMat.size = 0.17;
        ambientMat.opacity = 0.68;
      }

      const windDrift = 0.5 + weatherState.windStrength * 3.2;
      for (let i = 0; i < count; i++) {
        const ph = ambientPhase[i];
        let ax = ambientPos[i * 3] + (windDrift * (season === 'autumn' ? 1.1 : 0.45) + Math.sin(elapsed * 1.5 + ph) * 0.6) * dt;
        let ay =
          ambientPos[i * 3 + 1] +
          (season === 'autumn'
            ? -1.25 * dt
            : season === 'spring'
              ? Math.sin(elapsed * 2.2 + ph) * 0.45 * dt - 0.35 * dt
              : Math.sin(elapsed * 1.2 + ph) * 0.3 * dt);
        let az = ambientPos[i * 3 + 2] + Math.cos(elapsed * 1.3 + ph) * 0.55 * dt;
        if (ay < 0.2) ay = 11.5;
        if (ay > 12.5) ay = 1.0;
        if (ax > 17) ax = -17;
        if (az > 17) az = -17;
        if (az < -17) az = 17;
        ambientPos[i * 3] = ax;
        ambientPos[i * 3 + 1] = ay;
        ambientPos[i * 3 + 2] = az;
      }
      (ambientGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      ambientPoints.visible = false;
    }

    return {
      periodLabel,
      ambientTempC: weatherState.ambientTempC,
      didStrikeLightning,
      lightningIntensity,
    };
  };

  const dispose = () => {
    rainGeo.dispose();
    rainMat.dispose();
    snowGeo.dispose();
    snowMat.dispose();
    ambientGeo.dispose();
    ambientMat.dispose();
    cloudPuffGeo.dispose();
    cloudMat.dispose();
    puddleGeo.dispose();
    puddleMat.dispose();
  };

  return {
    sunLight,
    hemiLight,
    skyColor,
    fog,
    weatherTimer: 0,
    update,
    dispose,
  };
}
