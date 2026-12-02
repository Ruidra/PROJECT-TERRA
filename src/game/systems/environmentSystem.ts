import * as THREE from 'three';
import { GraphicsPreset, WeatherType } from '../types/game';

export interface EnvironmentRig {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rainPoints: THREE.Points;
  rainPositions: Float32Array;
  skyColor: THREE.Color;
  fog: THREE.FogExp2;
  weatherTimer: number;
  update: (
    dt: number,
    worldTime: number,
    weather: WeatherType,
    playerPos: THREE.Vector3,
    preset: GraphicsPreset,
  ) => { periodLabel: string; ambientTempC: number };
}

const C_MORNING = new THREE.Color(0xdbeafe).lerp(new THREE.Color(0xfde68a), 0.35);
const C_AFTERNOON = new THREE.Color(0x9ecae8);
const C_EVENING = new THREE.Color(0xd97757);
const C_NIGHT = new THREE.Color(0x0b1528);
const C_CLOUDY = new THREE.Color(0x7c8b99);
const C_RAIN = new THREE.Color(0x4b5c6b);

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

  // Pooled rain particle system
  const maxDrops = 900;
  const rainPositions = new Float32Array(maxDrops * 3);
  for (let i = 0; i < maxDrops; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 44;
    rainPositions[i * 3 + 1] = Math.random() * 22;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xcbe7ff,
    size: 0.16,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  rainPoints.frustumCulled = false;
  scene.add(rainPoints);

  const tmpSunColor = new THREE.Color();

  const update = (
    dt: number,
    worldTime: number,
    weather: WeatherType,
    playerPos: THREE.Vector3,
    preset: GraphicsPreset,
  ) => {
    // Sun arc from 6:00 (sunrise) to 18:00 (sunset)
    const sunAngle = ((worldTime - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle) * 75;
    const sunX = Math.cos(sunAngle) * 75;
    sunLight.position.set(playerPos.x + sunX, Math.max(10, sunY), playerPos.z + 32);
    sunLight.target.position.copy(playerPos);

    let periodLabel = 'Afternoon';
    let baseTemp = 22;

    if (worldTime >= 5.5 && worldTime < 9.5) {
      periodLabel = 'Morning';
      const t = (worldTime - 5.5) / 4;
      skyColor.copy(C_NIGHT).lerp(C_MORNING, Math.min(1, t * 1.4));
      tmpSunColor.setHex(0xffd7a8);
      sunLight.intensity = 0.5 + t * 0.9;
      hemiLight.intensity = 0.45 + t * 0.3;
      baseTemp = 17 + t * 4;
    } else if (worldTime >= 9.5 && worldTime < 16.5) {
      periodLabel = 'Afternoon';
      skyColor.copy(C_AFTERNOON);
      tmpSunColor.setHex(0xfff6e5);
      sunLight.intensity = 1.5;
      hemiLight.intensity = 0.78;
      baseTemp = 24;
    } else if (worldTime >= 16.5 && worldTime < 20.0) {
      periodLabel = 'Evening';
      const t = (worldTime - 16.5) / 3.5;
      skyColor.copy(C_AFTERNOON).lerp(C_EVENING, Math.min(1, t * 1.2));
      if (t > 0.65) skyColor.lerp(C_NIGHT, (t - 0.65) / 0.35);
      tmpSunColor.setHex(0xff9e5e);
      sunLight.intensity = Math.max(0.25, 1.4 * (1 - t * 0.85));
      hemiLight.intensity = 0.6 - t * 0.25;
      baseTemp = 19 - t * 5;
    } else {
      periodLabel = 'Night';
      skyColor.copy(C_NIGHT);
      tmpSunColor.setHex(0x8bb8ff);
      sunLight.intensity = 0.32; // Moonlight
      hemiLight.intensity = 0.28;
      baseTemp = 12;
    }

    // Weather adjustments
    let targetFogDensity = 0.0068;
    if (weather === 'cloudy') {
      skyColor.lerp(C_CLOUDY, 0.48);
      sunLight.intensity *= 0.68;
      targetFogDensity = 0.011;
      baseTemp -= 2;
    } else if (weather === 'rain') {
      skyColor.lerp(C_RAIN, 0.65);
      sunLight.intensity *= 0.48;
      targetFogDensity = 0.015;
      baseTemp -= 4;
    } else if (weather === 'fog') {
      skyColor.lerp(C_CLOUDY, 0.62);
      sunLight.intensity *= 0.58;
      targetFogDensity = 0.025;
      baseTemp -= 3;
    }

    sunLight.color.copy(tmpSunColor);
    fog.color.copy(skyColor);
    fog.density = THREE.MathUtils.damp(fog.density, targetFogDensity, 2.5, dt);

    // Rain particle update scaled by preset
    if (weather === 'rain' && preset !== 'low') {
      rainPoints.visible = true;
      rainPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      const activeCount = preset === 'high' ? maxDrops : 420;
      rainGeo.setDrawRange(0, activeCount);
      for (let i = 0; i < activeCount; i++) {
        rainPositions[i * 3 + 1] -= dt * 22;
        if (rainPositions[i * 3 + 1] < -1) {
          rainPositions[i * 3 + 1] = 20;
        }
      }
      (rainGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      rainPoints.visible = false;
    }

    return { periodLabel, ambientTempC: baseTemp };
  };

  return {
    sunLight,
    hemiLight,
    rainPoints,
    rainPositions,
    skyColor,
    fog,
    weatherTimer: 0,
    update,
  };
}
