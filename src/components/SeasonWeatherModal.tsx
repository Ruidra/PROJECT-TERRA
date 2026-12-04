import React, { useState } from 'react';
import {
  Calendar,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Droplets,
  Eye,
  Flower2,
  Leaf,
  ShieldCheck,
  Snowflake,
  Sprout,
  Sun,
  Thermometer,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { CROP_DEFINITIONS, CROP_LIST, isCropInSeason } from '../game/data/crops';
import { EngineHudSnapshot } from '../game/engine/TerraEngine';
import {
  SEASON_CONFIGS,
  SEASON_ORDER,
  WEATHER_META,
} from '../game/systems/weatherSystem';
import {
  GameSettings,
  GardenCropId,
  SeasonId,
  TerraSaveData,
  WeatherType,
} from '../game/types/game';
import { ItemIcon } from './ItemIcon';

type TabKind = 'forecast' | 'calendar' | 'garden';

interface Props {
  save: TerraSaveData;
  hud: EngineHudSnapshot;
  initialPlotId?: string | null;
  onClose: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onPlantCrop: (plotId: string, cropId: GardenCropId) => void;
  onWaterPlot: (plotId: string) => void;
  onHarvestPlot: (plotId: string) => void;
  onRepairPlot: (plotId: string) => void;
  onBuySeed: (cropId: GardenCropId, qty: number) => void;
  onSellHarvestedCrops: () => void;
}

export const SeasonWeatherModal: React.FC<Props> = ({
  save,
  hud,
  initialPlotId = null,
  onClose,
  onUpdateSettings,
  onPlantCrop,
  onWaterPlot,
  onHarvestPlot,
  onRepairPlot,
  onBuySeed,
  onSellHarvestedCrops,
}) => {
  const [tab, setTab] = useState<TabKind>(initialPlotId ? 'garden' : 'forecast');
  const [selectedSeeds, setSelectedSeeds] = useState<Record<string, GardenCropId>>({});

  const seasonState = save.seasonState;
  const seasonCfg = SEASON_CONFIGS[seasonState.season];
  const effectiveMeta = WEATHER_META[hud.effectiveWeather];
  const weatherState = save.weatherState;

  const getOwnedCount = (itemId: string) =>
    save.inventory.reduce((sum, s) => (s && s.itemId === itemId ? sum + s.quantity : sum), 0);

  const totalHarvestCreditValue = CROP_LIST.reduce((sum, crop) => {
    const qty = getOwnedCount(crop.harvestItemId);
    return sum + qty * crop.harvestSellCredits;
  }, 0);

  const formatHour = (hr: number) => {
    const h = Math.floor(hr);
    const m = Math.round((hr - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/72">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center">
              <WeatherGlyph weather={hud.effectiveWeather} className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-white">
                Seasons, Climate & Homestead Garden
              </h2>
              <p className="text-xs text-slate-400">
                Year {seasonState.year} · {seasonCfg.name} Day {seasonState.dayOfSeason} of{' '}
                {seasonState.daysPerSeason} · {hud.regionName} ({effectiveMeta.label})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right text-xs font-mono-num">
              <div className="text-amber-300 font-semibold">{save.credits} TC</div>
              <div className="text-slate-400">{Math.round(hud.ambientTempC)}°C</div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close Almanac"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 px-6 pt-3 pb-2 border-b border-white/10 bg-[#0E1318]">
          <button
            onClick={() => setTab('forecast')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer ${
              tab === 'forecast'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <CloudRain className="w-4 h-4" />
            Live Weather & 7-Day Forecast
          </button>
          <button
            onClick={() => setTab('garden')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer ${
              tab === 'garden'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sprout className="w-4 h-4" />
            Homestead Garden ({save.gardenPlots.length} Plots)
          </button>
          <button
            onClick={() => setTab('calendar')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer ${
              tab === 'calendar'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Four Seasons Almanac
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto terra-scroll space-y-5 flex-1">
          {tab === 'forecast' && (
            <>
              {/* Current Conditions Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 bg-[#0E1318] border border-white/12 rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        Current Regional Atmosphere ({hud.regionName})
                      </div>
                      <div className="font-display font-bold text-2xl text-white mt-0.5 flex items-center gap-2.5">
                        <WeatherGlyph weather={hud.effectiveWeather} className="w-6 h-6" />
                        <span>{effectiveMeta.label}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{seasonCfg.tagline}</p>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-2xl font-bold text-amber-300">
                        {hud.ambientTempC.toFixed(1)}°C
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Valley Base: {WEATHER_META[weatherState.current].shortLabel}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10 text-xs">
                    <MetricBox
                      icon={<Wind className="w-3.5 h-3.5 text-sky-400" />}
                      label="Wind Speed"
                      value={`${hud.windKmh} km/h`}
                    />
                    <MetricBox
                      icon={<Droplets className="w-3.5 h-3.5 text-cyan-400" />}
                      label="Rain Intensity"
                      value={`${Math.round(hud.rainIntensity * 100)}%`}
                    />
                    <MetricBox
                      icon={<Eye className="w-3.5 h-3.5 text-slate-300" />}
                      label="Visibility"
                      value={`${weatherState.visibilityKm.toFixed(1)} km`}
                    />
                    <MetricBox
                      icon={<Thermometer className="w-3.5 h-3.5 text-rose-400" />}
                      label="Wetness"
                      value={`${Math.round(hud.wetness)}%`}
                    />
                  </div>
                </div>

                <div className="bg-[#0E1318] border border-white/12 rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="font-display font-semibold text-sm text-white">
                    Daylight & Survival Advisory
                  </div>
                  <div className="flex justify-between text-slate-300 font-mono-num">
                    <span className="text-slate-400">Sunrise / Sunset</span>
                    <span>
                      {formatHour(seasonCfg.sunriseHour)} – {formatHour(seasonCfg.sunsetHour)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300 font-mono-num">
                    <span className="text-slate-400">Body Core Temp</span>
                    <span>{save.survival.temperature.toFixed(1)}°C</span>
                  </div>
                  <div className="flex justify-between text-slate-300 font-mono-num">
                    <span className="text-slate-400">Soil Saturation</span>
                    <span>{Math.round(weatherState.wetGroundFactor * 100)}%</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400 leading-relaxed">
                    {hud.effectiveWeather === 'thunderstorm' || hud.effectiveWeather === 'heavy_rain'
                      ? 'Severe rainfall: Villagers shelter indoors, rain hydrates garden plots, and standing near campfires or inside the Homestead dries wetness.'
                      : hud.effectiveWeather === 'snow' || hud.effectiveWeather === 'frost'
                        ? 'Sub-zero cold: Equip Winter Coat or rest near campfires. Frostroot thrives; other outdoor crops pause without a Greenhouse.'
                        : 'Favorable outdoor weather for gathering, livestock grazing, and Green Valley exploration.'}
                  </div>
                </div>
              </div>

              {/* 7-Day Forecast */}
              <div>
                <h3 className="font-display font-semibold text-sm text-slate-200 mb-3">
                  7-Day Meteorological Forecast
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  {weatherState.forecast.map((fc) => {
                    const meta = WEATHER_META[fc.weather];
                    const sc = SEASON_CONFIGS[fc.season];
                    return (
                      <div
                        key={fc.dayCount}
                        className={`rounded-xl p-3 border flex flex-col justify-between gap-2 ${
                          fc.dayOffset === 0
                            ? 'bg-slate-800/90 border-amber-400/45'
                            : 'bg-[#0E1318] border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-white">
                            {fc.dayOffset === 0 ? 'Today' : `Day ${fc.dayOfSeason}`}
                          </span>
                          <span style={{ color: sc.accentHex }}>{sc.name}</span>
                        </div>
                        <div className="flex items-center gap-2 py-1">
                          <WeatherGlyph weather={fc.weather} className="w-5 h-5 shrink-0" />
                          <span className="text-xs font-medium text-slate-200 leading-tight">
                            {meta.shortLabel}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono-num space-y-0.5 text-slate-400">
                          <div className="flex justify-between">
                            <span>Hi/Lo</span>
                            <span className="text-slate-200">
                              {fc.highTempC}° / {fc.lowTempC}°
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Rain</span>
                            <span>{fc.rainChance}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Wind</span>
                            <span>{fc.windKmh}k</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'garden' && (
            <>
              {/* Seed Market & Harvest Ledger */}
              <div className="bg-[#0E1318] border border-white/12 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-semibold text-sm text-white">
                      Seasonal Seed Supply & Harvest Market
                    </h3>
                    <p className="text-xs text-slate-400">
                      Build a Greenhouse near plots to protect sensitive crops from storms and grow any crop year-round.
                    </p>
                  </div>
                  <button
                    onClick={onSellHarvestedCrops}
                    disabled={totalHarvestCreditValue === 0}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      totalHarvestCreditValue > 0
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Sell All Harvested Crops (+{totalHarvestCreditValue} TC)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {CROP_LIST.map((crop) => {
                    const seedOwned = getOwnedCount(crop.seedItemId);
                    const harvestOwned = getOwnedCount(crop.harvestItemId);
                    const isPreferredNow = crop.preferredSeasons.includes(seasonState.season);
                    const isAllSeason = crop.preferredSeasons.length >= 4;
                    return (
                      <div
                        key={crop.id}
                        className="bg-[#11171E] border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <ItemIcon itemId={crop.harvestItemId} size={22} />
                              <span className="font-semibold text-xs text-white">{crop.name}</span>
                            </div>
                            {isPreferredNow && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                {isAllSeason ? 'All Seasons' : 'In Season'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Best: {isAllSeason ? 'Year-Round (Great in Greenhouse)' : crop.preferredSeasons.map((s) => SEASON_CONFIGS[s].name).join(', ')}
                          </div>
                          <div className="text-[11px] text-slate-300 font-mono-num mt-1 flex justify-between">
                            <span>Seeds: {seedOwned}</span>
                            <span>Harvest: {harvestOwned}</span>
                          </div>
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            onClick={() => onBuySeed(crop.id, 1)}
                            disabled={save.credits < crop.seedCostCredits}
                            className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] font-semibold text-slate-100 cursor-pointer"
                          >
                            +1 Seed ({crop.seedCostCredits} TC)
                          </button>
                          <button
                            onClick={() => onBuySeed(crop.id, 3)}
                            disabled={save.credits < crop.seedCostCredits * 3}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-40 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            x3
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Garden Plot Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {save.gardenPlots.map((plot, idx) => {
                  const cropDef = plot.cropId ? CROP_DEFINITIONS[plot.cropId] : null;
                  const chosenSeed: GardenCropId =
                    selectedSeeds[plot.id] ??
                    CROP_LIST.find((c) => c.preferredSeasons.includes(seasonState.season))?.id ??
                    'spring_turnip';
                  const chosenSeedOwned = getOwnedCount(CROP_DEFINITIONS[chosenSeed].seedItemId);
                  const readyToHarvest = Boolean(cropDef && plot.growthProgress >= 99 && !plot.stormDamaged);
                  const inSeason = plot.cropId
                    ? isCropInSeason(plot.cropId, seasonState.season, plot.protectedByGreenhouse)
                    : true;

                  return (
                    <div
                      key={plot.id}
                      className={`rounded-xl p-4 border space-y-3 ${
                        initialPlotId === plot.id
                          ? 'bg-slate-800/85 border-emerald-400/60'
                          : 'bg-[#0E1318] border-white/12'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display font-semibold text-sm text-white">
                              Garden Plot #{idx + 1}
                            </span>
                            {plot.protectedByGreenhouse && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-500/20 text-teal-300">
                                <ShieldCheck className="w-3 h-3" />
                                Greenhouse · +25% All-Season
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {cropDef ? cropDef.name : 'Empty Cultivated Soil'}
                            {cropDef && !inSeason && (
                              <span className="text-amber-400 ml-1.5">(Slow: Out of Season)</span>
                            )}
                          </div>
                        </div>

                        <div className="text-right font-mono-num text-xs">
                          <div className="text-cyan-300">
                            Moisture: {Math.round(plot.soilMoisture)}%
                          </div>
                          {cropDef && (
                            <div
                              className={
                                plot.stormDamaged
                                  ? 'text-rose-400'
                                  : readyToHarvest
                                    ? 'text-emerald-300 font-bold'
                                    : 'text-slate-300'
                              }
                            >
                              {plot.stormDamaged
                                ? 'Storm Damaged'
                                : readyToHarvest
                                  ? 'Ready to Harvest!'
                                  : `Growth: ${Math.round(plot.growthProgress)}%`}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Progress Bars */}
                      <div className="space-y-1.5">
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-cyan-400 transition-all duration-200"
                            style={{ width: `${Math.min(100, Math.round(plot.soilMoisture))}%` }}
                          />
                        </div>
                        {cropDef && (
                          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-200 ${
                                plot.stormDamaged
                                  ? 'bg-rose-500'
                                  : readyToHarvest
                                    ? 'bg-emerald-400'
                                    : 'bg-lime-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.round(plot.growthProgress))}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Plot Actions */}
                      {!plot.cropId ? (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <select
                            value={chosenSeed}
                            onChange={(e) =>
                              setSelectedSeeds((prev) => ({
                                ...prev,
                                [plot.id]: e.target.value as GardenCropId,
                              }))
                            }
                            className="flex-1 min-w-36 bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                          >
                            {CROP_LIST.map((c) => {
                              const count = getOwnedCount(c.seedItemId);
                              return (
                                <option key={c.id} value={c.id}>
                                  {c.name} ({count} seeds)
                                </option>
                              );
                            })}
                          </select>
                          <button
                            onClick={() => onPlantCrop(plot.id, chosenSeed)}
                            disabled={chosenSeedOwned <= 0}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs cursor-pointer"
                          >
                            Plant Seed
                          </button>
                          <button
                            onClick={() => onWaterPlot(plot.id)}
                            className="px-3 py-1.5 rounded-lg bg-cyan-600/80 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            Water
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {readyToHarvest && (
                            <button
                              onClick={() => onHarvestPlot(plot.id)}
                              className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                            >
                              Harvest {cropDef?.name}
                            </button>
                          )}
                          {plot.stormDamaged && (
                            <button
                              onClick={() => onRepairPlot(plot.id)}
                              className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              Tend & Repair Crop
                            </button>
                          )}
                          <button
                            onClick={() => onWaterPlot(plot.id)}
                            disabled={plot.soilMoisture >= 96}
                            className="px-3.5 py-2 rounded-lg bg-cyan-600/85 hover:bg-cyan-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Droplets className="w-3.5 h-3.5" />
                            Water Soil
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'calendar' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SEASON_ORDER.map((sid) => {
                  const cfg = SEASON_CONFIGS[sid];
                  const isCurrent = sid === seasonState.season;
                  const preferredCrops = CROP_LIST.filter((c) => c.preferredSeasons.includes(sid));
                  return (
                    <div
                      key={sid}
                      className={`rounded-xl p-4 border space-y-2.5 ${
                        isCurrent
                          ? 'bg-slate-800/85 border-amber-400/50'
                          : 'bg-[#0E1318] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <SeasonGlyph season={sid} />
                          <span className="font-display font-bold text-base text-white">
                            {cfg.name}
                          </span>
                        </div>
                        {isCurrent && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                            Active · Day {seasonState.dayOfSeason}/{seasonState.daysPerSeason}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300">{cfg.tagline}</p>
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-num text-slate-400 pt-1">
                        <div>
                          Temp: <span className="text-slate-200">{cfg.dayMinTempC}° – {cfg.dayMaxTempC}°C</span>
                        </div>
                        <div>
                          Daylight: <span className="text-slate-200">{formatHour(cfg.sunriseHour)} – {formatHour(cfg.sunsetHour)}</span>
                        </div>
                        <div>
                          Crop Speed: <span className="text-slate-200">{Math.round(cfg.cropGrowthMult * 100)}%</span>
                        </div>
                        <div>
                          Crops: <span className="text-emerald-300">{preferredCrops.map((c) => c.name.split(' ').pop()).join(', ')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Season & Weather Audio Quick Controls */}
              <div className="bg-[#0E1318] border border-white/12 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="flex justify-between text-slate-300 mb-1.5">
                    <span>Days Per Season</span>
                    <span className="font-mono-num text-amber-300">
                      {save.settings.daysPerSeason} days
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={12}
                    step={1}
                    value={save.settings.daysPerSeason}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...save.settings,
                        daysPerSeason: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Controls how many full day/night cycles occur before the next season begins.
                  </p>
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-1.5">
                    <span>Weather & Rain Ambience Volume</span>
                    <span className="font-mono-num text-cyan-300">
                      {Math.round(save.settings.weatherVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.settings.weatherVolume}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...save.settings,
                        weatherVolume: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-cyan-400"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Adjusts procedural wind, rainfall, and distant thunder intensity.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const MetricBox: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <div className="bg-[#11171E] border border-white/8 rounded-lg px-2.5 py-2">
    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
      {icon}
      <span>{label}</span>
    </div>
    <div className="font-mono-num font-semibold text-sm text-white mt-0.5">{value}</div>
  </div>
);

const WeatherGlyph: React.FC<{ weather: WeatherType; className?: string }> = ({
  weather,
  className = 'w-4 h-4',
}) => {
  if (weather === 'thunderstorm') return <CloudLightning className={`${className} text-amber-300`} />;
  if (weather === 'heavy_rain' || weather === 'light_rain') {
    return <CloudRain className={`${className} text-cyan-300`} />;
  }
  if (weather === 'snow') return <CloudSnow className={`${className} text-sky-200`} />;
  if (weather === 'frost') return <Snowflake className={`${className} text-sky-300`} />;
  if (weather === 'windy') return <Wind className={`${className} text-teal-300`} />;
  if (weather === 'cloudy' || weather === 'fog') return <Cloud className={`${className} text-slate-300`} />;
  return <Sun className={`${className} text-amber-300`} />;
};

const SeasonGlyph: React.FC<{ season: SeasonId }> = ({ season }) => {
  if (season === 'spring') return <Flower2 className="w-4 h-4 text-emerald-400" />;
  if (season === 'summer') return <Sun className="w-4 h-4 text-amber-400" />;
  if (season === 'autumn') return <Leaf className="w-4 h-4 text-orange-400" />;
  return <Snowflake className="w-4 h-4 text-sky-300" />;
};
