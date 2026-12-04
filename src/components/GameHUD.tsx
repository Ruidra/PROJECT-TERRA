import React, { useRef } from 'react';
import {
  Backpack,
  BookOpen,
  CloudSun,
  Compass,
  Hammer,
  Heart,
  Map as MapIcon,
  Pause,
  PawPrint,
  Shield,
  User,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { EngineHudSnapshot } from '../game/engine/TerraEngine';
import { BUILDINGS, ITEMS, RARITY_META } from '../game/data/items';
import { QUESTS } from '../game/data/quests';
import { getXpForNextLevel } from '../game/systems/survivalSystem';
import { SEASON_CONFIGS, WEATHER_META } from '../game/systems/weatherSystem';
import {
  BuildingType,
  NotificationToast,
  TerraSaveData,
} from '../game/types/game';
import { getRestStatusLabel } from './SleepModal';
import { ItemIcon } from './ItemIcon';

interface Props {
  save: TerraSaveData;
  hud: EngineHudSnapshot;
  activeBuildType: BuildingType | null;
  toasts: NotificationToast[];
  isMobileLayout: boolean;
  onSelectHotbar: (index: number) => void;
  onOpenModal: (
    m:
      | 'inventory'
      | 'craft'
      | 'build'
      | 'map'
      | 'journal'
      | 'equipment'
      | 'weapons'
      | 'character'
      | 'relationships'
      | 'family'
      | 'animals'
      | 'weather'
      | 'pause',
  ) => void;
  onToggleMute: () => void;
  onMobileMove: (x: number, y: number, sprint: boolean) => void;
  onJump: () => void;
  onAttack: () => void;
  onInteract: () => void;
  onRotateBuild: () => void;
  onCancelBuild: () => void;
  onDismantleBuild: () => void;
  onRequestPointerLock: () => void;
  onUseActiveHotbarItem?: () => void;
}

export const GameHUD: React.FC<Props> = ({
  save,
  hud,
  activeBuildType,
  toasts,
  isMobileLayout,
  onSelectHotbar,
  onOpenModal,
  onToggleMute,
  onMobileMove,
  onJump,
  onAttack,
  onInteract,
  onRotateBuild,
  onCancelBuild,
  onDismantleBuild,
  onRequestPointerLock,
  onUseActiveHotbarItem,
}) => {
  const joyRef = useRef<HTMLDivElement>(null);
  const sprintRef = useRef(false);
  const nextXp = getXpForNextLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / nextXp) * 100));

  const activeQuest = QUESTS.find(
    (q) => !save.questProgress.completedIds.includes(q.id),
  );

  const timeHour = Math.floor(hud.worldTime);
  const timeMin = Math.floor((hud.worldTime % 1) * 60);
  const clockStr = `${String(timeHour).padStart(2, '0')}:${String(timeMin).padStart(2, '0')}`;

  const resolveHotbarItem = (uid: string | null) => {
    if (!uid) return null;
    if (save.equipment.mainHand?.uid === uid) return save.equipment.mainHand;
    return save.inventory.find((x) => x?.uid === uid) ?? null;
  };

  const handleJoystickMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!joyRef.current || e.touches.length === 0) return;
    const rect = joyRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const t = e.touches[0];
    const maxR = rect.width * 0.42;
    const dx = Math.max(-1, Math.min(1, (t.clientX - cx) / maxR));
    const dy = Math.max(-1, Math.min(1, (t.clientY - cy) / maxR));
    onMobileMove(dx, dy, sprintRef.current);
  };

  const handleJoystickEnd = () => {
    onMobileMove(0, 0, sprintRef.current);
  };

  const s = save.survival;
  const seasonCfg = SEASON_CONFIGS[hud.season];
  const weatherLabel = WEATHER_META[hud.effectiveWeather]?.label ?? hud.effectiveWeather;

  const showRainOverlay =
    !hud.playerInsideHouse && hud.rainIntensity > 0.18 && hud.effectiveWeather !== 'snow';
  const showFogOverlay = !hud.playerInsideHouse && hud.effectiveWeather === 'fog';
  const showFrostOverlay = !hud.playerInsideHouse && hud.ambientTempC <= 1;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {showRainOverlay && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(15,23,42,0) 48%, rgba(15,23,42,0.42) 100%), repeating-linear-gradient(106deg, rgba(186,230,253,0.06) 0px, rgba(186,230,253,0.06) 1px, transparent 1px, transparent 16px)',
            opacity: Math.min(0.85, hud.rainIntensity * 0.9),
          }}
        />
      )}
      {showFogOverlay && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(203,213,225,0.05) 30%, rgba(148,163,184,0.34) 100%)',
          }}
        />
      )}
      {showFrostOverlay && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(186,230,253,0) 58%, rgba(186,230,253,0.22) 100%)',
          }}
        />
      )}
      {hud.lightningFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none bg-sky-100 z-0"
          style={{ opacity: Math.min(0.32, hud.lightningFlash * 0.25) }}
        />
      )}
      {/* TOP BAR ROW */}
      <div className="flex items-start justify-between gap-3">
        {/* TOP-LEFT: Character, Day, Level, XP & Survival Vitals */}
        <div className="pointer-events-auto bg-[#0E1318]/90 border border-white/12 rounded-xl px-3.5 py-2.5 w-60 sm:w-68 shadow-lg">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-display font-semibold text-white truncate">
              {save.characterProfile.name}
            </span>
            <span className="font-mono-num text-[11px] text-teal-300 shrink-0">
              Day {save.dayCount} · {save.credits} TC
            </span>
          </div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-display font-semibold text-amber-400 tracking-wide">
              Level {save.level}
            </span>
            <span className="font-mono-num text-slate-400">
              {save.xp} / {nextXp} XP
            </span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mb-2.5">
            <div
              className="h-full bg-amber-400 transition-all duration-200"
              style={{ width: `${xpPct}%` }}
            />
          </div>

          <div className="space-y-1.5 text-[11px]">
            <VitalBar label="Health" value={s.health} max={s.maxHealth} color="bg-rose-500" />
            <VitalBar label="Stamina" value={s.stamina} max={s.maxStamina} color="bg-teal-400" />
            {s.enabled && (
              <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 pt-0.5 text-slate-300 font-mono-num">
                <div className="flex justify-between">
                  <span className="text-slate-400">Hunger</span>
                  <span>{Math.round(s.hunger)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Thirst</span>
                  <span>{Math.round(s.thirst)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Temp</span>
                  <span>{s.temperature.toFixed(1)}°C</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Rest</span>
                  <span className={getRestStatusLabel(s.rest).toneClass}>
                    {Math.round(s.rest)}%
                  </span>
                </div>
                {hud.wetness > 5 && (
                  <div className="col-span-2 flex justify-between text-cyan-300">
                    <span>Wetness</span>
                    <span>{Math.round(hud.wetness)}%</span>
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center justify-between pt-0.5 text-[11px] border-t border-white/10">
              <span className="text-slate-400">Sleep Status</span>
              <span className={`font-medium ${getRestStatusLabel(s.rest).toneClass}`}>
                {getRestStatusLabel(s.rest).label}
              </span>
            </div>
          </div>
        </div>

        {/* TOP-CENTER: Cardinal Compass, Fire Hazard Banner & Notification Toasts */}
        <div className="hidden md:flex flex-col items-center gap-2 max-w-sm">
          {hud.onFire && (
            <div className="bg-rose-950/95 border border-orange-400 rounded-xl px-4 py-2 text-center shadow-xl">
              <div className="text-xs font-bold tracking-wide text-orange-300">
                ON FIRE ({hud.burnSeconds}s) — JUMP INTO RIVER OR LAKE WATER!
              </div>
              <div className="text-[11px] text-rose-200 mt-0.5">
                Or drink a Water Flask from Backpack to douse flames
              </div>
            </div>
          )}
          {(() => {
            const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
            const deg = (((-hud.camYaw * 180) / Math.PI) % 360 + 360) % 360;
            const idx = Math.round(deg / 45) % 8;
            const left = cardinals[(idx + 7) % 8];
            const center = cardinals[idx];
            const right = cardinals[(idx + 1) % 8];
            return (
              <div className="bg-[#0E1318]/90 border border-white/12 rounded-lg px-3.5 py-1 flex items-center gap-3 text-[11px] font-mono-num shadow-md">
                <span className="text-slate-500 w-5 text-center">{left}</span>
                <span className="text-amber-400 font-bold tracking-wider">
                  {center} {Math.round(deg).toString().padStart(3, '0')}°
                </span>
                <span className="text-slate-500 w-5 text-center">{right}</span>
              </div>
            );
          })()}
          {toasts.slice(-3).map((t) => (
            <div
              key={t.id}
              className="bg-[#0E1318]/92 border border-white/15 rounded-lg px-4 py-2 text-center shadow-lg"
            >
              <div
                className={`text-xs font-semibold ${
                  t.tone === 'discovery'
                    ? 'text-teal-300'
                    : t.tone === 'success'
                      ? 'text-emerald-300'
                      : t.tone === 'warning'
                        ? 'text-amber-300'
                        : 'text-slate-100'
                }`}
              >
                {t.title}
              </div>
              {t.detail && <div className="text-[11px] text-slate-300 mt-0.5">{t.detail}</div>}
            </div>
          ))}
        </div>

        {/* TOP-RIGHT: Location, Time, Weather & Quick Menu Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="bg-[#0E1318]/90 border border-white/12 rounded-xl px-3.5 py-2 text-right shadow-lg">
            <div className="flex items-center justify-end gap-2 text-xs font-semibold text-slate-100">
              <Compass className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>
                {hud.playerInsideHouse
                  ? `${save.home.name} (Indoors)`
                  : hud.inGreenhouse
                    ? 'Crystal Greenhouse (Indoors)'
                    : hud.inWater
                      ? `${hud.regionName} (In Water)`
                      : hud.regionName}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono-num mt-0.5 flex items-center justify-end gap-1.5">
              <span style={{ color: seasonCfg.accentHex }} className="font-semibold">
                {seasonCfg.name}
              </span>
              <span>
                Day {hud.dayOfSeason}/{hud.daysPerSeason} · Yr {hud.year}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num mt-0.5 flex items-center justify-end gap-1.5">
              <span>{clockStr}</span>
              <span aria-hidden="true">·</span>
              <span>{hud.periodLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{weatherLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{hud.windKmh} km/h</span>
              <span aria-hidden="true">·</span>
              <span>{hud.ambientTempC.toFixed(0)}°C</span>
            </div>
            <div className="text-[11px] text-rose-300/90 mt-0.5 truncate max-w-60">
              {save.family.partner.name}: {hud.partnerActivity}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-1.5">
            <HudBtn icon={<CloudSun className="w-4 h-4 text-sky-300" />} label="Seasons" k="V" onClick={() => onOpenModal('weather')} />
            <HudBtn icon={<User className="w-4 h-4" />} label="Profile" k="P" onClick={() => onOpenModal('character')} />
            <HudBtn icon={<Users className="w-4 h-4" />} label="Social" k="L" onClick={() => onOpenModal('relationships')} />
            <HudBtn icon={<Heart className="w-4 h-4 text-rose-400" />} label="Family" k="H" onClick={() => onOpenModal('family')} />
            <HudBtn icon={<PawPrint className="w-4 h-4 text-amber-300" />} label="Animals" k="N" onClick={() => onOpenModal('animals')} />
            <HudBtn icon={<Backpack className="w-4 h-4" />} label="Inv" k="I" onClick={() => onOpenModal('inventory')} />
            <HudBtn icon={<Wrench className="w-4 h-4" />} label="Craft" k="C" onClick={() => onOpenModal('craft')} />
            <HudBtn icon={<Hammer className="w-4 h-4" />} label="Build" k="B" onClick={() => onOpenModal('build')} />
            <HudBtn icon={<Shield className="w-4 h-4" />} label="Gear" k="K" onClick={() => onOpenModal('equipment')} />
            <HudBtn icon={<MapIcon className="w-4 h-4" />} label="Map" k="M" onClick={() => onOpenModal('map')} />
            <HudBtn icon={<BookOpen className="w-4 h-4" />} label="Journal" k="J" onClick={() => onOpenModal('journal')} />
            <button
              onClick={onToggleMute}
              title={save.settings.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="bg-[#0E1318]/90 hover:bg-slate-800 border border-white/12 rounded-lg p-2 text-slate-200 transition-colors cursor-pointer"
            >
              {save.settings.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => onOpenModal('pause')}
              title="Pause Menu (Esc)"
              className="bg-[#0E1318]/90 hover:bg-slate-800 border border-white/12 rounded-lg p-2 text-slate-200 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {activeQuest && (
            <div className="hidden sm:block bg-[#0E1318]/88 border border-amber-400/25 rounded-xl px-3 py-2 max-w-64 text-right">
              <div className="text-[11px] font-semibold text-amber-400">
                Active Mission · {activeQuest.title}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {activeQuest.objectiveText}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CENTER CROSSHAIR & LOCK CAMERA HINT */}
      <div className="flex flex-col items-center justify-center">
        <div className="w-2 h-2 rounded-full border border-white/75 bg-white/30" />
        {!isMobileLayout && !hud.pointerLocked && !activeBuildType && (
          <button
            onClick={onRequestPointerLock}
            className="pointer-events-auto mt-2 text-[11px] text-slate-300/80 hover:text-white bg-[#0E1318]/75 px-2.5 py-1 rounded border border-white/10 transition-colors cursor-pointer"
          >
            Drag mouse to look · Click here for Mouse-Look Lock
          </button>
        )}
      </div>

      {/* BOTTOM SECTION */}
      <div className="flex flex-col items-center gap-2">
        {/* Mobile Fire Banner & Toasts */}
        <div className="flex md:hidden flex-col items-center gap-1">
          {hud.onFire && (
            <div className="bg-rose-950/95 border border-orange-400 rounded-lg px-3 py-1.5 text-center text-xs font-bold text-orange-300">
              ON FIRE ({hud.burnSeconds}s) — Enter River/Lake Water!
            </div>
          )}
          {toasts.slice(-2).map((t) => (
            <div
              key={t.id}
              className="bg-[#0E1318]/92 border border-white/15 rounded-lg px-3 py-1 text-center text-xs text-slate-100"
            >
              {t.title} {t.detail ? `· ${t.detail}` : ''}
            </div>
          ))}
        </div>

        {/* Building Placement Bar */}
        {activeBuildType && (
          <div className="pointer-events-auto bg-[#0E1318]/95 border border-teal-400/40 rounded-xl px-4 py-2 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-teal-300">
              Placing: {BUILDINGS[activeBuildType].name}
            </span>
            <span className={hud.buildPreviewValid ? 'text-emerald-300' : 'text-rose-400'}>
              {hud.buildPreviewValid ? 'Valid Ground' : hud.buildPreviewReason}
            </span>
            <button
              onClick={onRotateBuild}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-100 cursor-pointer"
            >
              Rotate (R)
            </button>
            <button
              onClick={onAttack}
              className="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 rounded text-white font-semibold cursor-pointer"
            >
              Place
            </button>
            <button
              onClick={onDismantleBuild}
              className="px-2.5 py-1 bg-slate-800 hover:bg-rose-900/70 rounded text-slate-200 cursor-pointer"
            >
              Dismantle Nearest (X)
            </button>
            <button
              onClick={onCancelBuild}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 cursor-pointer"
            >
              Exit (Esc)
            </button>
          </div>
        )}

        {/* Pose Notice */}
        {hud.playerPose !== 'standing' && !activeBuildType && (
          <button
            onClick={onJump}
            className="pointer-events-auto bg-[#0E1318]/92 hover:bg-slate-800 border border-teal-400/40 rounded-xl px-4 py-1.5 text-xs text-teal-200 cursor-pointer"
          >
            Posture: <span className="capitalize font-semibold">{hud.playerPose}</span> · Move or click here to Stand Up
          </button>
        )}

        {/* Contextual Interaction Prompt */}
        {hud.interactTarget && !activeBuildType && (
          <button
            onClick={onInteract}
            className="pointer-events-auto bg-[#0E1318]/95 hover:bg-slate-800 border border-amber-400/45 rounded-xl px-4 py-2 flex items-center gap-2.5 text-xs shadow-lg cursor-pointer"
          >
            <span className="px-1.5 py-0.5 bg-amber-500 text-slate-950 font-bold rounded font-mono-num">
              E
            </span>
            <span className="font-semibold text-slate-100">{hud.interactTarget.label}</span>
            {hud.interactTarget.subLabel && (
              <span className="text-slate-400">{hud.interactTarget.subLabel}</span>
            )}
          </button>
        )}

        {/* Active Hotbar Consumable / Structure Quick-Use */}
        {!activeBuildType &&
          onUseActiveHotbarItem &&
          (() => {
            const activeInst = resolveHotbarItem(save.hotbar[save.activeHotbarIndex] ?? null);
            const activeDef = activeInst ? ITEMS[activeInst.itemId] : null;
            if (
              !activeDef ||
              (activeDef.category !== 'food' &&
                activeDef.id !== 'repair_kit' &&
                !activeDef.placeableBuilding)
            ) {
              return null;
            }
            const verb = activeDef.placeableBuilding
              ? 'Place'
              : activeDef.id === 'water_flask' || activeDef.id === 'fresh_milk'
                ? 'Drink'
                : activeDef.id === 'repair_kit'
                  ? 'Use'
                  : 'Consume';
            return (
              <button
                onClick={onUseActiveHotbarItem}
                className="pointer-events-auto bg-[#0E1318]/92 hover:bg-slate-800 border border-teal-400/40 rounded-xl px-3.5 py-1.5 flex items-center gap-2 text-xs text-teal-200 shadow-lg cursor-pointer"
              >
                <span className="px-1.5 py-0.5 bg-teal-500 text-slate-950 font-bold rounded font-mono-num">
                  G
                </span>
                <span className="font-semibold">
                  {verb} {activeDef.name}
                </span>
              </button>
            );
          })()}

        {/* Bottom Controls Row (Mobile Joystick + Hotbar + Mobile Action Pad) */}
        <div className="w-full flex items-end justify-between gap-2">
          {/* Mobile Left Virtual Joystick */}
          {isMobileLayout ? (
            <div
              ref={joyRef}
              onTouchStart={handleJoystickMove}
              onTouchMove={handleJoystickMove}
              onTouchEnd={handleJoystickEnd}
              className="pointer-events-auto w-28 h-28 rounded-full bg-[#0E1318]/75 border border-white/20 flex items-center justify-center touch-none shrink-0"
            >
              <div className="w-11 h-11 rounded-full bg-amber-400/70 border border-white/40" />
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-400 bg-[#0E1318]/80 border border-white/10 rounded-lg px-3 py-1.5">
              <span>WASD Move</span>
              <span>·</span>
              <span>Shift Run</span>
              <span>·</span>
              <span>Space Jump</span>
              <span>·</span>
              <span>Click Attack/Mine</span>
              <span>·</span>
              <span>E Interact</span>
            </div>
          )}

          {/* Quick-Access Equipment & Hotbar */}
          <div className="pointer-events-auto flex items-center gap-1.5 bg-[#0E1318]/92 border border-white/12 rounded-xl p-1.5 mx-auto shadow-xl">
            {save.hotbar.map((uid, idx) => {
              const inst = resolveHotbarItem(uid);
              const def = inst ? ITEMS[inst.itemId] : null;
              const isActive = save.activeHotbarIndex === idx;
              const durPct =
                inst?.durability !== undefined && inst?.maxDurability
                  ? Math.max(0, Math.round((inst.durability / inst.maxDurability) * 100))
                  : null;
              const rarity = def ? RARITY_META[def.rarity] : null;

              return (
                <button
                  key={idx}
                  onClick={() => onSelectHotbar(idx)}
                  title={def ? `${def.name}${inst?.upgradeLevel ? ` (Lv.${inst.upgradeLevel})` : ''}` : `Slot ${idx + 1}`}
                  className={`relative w-12 h-12 sm:w-13 sm:h-13 rounded-lg border flex items-center justify-center transition-transform cursor-pointer ${
                    isActive
                      ? 'border-amber-400 bg-slate-800/95 scale-105'
                      : 'border-white/10 bg-slate-900/80 hover:border-white/25'
                  }`}
                  style={rarity && isActive ? { borderColor: rarity.color } : undefined}
                >
                  <span className="absolute top-0.5 left-1 text-[10px] font-mono-num text-slate-400">
                    {idx + 1}
                  </span>
                  {def && <ItemIcon itemId={def.id} size={26} />}
                  {inst && inst.quantity > 1 && (
                    <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-num font-semibold text-slate-100">
                      {inst.quantity}
                    </span>
                  )}
                  {durPct !== null && (
                    <div className="absolute bottom-0.5 left-1 right-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${durPct > 30 ? 'bg-teal-400' : 'bg-rose-400'}`}
                        style={{ width: `${durPct}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
            <button
              onClick={() => onOpenModal('weapons')}
              className="px-2.5 h-12 sm:h-13 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-white/12 text-[11px] font-medium text-amber-300 whitespace-nowrap cursor-pointer"
            >
              Weapons
            </button>
          </div>

          {/* Mobile Right Action Buttons */}
          {isMobileLayout ? (
            <div className="pointer-events-auto grid grid-cols-2 gap-1.5 shrink-0">
              <button
                onTouchStart={() => {
                  sprintRef.current = !sprintRef.current;
                  onMobileMove(0, 0, sprintRef.current);
                }}
                className="w-14 h-12 rounded-xl bg-[#0E1318]/85 border border-white/20 text-xs font-semibold text-slate-100 active:bg-amber-500"
              >
                Run
              </button>
              <button
                onTouchStart={onJump}
                className="w-14 h-12 rounded-xl bg-[#0E1318]/85 border border-white/20 text-xs font-semibold text-slate-100 active:bg-teal-500"
              >
                Jump
              </button>
              <button
                onTouchStart={onInteract}
                className="w-14 h-12 rounded-xl bg-amber-600/90 border border-amber-300/40 text-xs font-semibold text-white"
              >
                Use
              </button>
              <button
                onTouchStart={onAttack}
                className="w-14 h-12 rounded-xl bg-teal-600/90 border border-teal-300/40 text-xs font-semibold text-white"
              >
                Act
              </button>
            </div>
          ) : (
            <div className="hidden lg:block w-44 text-right text-[11px] font-mono-num text-slate-400">
              XYZ {hud.x}, {hud.y}, {hud.z}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const VitalBar: React.FC<{
  label: string;
  value: number;
  max: number;
  color: string;
}> = ({ label, value, max, color }) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <div>
      <div className="flex justify-between text-slate-300 font-mono-num mb-0.5">
        <span className="text-slate-400">{label}</span>
        <span>
          {Math.round(value)}/{Math.round(max)}
        </span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-150`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const HudBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  k: string;
  onClick: () => void;
}> = ({ icon, label, k, onClick }) => (
  <button
    onClick={onClick}
    className="bg-[#0E1318]/90 hover:bg-slate-800 border border-white/12 rounded-lg px-2.5 py-2 flex items-center gap-1.5 text-xs text-slate-100 transition-colors cursor-pointer"
  >
    {icon}
    <span className="hidden sm:inline">{label}</span>
    <span className="hidden md:inline text-[10px] font-mono-num text-slate-400">[{k}]</span>
  </button>
);
