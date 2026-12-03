import {
  ForecastDay,
  RegionId,
  SeasonCalendarState,
  SeasonId,
  WeatherSimulationState,
  WeatherType,
} from '../types/game';

export interface SeasonConfig {
  id: SeasonId;
  name: string;
  tagline: string;
  accentHex: string;
  dayMinTempC: number;
  dayMaxTempC: number;
  sunriseHour: number;
  sunsetHour: number;
  cropGrowthMult: number;
  soilEvapMult: number;
  groundTintHex: number;
  grassTintHex: number;
  pineLeafHex: number;
  broadLeafHex: number;
  waterTintHex: number;
  skyWarmthHex: number;
  weatherWeights: Partial<Record<WeatherType, number>>;
}

export const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_CONFIGS: Record<SeasonId, SeasonConfig> = {
  spring: {
    id: 'spring',
    name: 'Spring',
    tagline: 'Fresh blossoms, gentle showers, and rapid sprout growth',
    accentHex: '#34D399',
    dayMinTempC: 11,
    dayMaxTempC: 21,
    sunriseHour: 5.5,
    sunsetHour: 19.2,
    cropGrowthMult: 1.25,
    soilEvapMult: 0.85,
    groundTintHex: 0xc2e6c0,
    grassTintHex: 0x57a65c,
    pineLeafHex: 0x2f7553,
    broadLeafHex: 0x4ca96e,
    waterTintHex: 0x14b8d4,
    skyWarmthHex: 0xa7d7f5,
    weatherWeights: {
      clear: 16,
      sunny: 18,
      cloudy: 20,
      light_rain: 26,
      heavy_rain: 8,
      thunderstorm: 4,
      fog: 5,
      windy: 3,
    },
  },
  summer: {
    id: 'summer',
    name: 'Summer',
    tagline: 'Bright high sun, long days, dry spells, and afternoon storms',
    accentHex: '#F59E0B',
    dayMinTempC: 19,
    dayMaxTempC: 32,
    sunriseHour: 5.0,
    sunsetHour: 20.4,
    cropGrowthMult: 1.15,
    soilEvapMult: 1.45,
    groundTintHex: 0xd9d49d,
    grassTintHex: 0x6c9c46,
    pineLeafHex: 0x296846,
    broadLeafHex: 0x3f8f4e,
    waterTintHex: 0x0ea5e9,
    skyWarmthHex: 0x87c6f2,
    weatherWeights: {
      sunny: 38,
      clear: 24,
      cloudy: 12,
      windy: 8,
      light_rain: 7,
      heavy_rain: 4,
      thunderstorm: 6,
      fog: 1,
    },
  },
  autumn: {
    id: 'autumn',
    name: 'Autumn',
    tagline: 'Amber foliage, falling leaves, crisp winds, and harvest skies',
    accentHex: '#F97316',
    dayMinTempC: 7,
    dayMaxTempC: 17,
    sunriseHour: 6.2,
    sunsetHour: 18.0,
    cropGrowthMult: 1.0,
    soilEvapMult: 0.75,
    groundTintHex: 0xd4b68c,
    grassTintHex: 0x9b843e,
    pineLeafHex: 0x2d6247,
    broadLeafHex: 0xd97724,
    waterTintHex: 0x1d7ea8,
    skyWarmthHex: 0x9ab3cb,
    weatherWeights: {
      clear: 18,
      sunny: 12,
      cloudy: 24,
      windy: 18,
      fog: 12,
      light_rain: 11,
      heavy_rain: 3,
      frost: 2,
    },
  },
  winter: {
    id: 'winter',
    name: 'Winter',
    tagline: 'Crisp frost, mountain & valley snow, and quiet short days',
    accentHex: '#60A5FA',
    dayMinTempC: -5,
    dayMaxTempC: 4,
    sunriseHour: 7.2,
    sunsetHour: 16.8,
    cropGrowthMult: 0.45,
    soilEvapMult: 0.35,
    groundTintHex: 0xdce6f2,
    grassTintHex: 0x90a3ad,
    pineLeafHex: 0x244f48,
    broadLeafHex: 0x7c8691,
    waterTintHex: 0x3b7ea1,
    skyWarmthHex: 0xaac0d6,
    weatherWeights: {
      cloudy: 22,
      clear: 18,
      frost: 22,
      snow: 24,
      windy: 8,
      fog: 6,
    },
  },
};

