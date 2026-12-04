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
    isInsideHouse?: boolean,
  ) => EnvironmentUpdateResult;
  dispose: () => void;
}

const C_MORNING = new THREE.Color(0xd2e4f7).lerp(new THREE.Color(0xf6da93), 0.32);
const C_AFTERNOON = new THREE.Color(0x88b9dc);
const C_EVENING = new THREE.Color(0xd97757);
const C_NIGHT = new THREE.Color(0x0b1528);
const C_CLOUDY = new THREE.Color(0x6e7d8c);
const C_RAIN = new THREE.Color(0x455666);
const C_STORM = new THREE.Color(0x243040);
const C_SNOW = new THREE.Color(0xbfcedb);
const C_FOG = new THREE.Color(0xaab8c4);

export function createEnvironmentRig(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
): EnvironmentRig {
  const skyColor = new THREE.Color(0x88b9dc);
  scene.background = skyColor;
  const fog = new THREE.FogExp2(0x88b9dc, 0.0085);
  scene.fog = fog;

  // 0. Atmospheric Gradient Sky Dome (Zenith -> Horizon -> Sun Mie Halo + Moon)
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color(0x21589c) },
    uHorizonColor: { value: new THREE.Color(0x88b9dc) },
    uGroundColor: { value: new THREE.Color(0x455e50) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
    uSunColor: { value: new THREE.Color(0xffeacc) },
    uSunStrength: { value: 1.0 },
    uMoonDir: { value: new THREE.Vector3(-0.4, 0.5, -0.3).normalize() },
    uMoonStrength: { value: 0.0 },
  };
  const skyGeo = new THREE.SphereGeometry(285, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunStrength;
      uniform vec3 uMoonDir;
      uniform float uMoonStrength;
      varying vec3 vWorldDir;
      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.55));
        if (dir.y < 0.0) {
          col = mix(uHorizonColor, uGroundColor, clamp(-dir.y * 4.0, 0.0, 1.0));
        }
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunGlow = pow(sunDot, 10.0) * 0.24 + pow(sunDot, 96.0) * 0.42;
        float sunDisc = smoothstep(0.9968, 0.9991, sunDot) * 1.25;
        col += uSunColor * (sunGlow + sunDisc) * uSunStrength;

        float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
        float moonHalo = pow(moonDot, 42.0) * 0.22;
        float moonDisc = smoothstep(0.9978, 0.9993, moonDot) * 1.1;
        col += vec3(0.78, 0.87, 1.0) * (moonHalo + moonDisc) * uMoonStrength;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  // 0b. Night Sky Starfield
  const starCount = 320;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.14 + Math.random() * 0.86); // Upper sky dome only
    const r = 250;
    starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPositions[i * 3 + 1] = Math.cos(phi) * r;
    starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 1.5,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  starField.frustumCulled = false;
  starField.renderOrder = -9;
  starField.visible = false;
  scene.add(starField);

  const hemiLight = new THREE.HemisphereLight(0xb0d8f2, 0x354330, 0.5);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffeccb, 1.15);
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

  // 1b. Dynamic Rain Splash Ripples (Instanced expanding ground/water rings)
  const maxRipples = 160;
  const rippleGeo = new THREE.RingGeometry(0.11, 0.165, 12);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleMesh = new THREE.InstancedMesh(rippleGeo, rippleMat, maxRipples);
  rippleMesh.frustumCulled = false;
  rippleMesh.visible = false;
  const rippleState: { x: number; z: number; phase: number; speed: number }[] = [];
  for (let i = 0; i < maxRipples; i++) {
    rippleState.push({
      x: (Math.random() - 0.5) * 32,
      z: (Math.random() - 0.5) * 32,
      phase: Math.random(),
      speed: 1.5 + Math.random() * 1.1,
    });
  }
  scene.add(rippleMesh);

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

  // 3. Seasonal Floating Ambient Particles & Night Fireflies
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
    size: 0.24,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
  ambientPoints.frustumCulled = false;
  scene.add(ambientPoints);

  // 3b. 3D Tumbling Falling Leaves & Spring Petals (InstancedMesh synced to season & wind)
  const maxLeaves = 160;
  const leafGeo = new THREE.PlaneGeometry(0.18, 0.11);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const leafInstanced = new THREE.InstancedMesh(leafGeo, leafMat, maxLeaves);
  leafInstanced.frustumCulled = false;
  leafInstanced.visible = false;
  const leafStates: {
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rz: number;
    phase: number;
    spin: number;
  }[] = [];
  const tmpLeafColor = new THREE.Color();
  for (let i = 0; i < maxLeaves; i++) {
    leafStates.push({
      x: (Math.random() - 0.5) * 34,
      y: 0.6 + Math.random() * 11,
      z: (Math.random() - 0.5) * 34,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
      spin: 1.6 + Math.random() * 2.2,
    });
    tmpLeafColor.setHex(0xea580c);
    leafInstanced.setColorAt(i, tmpLeafColor);
  }
  if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
  scene.add(leafInstanced);

  // 3c. Low-lying Atmospheric Valley Mist Wisps (Fog / Storm / Dawn)
  const maxMist = 90;
  const mistPos = new Float32Array(maxMist * 3);
  const mistPhase = new Float32Array(maxMist);
  for (let i = 0; i < maxMist; i++) {
    mistPos[i * 3] = (Math.random() - 0.5) * 44;
    mistPos[i * 3 + 1] = 0.5 + Math.random() * 2.6;
    mistPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    mistPhase[i] = Math.random() * Math.PI * 2;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistMat = new THREE.PointsMaterial({
    color: 0xdbeafe,
    size: 1.65,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  mistPoints.visible = false;
  mistPoints.frustumCulled = false;
  scene.add(mistPoints);

  // 4. Drifting 3D Cloud Deck
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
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
  const tmpZenithDay = new THREE.Color(0x215aa0);
  const tmpZenithSunset = new THREE.Color(0x3a3269);
  const tmpZenithNight = new THREE.Color(0x040914);
  const tmpZenithOvercast = new THREE.Color(0x3a4754);
  const tmpSunDir = new THREE.Vector3();
  const tmpDummy = new THREE.Object3D();
  let lastLeafPaletteMode: 'autumn' | 'spring' | 'summer' | null = null;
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
    isInsideHouse = false,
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
      tmpSunColor.setHex(0xffd29e);
      sunLight.intensity = 0.38 + Math.min(1, t) * 0.72;
      hemiLight.intensity = 0.34 + Math.min(1, t) * 0.2;
    } else if (worldTime >= sunrise + 3.2 && worldTime < sunset - 2.6) {
      periodLabel = 'Afternoon';
      tmpSeasonSky.setHex(seasonCfg.skyWarmthHex);
      skyColor.copy(C_AFTERNOON).lerp(tmpSeasonSky, 0.52);
      tmpSunColor.setHex(season === 'summer' ? 0xfff5de : season === 'winter' ? 0xe6f0fa : 0xffeed6);
      sunLight.intensity = season === 'summer' ? 1.24 : season === 'winter' ? 0.96 : 1.12;
      hemiLight.intensity = season === 'winter' ? 0.48 : 0.54;
    } else if (worldTime >= sunset - 2.6 && worldTime < sunset + 1.0) {
      periodLabel = 'Evening';
      const t = (worldTime - (sunset - 2.6)) / 3.6;
      skyColor.copy(C_AFTERNOON).lerp(C_EVENING, Math.min(1, t * 1.25));
      if (t > 0.65) skyColor.lerp(C_NIGHT, (t - 0.65) / 0.35);
      tmpSunColor.setHex(0xff9e5e);
      sunLight.intensity = Math.max(0.24, 1.05 * (1 - t * 0.8));
      hemiLight.intensity = 0.48 - t * 0.22;
    } else {
      periodLabel = 'Night';
      skyColor.copy(C_NIGHT);
      tmpSunColor.setHex(0x8bb8ff);
      sunLight.intensity = 0.28;
      hemiLight.intensity = 0.24;
    }

    // Weather atmosphere blending
    let targetFogDensity = 0.0062;
    if (effectiveWeather === 'sunny') {
      sunLight.intensity *= 1.07;
      targetFogDensity = 0.0052;
    } else if (effectiveWeather === 'cloudy' || effectiveWeather === 'windy') {
      skyColor.lerp(C_CLOUDY, 0.42 + weatherState.cloudCoverage * 0.2);
      sunLight.intensity *= 0.72;
      targetFogDensity = 0.0095;
    } else if (effectiveWeather === 'light_rain') {
      skyColor.lerp(C_RAIN, 0.58);
      sunLight.intensity *= 0.54;
      targetFogDensity = 0.0135;
    } else if (effectiveWeather === 'heavy_rain') {
      skyColor.lerp(C_RAIN, 0.76);
      sunLight.intensity *= 0.4;
      targetFogDensity = 0.0185;
    } else if (effectiveWeather === 'thunderstorm') {
      skyColor.lerp(C_STORM, 0.82);
      sunLight.intensity *= 0.3;
      targetFogDensity = 0.022;
    } else if (effectiveWeather === 'fog') {
      skyColor.lerp(C_FOG, 0.7);
      sunLight.intensity *= 0.56;
      targetFogDensity = 0.028;
    } else if (effectiveWeather === 'frost') {
      skyColor.lerp(C_SNOW, 0.32);
      targetFogDensity = 0.01;
    } else if (effectiveWeather === 'snow') {
      skyColor.lerp(C_SNOW, 0.62);
      sunLight.intensity *= 0.64;
      targetFogDensity = 0.0185;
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
      lightningLight.intensity = lightningIntensity * 3.4;
      skyColor.lerp(C_SNOW, lightningIntensity * 0.4);
    } else {
      lightningLight.intensity = 0;
    }

    sunLight.color.copy(tmpSunColor);
    fog.color.copy(skyColor);
    fog.density = THREE.MathUtils.damp(fog.density, targetFogDensity, 2.2, dt);

    // Update Atmospheric Sky Dome & Starfield
    skyDome.position.copy(playerPos);
    skyUniforms.uHorizonColor.value.copy(skyColor);
    skyUniforms.uGroundColor.value.copy(skyColor).multiplyScalar(0.55);
    if (periodLabel === 'Night') {
      skyUniforms.uZenithColor.value.copy(tmpZenithNight);
    } else if (periodLabel === 'Evening') {
      skyUniforms.uZenithColor.value.copy(tmpZenithDay).lerp(tmpZenithSunset, 0.72);
    } else if (periodLabel === 'Morning') {
      skyUniforms.uZenithColor.value.copy(tmpZenithDay).lerp(skyColor, 0.25);
    } else {
      skyUniforms.uZenithColor.value.copy(tmpZenithDay);
    }
    if (weatherState.cloudCoverage > 0.35) {
      skyUniforms.uZenithColor.value.lerp(tmpZenithOvercast, Math.min(0.82, weatherState.cloudCoverage * 0.75));
    }

    tmpSunDir.set(sunX, isDaylight ? Math.max(-12, sunY) : -24, 32).normalize();
    skyUniforms.uSunDir.value.copy(tmpSunDir);
    skyUniforms.uSunColor.value.copy(tmpSunColor);
    const clearSkyFactor = Math.max(0.12, 1 - weatherState.cloudCoverage * 0.78);
    skyUniforms.uSunStrength.value = isDaylight ? clearSkyFactor : 0.0;

    skyUniforms.uMoonDir.value.set(-sunX * 0.75, 42, -30).normalize();
    const isDarkSky = periodLabel === 'Night' || worldTime > sunset - 0.6 || worldTime < sunrise + 0.5;
    const nightAlpha =
      periodLabel === 'Night'
        ? 1.0
        : worldTime > sunset - 0.6
          ? Math.min(1, (worldTime - (sunset - 0.6)) / 1.4)
          : Math.max(0, 1 - Math.max(0, worldTime - (sunrise - 0.5)) / 1.0);
    const starAlpha = isDarkSky ? nightAlpha * Math.max(0.08, 1 - weatherState.cloudCoverage * 0.88) : 0;
    skyUniforms.uMoonStrength.value = isDarkSky ? Math.max(0.15, nightAlpha * (1 - weatherState.cloudCoverage * 0.75)) : 0;

    starField.visible = starAlpha > 0.03 && preset !== 'low';
    if (starField.visible) {
      starField.position.copy(playerPos);
      starField.rotation.y = elapsed * 0.004;
      starMat.opacity = starAlpha * (0.78 + Math.sin(elapsed * 2.1) * 0.12);
    }

    // Drifting Cloud Deck
    cloudGroup.visible = preset !== 'low' || weatherState.cloudCoverage > 0.35;
    if (cloudGroup.visible) {
      cloudGroup.position.set(playerPos.x, 0, playerPos.z);
      const cloudAlpha = Math.max(0.14, Math.min(0.86, weatherState.cloudCoverage * 0.88));
      cloudMat.opacity = THREE.MathUtils.damp(cloudMat.opacity, cloudAlpha, 2.0, dt);
      tmpCloudColor.setHex(
        effectiveWeather === 'thunderstorm'
          ? 0x475569
          : effectiveWeather === 'heavy_rain' || effectiveWeather === 'light_rain'
            ? 0x8a99ad
            : periodLabel === 'Evening'
              ? 0xf4a261
              : periodLabel === 'Night'
                ? 0x334155
                : 0xeff4f9,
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
      const puddleCap = preset === 'ultra' ? 0.82 : 0.72;
      puddleMat.opacity = Math.min(puddleCap, weatherState.wetGroundFactor * 0.8);
    } else {
      puddleGroup.visible = false;
    }

    // Rain Streak Particles + Ground/Water Splash Ripples (synced outdoors)
    const rainActive = weatherState.rainIntensity > 0.08 && effectiveWeather !== 'snow';
    if (rainActive && !isInsideHouse && preset !== 'low') {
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

      // Rain splash ripples expanding on terrain & lake surface
      rippleMesh.visible = true;
      const activeRipples = Math.max(
        24,
        Math.floor(
          (preset === 'ultra' ? maxRipples : preset === 'high' ? 115 : 65) *
            weatherState.rainIntensity,
        ),
      );
      rippleMesh.count = activeRipples;
      rippleMat.opacity = 0.22 + weatherState.rainIntensity * 0.3;
      for (let i = 0; i < activeRipples; i++) {
        const st = rippleState[i];
        st.phase += dt * st.speed;
        if (st.phase >= 1) {
          st.phase = st.phase % 1;
          st.x = playerPos.x + (Math.random() - 0.5) * 32;
          st.z = playerPos.z + (Math.random() - 0.5) * 32;
          // Keep ripples outside homestead interior floor
          if (st.x >= -3.1 && st.x <= 7.1 && st.z >= 3.7 && st.z <= 12.3) {
            st.z = 13.6 + Math.random() * 4;
          }
        }
        const gy = Math.max(-1.17, groundHeightAt(st.x, st.z) + 0.035);
        const sc = 0.35 + st.phase * 2.1 * (1 - st.phase * 0.15);
        tmpDummy.position.set(st.x, gy, st.z);
        tmpDummy.rotation.set(0, 0, 0);
        tmpDummy.scale.set(sc, 1, sc);
        tmpDummy.updateMatrix();
        rippleMesh.setMatrixAt(i, tmpDummy.matrix);
      }
      rippleMesh.instanceMatrix.needsUpdate = true;
    } else {
      rainLines.visible = false;
      rippleMesh.visible = false;
    }

    // Snow Flakes
    if (effectiveWeather === 'snow' && !isInsideHouse && preset !== 'low') {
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

    // Seasonal Floating Ambient Particles & Warm Night Fireflies
    const showAmbient = !rainActive && effectiveWeather !== 'snow' && !isInsideHouse && preset !== 'low';
    const showFireflies =
      showAmbient &&
      (worldTime >= 19.3 || worldTime < 5.2) &&
      season !== 'winter';
    if (showAmbient) {
      ambientPoints.visible = true;
      ambientPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      const count = preset === 'ultra' ? maxAmbient : preset === 'high' ? 125 : 80;
      ambientGeo.setDrawRange(0, count);

      if (showFireflies) {
        ambientMat.color.setHex(0xd9f99d);
        ambientMat.size = 0.24;
        ambientMat.opacity = 0.58 + Math.sin(elapsed * 3.8) * 0.26;
      } else if (season === 'autumn') {
        ambientMat.color.setHex(0xea580c);
        ambientMat.size = 0.22;
        ambientMat.opacity = 0.75;
      } else if (season === 'spring') {
        ambientMat.color.setHex(0xf9a8d4);
        ambientMat.size = 0.2;
        ambientMat.opacity = 0.72;
      } else if (season === 'summer') {
        ambientMat.color.setHex(0xfde047);
        ambientMat.size = 0.15;
        ambientMat.opacity = 0.55;
      } else {
        ambientMat.color.setHex(0xbae6fd);
        ambientMat.size = 0.16;
        ambientMat.opacity = 0.65;
      }

      const windDrift = showFireflies ? 0.18 : 0.5 + weatherState.windStrength * 3.2;
      for (let i = 0; i < count; i++) {
        const ph = ambientPhase[i];
        let ax =
          ambientPos[i * 3] +
          (windDrift * (season === 'autumn' && !showFireflies ? 1.1 : 0.45) +
            Math.sin(elapsed * (showFireflies ? 1.9 : 1.5) + ph) * (showFireflies ? 0.85 : 0.6)) *
            dt;
        let ay =
          ambientPos[i * 3 + 1] +
          (showFireflies
            ? Math.sin(elapsed * 2.5 + ph * 1.7) * 0.45 * dt
            : season === 'autumn'
              ? -1.25 * dt
              : season === 'spring'
                ? Math.sin(elapsed * 2.2 + ph) * 0.45 * dt - 0.35 * dt
                : Math.sin(elapsed * 1.2 + ph) * 0.3 * dt);
        let az =
          ambientPos[i * 3 + 2] +
          Math.cos(elapsed * (showFireflies ? 1.7 : 1.3) + ph) * (showFireflies ? 0.75 : 0.55) * dt;
        const maxY = showFireflies ? 4.4 : 12.5;
        if (ay < 0.25) ay = showFireflies ? 3.8 : 11.5;
        if (ay > maxY) ay = 0.8;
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

    // 3D Tumbling Falling Leaves & Spring Petals (synced with Season & Wind outdoors)
    const leafSeasonActive =
      !isInsideHouse &&
      preset !== 'low' &&
      !rainActive &&
      effectiveWeather !== 'snow' &&
      (season === 'autumn' ||
        season === 'spring' ||
        (season === 'summer' && (effectiveWeather === 'windy' || weatherState.windStrength > 0.38)));
    if (leafSeasonActive) {
      leafInstanced.visible = true;
      const paletteMode: 'autumn' | 'spring' | 'summer' =
        season === 'autumn' ? 'autumn' : season === 'spring' ? 'spring' : 'summer';
      if (paletteMode !== lastLeafPaletteMode) {
        lastLeafPaletteMode = paletteMode;
        const palette =
          paletteMode === 'autumn'
            ? [0xd97706, 0xea580c, 0xb45309, 0xca8a04, 0xdc2626]
            : paletteMode === 'spring'
              ? [0xf9a8d4, 0xfbcfe8, 0xfef3c7, 0xf472b6]
              : [0x4ade80, 0x22c55e, 0x86efac];
        for (let i = 0; i < maxLeaves; i++) {
          tmpLeafColor.setHex(palette[i % palette.length]);
          leafInstanced.setColorAt(i, tmpLeafColor);
        }
        if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
      }

      const windBoost = 0.65 + weatherState.windStrength * 4.4;
      const activeLeaves = Math.min(
        maxLeaves,
        Math.floor(
          (preset === 'ultra' ? maxLeaves : preset === 'high' ? 110 : 65) *
            (season === 'autumn' ? 1 : season === 'spring' ? 0.72 : 0.55),
        ),
      );
      leafInstanced.count = activeLeaves;
      for (let i = 0; i < activeLeaves; i++) {
        const lf = leafStates[i];
        lf.x += (windBoost * 0.85 + Math.sin(elapsed * 1.7 + lf.phase) * 0.9) * dt;
        lf.y -= (season === 'spring' ? 0.78 : 1.15) * dt;
        lf.z += (windBoost * 0.25 + Math.cos(elapsed * 1.4 + lf.phase) * 0.7) * dt;
        lf.rx += lf.spin * dt;
        lf.ry += lf.spin * 0.85 * dt;
        lf.rz += lf.spin * 0.65 * dt;

        if (lf.y < 0.15) {
          lf.y = 8.5 + Math.random() * 4.5;
          lf.x = (Math.random() - 0.5) * 32;
          lf.z = (Math.random() - 0.5) * 32;
        }
        if (lf.x > 17) lf.x -= 34;
        if (lf.x < -17) lf.x += 34;
        if (lf.z > 17) lf.z -= 34;
        if (lf.z < -17) lf.z += 34;

        const wx = playerPos.x + lf.x;
        const wz = playerPos.z + lf.z;
        const wy = Math.max(groundHeightAt(wx, wz) + 0.12, playerPos.y - 1.5 + lf.y);
        tmpDummy.position.set(wx, wy, wz);
        tmpDummy.rotation.set(lf.rx, lf.ry, lf.rz);
        tmpDummy.scale.setScalar(season === 'spring' ? 0.75 : 1.05);
        tmpDummy.updateMatrix();
        leafInstanced.setMatrixAt(i, tmpDummy.matrix);
      }
      leafInstanced.instanceMatrix.needsUpdate = true;
    } else {
      leafInstanced.visible = false;
    }

    // Low-lying Atmospheric Mist Wisps (Fog, Heavy Storm, or Dawn Valley Mist)
    const showMist =
      !isInsideHouse &&
      preset !== 'low' &&
      (effectiveWeather === 'fog' ||
        effectiveWeather === 'thunderstorm' ||
        effectiveWeather === 'heavy_rain' ||
        (worldTime >= 5.2 && worldTime <= 8.4));
    if (showMist) {
      mistPoints.visible = true;
      mistPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      const mistTargetAlpha =
        effectiveWeather === 'fog'
          ? 0.24
          : effectiveWeather === 'thunderstorm' || effectiveWeather === 'heavy_rain'
            ? 0.18
            : 0.12;
      mistMat.opacity = THREE.MathUtils.damp(mistMat.opacity, mistTargetAlpha, 2.5, dt);
      mistMat.color.copy(skyColor).lerp(C_FOG, 0.55);
      const mistCount = preset === 'ultra' ? maxMist : 55;
      mistGeo.setDrawRange(0, mistCount);
      const mistDrift = 0.6 + weatherState.windStrength * 3.6;
      for (let i = 0; i < mistCount; i++) {
        const ph = mistPhase[i];
        let mx = mistPos[i * 3] + mistDrift * dt;
        const mz = mistPos[i * 3 + 2] + Math.sin(elapsed * 0.4 + ph) * 0.4 * dt;
        if (mx > 22) mx = -22;
        mistPos[i * 3] = mx;
        mistPos[i * 3 + 2] = mz;
      }
      (mistGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      mistPoints.visible = false;
    }

    return {
      periodLabel,
      ambientTempC: weatherState.ambientTempC,
      didStrikeLightning,
      lightningIntensity,
    };
  };

  const dispose = () => {
    skyGeo.dispose();
    skyMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    rainGeo.dispose();
    rainMat.dispose();
    rippleGeo.dispose();
    rippleMat.dispose();
    snowGeo.dispose();
    snowMat.dispose();
    ambientGeo.dispose();
    ambientMat.dispose();
    leafGeo.dispose();
    leafMat.dispose();
    mistGeo.dispose();
    mistMat.dispose();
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