export interface WeatherMeta {
  id: WeatherType;
  label: string;
  shortLabel: string;
  rainTarget: number; // 0..1
  windTarget: number; // 0..1
  cloudTarget: number; // 0..1
  visibilityKm: number;
  tempOffsetC: number;
  rainChance: number; // 0..100
  isWet: boolean;
  isHarsh: boolean;
}

export const WEATHER_META: Record<WeatherType, WeatherMeta> = {
  clear: {
    id: 'clear',
    label: 'Clear Skies',
    shortLabel: 'Clear',
    rainTarget: 0,
    windTarget: 0.16,
    cloudTarget: 0.12,
    visibilityKm: 18,
    tempOffsetC: 0.5,
    rainChance: 5,
    isWet: false,
    isHarsh: false,
  },
  sunny: {
    id: 'sunny',
    label: 'Bright Sun',
    shortLabel: 'Sunny',
    rainTarget: 0,
    windTarget: 0.14,
    cloudTarget: 0.06,
    visibilityKm: 18,
    tempOffsetC: 3.5,
    rainChance: 0,
    isWet: false,
    isHarsh: false,
  },
  cloudy: {
    id: 'cloudy',
    label: 'Overcast',
    shortLabel: 'Cloudy',
    rainTarget: 0,
    windTarget: 0.32,
    cloudTarget: 0.72,
    visibilityKm: 11,
    tempOffsetC: -1.8,
    rainChance: 28,
    isWet: false,
    isHarsh: false,
  },
  light_rain: {
    id: 'light_rain',
    label: 'Light Rain',
    shortLabel: 'Drizzle',
    rainTarget: 0.45,
    windTarget: 0.38,
    cloudTarget: 0.85,
    visibilityKm: 7.5,
    tempOffsetC: -3.2,
    rainChance: 82,
    isWet: true,
    isHarsh: false,
  },
  heavy_rain: {
    id: 'heavy_rain',
    label: 'Heavy Rain',
    shortLabel: 'Downpour',
    rainTarget: 0.85,
    windTarget: 0.62,
    cloudTarget: 0.96,
    visibilityKm: 4.2,
    tempOffsetC: -5.0,
    rainChance: 96,
    isWet: true,
    isHarsh: true,
  },
  thunderstorm: {
    id: 'thunderstorm',
    label: 'Thunderstorm',
    shortLabel: 'Storm',
    rainTarget: 1.0,
    windTarget: 0.88,
    cloudTarget: 1.0,
    visibilityKm: 2.6,
    tempOffsetC: -6.2,
    rainChance: 100,
    isWet: true,
    isHarsh: true,
  },
  fog: {
    id: 'fog',
    label: 'Dense Mist',
    shortLabel: 'Fog',
    rainTarget: 0,
    windTarget: 0.12,
    cloudTarget: 0.62,
    visibilityKm: 1.4,
    tempOffsetC: -2.4,
    rainChance: 20,
    isWet: false,
    isHarsh: false,
  },
  windy: {
    id: 'windy',
    label: 'Gusty Winds',
    shortLabel: 'Windy',
    rainTarget: 0,
    windTarget: 0.82,
    cloudTarget: 0.45,
    visibilityKm: 13,
    tempOffsetC: -2.5,
    rainChance: 15,
    isWet: false,
    isHarsh: false,
  },
  frost: {
    id: 'frost',
    label: 'Biting Frost',
    shortLabel: 'Frost',
    rainTarget: 0,
    windTarget: 0.3,
    cloudTarget: 0.34,
    visibilityKm: 12,
    tempOffsetC: -6.5,
    rainChance: 10,
    isWet: false,
    isHarsh: true,
  },
  snow: {
    id: 'snow',
    label: 'Snowfall',
    shortLabel: 'Snow',
    rainTarget: 0,
    windTarget: 0.46,
    cloudTarget: 0.88,
    visibilityKm: 3.4,
    tempOffsetC: -7.5,
    rainChance: 15,
    isWet: false,
    isHarsh: true,
  },
};

export function normalizeLegacyWeather(w: unknown): WeatherType {
  if (w === 'rain') return 'light_rain';
  if (typeof w === 'string' && w in WEATHER_META) {
    return w as WeatherType;
  }
  return 'clear';
}

function seededUnit(seed: number): number {
  const s = Math.sin(seed * 91.3458 + 17.13) * 47453.5453;
  return s - Math.floor(s);
}

export function pickWeatherForSeed(season: SeasonId, seed: number): WeatherType {
  const weights = SEASON_CONFIGS[season].weatherWeights;
  const entries = Object.entries(weights) as [WeatherType, number][];
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = seededUnit(seed) * total;
  for (const [type, w] of entries) {
    roll -= w;
    if (roll <= 0) return type;
  }
  return entries[0]?.[0] ?? 'clear';
}

export function computeSeasonFromTotalDay(
  totalDay: number,
  daysPerSeason: number,
): SeasonCalendarState {
  const clampedDays = Math.max(4, Math.min(12, Math.round(daysPerSeason)));
  const zeroBased = Math.max(0, totalDay - 1);
  const seasonLength = clampedDays;
  const totalSeasonsElapsed = Math.floor(zeroBased / seasonLength);
  const year = Math.floor(totalSeasonsElapsed / 4) + 1;
  const seasonIndex = totalSeasonsElapsed % 4;
  const season = SEASON_ORDER[seasonIndex];
  const dayOfSeason = (zeroBased % seasonLength) + 1;
  const seasonStartDay = totalSeasonsElapsed * seasonLength + 1;

  return {
    season,
    dayOfSeason,
    year,
    daysPerSeason: seasonLength,
    seasonStartDay,
  };
}

export function computeAmbientTempC(
  season: SeasonId,
  weather: WeatherType,
  worldTime: number,
  altitudeY = 1.5,
): number {
  const cfg = SEASON_CONFIGS[season];
  // Diurnal curve peaks around 14:30, coolest around 04:30
  const phase = ((worldTime - 5) / 24) * Math.PI * 2;
  const diurnal01 = Math.max(0, Math.min(1, 0.5 - 0.5 * Math.cos(phase)));
  const base = cfg.dayMinTempC + (cfg.dayMaxTempC - cfg.dayMinTempC) * diurnal01;
  const weatherOffset = WEATHER_META[weather].tempOffsetC;
  const altitudeDrop = Math.max(0, altitudeY - 3) * 0.45;
  return Math.round((base + weatherOffset - altitudeDrop) * 10) / 10;
}

export function generateForecast(
  seasonState: SeasonCalendarState,
  currentDayCount: number,
  currentWeather: WeatherType,
  horizon = 7,
): ForecastDay[] {
  const days: ForecastDay[] = [];
  for (let i = 0; i < horizon; i++) {
    const absDay = currentDayCount + i;
    const cal = computeSeasonFromTotalDay(absDay, seasonState.daysPerSeason);
    const weather = i === 0 ? currentWeather : pickWeatherForSeed(cal.season, absDay * 7.31 + cal.year * 19);
    const cfg = SEASON_CONFIGS[cal.season];
    const meta = WEATHER_META[weather];
    const variance = (seededUnit(absDay * 3.17) - 0.5) * 3.2;
    const highTempC = Math.round(cfg.dayMaxTempC + meta.tempOffsetC + variance);
    const lowTempC = Math.round(cfg.dayMinTempC + meta.tempOffsetC * 0.6 + variance * 0.6);
    const windKmh = Math.round(
      Math.max(4, meta.windTarget * 42 + (seededUnit(absDay * 11.7) - 0.5) * 10),
    );
    days.push({
      dayOffset: i,
      dayCount: absDay,
      dayOfSeason: cal.dayOfSeason,
      season: cal.season,
      weather,
      highTempC,
      lowTempC,
      rainChance: meta.rainChance,
      windKmh,
    });
  }
  return days;
}

export function createInitialSeasonState(daysPerSeason = 7): SeasonCalendarState {
  return computeSeasonFromTotalDay(1, daysPerSeason);
}

export function createInitialWeatherState(
  seasonState: SeasonCalendarState,
  dayCount = 1,
  initialWeather: WeatherType = 'sunny',
): WeatherSimulationState {
  const norm = normalizeLegacyWeather(initialWeather);
  const meta = WEATHER_META[norm];
  return {
    current: norm,
    target: norm,
    transitionProgress: 1,
    transitionDurationSec: 28,
    patternTimerSec: 165,
    rainIntensity: meta.rainTarget,
    windStrength: meta.windTarget,
    cloudCoverage: meta.cloudTarget,
    visibilityKm: meta.visibilityKm,
    ambientTempC: computeAmbientTempC(seasonState.season, norm, 9.0, 1.5),
    wetGroundFactor: meta.isWet ? 0.85 : 0,
    lightningCooldownSec: 5,
    forecast: generateForecast(seasonState, dayCount, norm, 7),
  };
}

/**
 * Regional microclimate override:
 * - High peaks & Misty Mountains shift rain/cold overcast into snow or frost
 * - Crystal Lake gets gentle dawn mist between 05:00 and 07:30
 */
export function getRegionalEffectiveWeather(
  baseWeather: WeatherType,
  season: SeasonId,
  regionId: RegionId,
  playerPosY: number,
  worldTime: number,
): WeatherType {
  if (regionId === 'misty_mountains' || playerPosY >= 9.5) {
    if (season === 'winter') {
      if (baseWeather === 'light_rain' || baseWeather === 'heavy_rain' || baseWeather === 'cloudy') {
        return 'snow';
      }
      if (baseWeather === 'clear') return 'frost';
    } else if (season === 'autumn' && playerPosY >= 10.5) {
      if (baseWeather === 'light_rain' || baseWeather === 'heavy_rain') return 'snow';
    }
  }
  if (
    regionId === 'crystal_lake' &&
    worldTime >= 5.0 &&
    worldTime <= 7.5 &&
    (baseWeather === 'clear' || baseWeather === 'cloudy')
  ) {
    return 'fog';
  }
  return baseWeather;
}

export function stepWeatherSimulation(
  state: WeatherSimulationState,
  seasonState: SeasonCalendarState,
  dayCount: number,
  worldTime: number,
  regionId: RegionId,
  playerPosY: number,
  dt: number,
): {
  next: WeatherSimulationState;
  effectiveWeather: WeatherType;
  weatherChanged: boolean;
} {
  let weatherChanged = false;
  let current = state.current;
  let target = state.target;
  let transitionProgress = state.transitionProgress;
  let patternTimerSec = state.patternTimerSec - dt;

  if (transitionProgress < 1) {
    const dur = Math.max(12, state.transitionDurationSec || 28);
    transitionProgress = Math.min(1, transitionProgress + dt / dur);
    if (transitionProgress >= 1) {
      current = target;
      weatherChanged = true;
    }
  } else if (patternTimerSec <= 0) {
    // Choose next intra-day weather pattern biased toward forecast & season
    const seed = dayCount * 31.7 + Math.floor(worldTime * 10) * 1.93;
    const tomorrowBias = state.forecast[1]?.weather;
    let nextTarget = pickWeatherForSeed(seasonState.season, seed);
    if (tomorrowBias && seededUnit(seed + 4.1) < 0.38) {
      nextTarget = tomorrowBias;
    }
    if (nextTarget !== current) {
      target = nextTarget;
      transitionProgress = 0;
    }
    patternTimerSec = 140 + seededUnit(seed + 9.7) * 110;
  }

  const effectiveWeather = getRegionalEffectiveWeather(
    transitionProgress > 0.55 ? target : current,
    seasonState.season,
    regionId,
    playerPosY,
    worldTime,
  );

  const curMeta = WEATHER_META[current];
  const tgtMeta = WEATHER_META[effectiveWeather];
  const blend = transitionProgress;

  const targetRain = curMeta.rainTarget + (tgtMeta.rainTarget - curMeta.rainTarget) * blend;
  const targetWind = curMeta.windTarget + (tgtMeta.windTarget - curMeta.windTarget) * blend;
  const targetCloud = curMeta.cloudTarget + (tgtMeta.cloudTarget - curMeta.cloudTarget) * blend;
  const targetVis = curMeta.visibilityKm + (tgtMeta.visibilityKm - curMeta.visibilityKm) * blend;

  const dampRate = Math.min(1, dt * 0.45);
  const rainIntensity = state.rainIntensity + (targetRain - state.rainIntensity) * dampRate;
  const windStrength = state.windStrength + (targetWind - state.windStrength) * dampRate;
  const cloudCoverage = state.cloudCoverage + (targetCloud - state.cloudCoverage) * dampRate;
  const visibilityKm = state.visibilityKm + (targetVis - state.visibilityKm) * dampRate;

  // Wet ground accumulates quickly in rain and dries gradually in sun/wind
  const dryingRate =
    (effectiveWeather === 'sunny' ? 0.045 : 0.018) * (0.7 + windStrength * 0.8);
  const wetGroundFactor =
    rainIntensity > 0.12
      ? Math.min(1, state.wetGroundFactor + dt * (0.04 + rainIntensity * 0.08))
      : Math.max(0, state.wetGroundFactor - dt * dryingRate);

  const ambientTempC = computeAmbientTempC(
    seasonState.season,
    effectiveWeather,
    worldTime,
    playerPosY,
  );

  const lightningCooldownSec =
    effectiveWeather === 'thunderstorm'
      ? Math.max(0, state.lightningCooldownSec - dt)
      : 6;

  return {
    next: {
      ...state,
      current,
      target,
      transitionProgress,
      patternTimerSec,
      rainIntensity,
      windStrength,
      cloudCoverage,
      visibilityKm,
      ambientTempC,
      wetGroundFactor,
      lightningCooldownSec,
    },
    effectiveWeather,
    weatherChanged,
  };
}

export function applyDayRolloverWeather(
  weatherState: WeatherSimulationState,
  prevDayCount: number,
  newDayCount: number,
  daysPerSeason: number,
): {
  seasonState: SeasonCalendarState;
  weatherState: WeatherSimulationState;
  seasonChanged: boolean;
} {
  const prevCal = computeSeasonFromTotalDay(prevDayCount, daysPerSeason);
  const newCal = computeSeasonFromTotalDay(newDayCount, daysPerSeason);
  const seasonChanged = prevCal.season !== newCal.season || prevCal.year !== newCal.year;

  const nextWeather = pickWeatherForSeed(
    newCal.season,
    newDayCount * 7.31 + newCal.year * 19,
  );
  const forecast = generateForecast(newCal, newDayCount, nextWeather, 7);
  const meta = WEATHER_META[nextWeather];

  return {
    seasonState: newCal,
    seasonChanged,
    weatherState: {
      ...weatherState,
      current: nextWeather,
      target: nextWeather,
      transitionProgress: 1,
      patternTimerSec: 165,
      rainIntensity: meta.rainTarget,
      windStrength: meta.windTarget,
      cloudCoverage: meta.cloudTarget,
      visibilityKm: meta.visibilityKm,
      ambientTempC: computeAmbientTempC(newCal.season, nextWeather, 7.0, 1.5),
      wetGroundFactor: meta.isWet ? 0.75 : Math.max(0, weatherState.wetGroundFactor - 0.35),
      forecast,
    },
  };
}
