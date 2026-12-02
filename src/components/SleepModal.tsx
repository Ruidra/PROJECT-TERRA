import React from 'react';
import { BedDouble, Moon, Sparkles, Sun, Sunrise, X } from 'lucide-react';
import { countItemInInventory } from '../game/systems/inventorySystem';
import { SleepPeriodOption, TerraSaveData } from '../game/types/game';

interface Props {
  save: TerraSaveData;
  onClose: () => void;
  onSelectSleep: (option: SleepPeriodOption) => void;
  onUpgradeBed: () => void;
}

export function getRestStatusLabel(rest: number): { label: string; toneClass: string } {
  if (rest >= 85) return { label: 'Well Rested', toneClass: 'text-emerald-300' };
  if (rest >= 55) return { label: 'Rested', toneClass: 'text-teal-300' };
  if (rest >= 25) return { label: 'Tired', toneClass: 'text-amber-300' };
  return { label: 'Exhausted', toneClass: 'text-rose-400' };
}

function formatClock(hours: number): string {
  const h = Math.floor(((hours % 24) + 24) % 24);
  const m = Math.floor((hours % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const SleepModal: React.FC<Props> = ({
  save,
  onClose,
  onSelectSleep,
  onUpgradeBed,
}) => {
  const quality = save.home.bedQuality || 2;
  const qualityMeta =
    quality >= 3
      ? {
          name: 'Tier 3 · Luxury Cloud Bed',
          restCap: 100,
          desc: 'Silken cloud quilt & carved cedar headboard. Fully restores Rest, Stamina & Health.',
        }
      : quality === 2
        ? {
            name: 'Tier 2 · Cozy Timber Bed',
            restCap: 94,
            desc: 'Warm quilted mattress on sturdy homestead timber. Restores up to 94% Rest & Stamina.',
          }
        : {
            name: 'Tier 1 · Basic Bed',
            restCap: 74,
            desc: 'Simple woven cot. Restores up to 74% Rest.',
          };

  const woodCount = countItemInInventory(save.inventory, 'wood');
  const fiberCount = countItemInInventory(save.inventory, 'fiber');
  const upgradeCost =
    quality === 1
      ? { wood: 6, fiber: 4, credits: 35, nextName: 'Tier 2 Cozy Timber' }
      : { wood: 8, fiber: 6, credits: 60, nextName: 'Tier 3 Luxury Cloud' };
  const canUpgrade =
    quality < 3 &&
    woodCount >= upgradeCost.wood &&
    fiberCount >= upgradeCost.fiber &&
    save.credits >= upgradeCost.credits;

  const restStatus = getRestStatusLabel(save.survival.rest);

  const options: {
    id: SleepPeriodOption;
    title: string;
    detail: string;
    wakeLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'morning',
      title: 'Sleep Until Morning',
      detail: 'Wake refreshed to morning birdsong & crisp valley sunlight.',
      wakeLabel: 'Wake 07:00',
      icon: <Sunrise className="w-4 h-4 text-amber-300" />,
    },
    {
      id: 'afternoon',
      title: 'Afternoon Nap',
      detail: 'Short restorative lie-down to steady stamina mid-day.',
      wakeLabel: `Wake ${formatClock(save.worldTime + 2.5)} (+2.5h)`,
      icon: <Sun className="w-4 h-4 text-teal-300" />,
    },
    {
      id: 'night',
      title: 'Rest Until Nightfall',
      detail: 'Relax indoors until quiet evening settles over Green Valley.',
      wakeLabel: 'Wake 21:00',
      icon: <Moon className="w-4 h-4 text-indigo-300" />,
    },
    {
      id: 'full_8h',
      title: 'Full 8-Hour Sleep',
      detail: 'Deep uninterrupted rest maximizing bed recovery.',
      wakeLabel: `Wake ${formatClock(save.worldTime + 8.0)} (+8.0h)`,
      icon: <BedDouble className="w-4 h-4 text-emerald-300" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-lg bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-white/10 bg-[#0E1318]">
          <div>
            <div className="flex items-center gap-2">
              <BedDouble className="w-5 h-5 text-amber-400" />
              <h2 className="font-display font-bold text-xl text-white">Homestead Bedroom</h2>
            </div>
            <div className="text-xs text-slate-400 mt-0.5 font-mono-num">
              Day {save.dayCount} · Current Time {formatClock(save.worldTime)} · Rest{' '}
              <span className={restStatus.toneClass}>
                {Math.round(save.survival.rest)}% ({restStatus.label})
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Current Bed Quality */}
          <div className="bg-[#0B1015] border border-white/10 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-300">{qualityMeta.name}</span>
              <span className="text-xs font-mono-num text-teal-300">
                Max Rest Recovery: {qualityMeta.restCap}%
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{qualityMeta.desc}</p>

            {quality < 3 ? (
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-slate-300 font-mono-num">
                  Upgrade ({upgradeCost.nextName}): {woodCount}/{upgradeCost.wood} Wood ·{' '}
                  {fiberCount}/{upgradeCost.fiber} Fiber · {save.credits}/{upgradeCost.credits} TC
                </div>
                <button
                  disabled={!canUpgrade}
                  onClick={onUpgradeBed}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                    canUpgrade
                      ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Upgrade Bed</span>
                </button>
              </div>
            ) : (
              <div className="pt-1 text-[11px] text-emerald-300 font-medium">
                Maximum bed comfort achieved (100% Rest & Health recovery).
              </div>
            )}
          </div>

          {/* Sleep Duration Choices */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Choose Sleep Schedule</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onSelectSleep(opt.id)}
                  className="text-left p-3.5 rounded-xl bg-[#0E1318] hover:bg-slate-800/90 border border-white/12 hover:border-amber-400/50 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      {opt.icon}
                      {opt.title}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono-num text-amber-300">{opt.wakeLabel}</div>
                  <p className="text-[11px] text-slate-400 leading-snug">{opt.detail}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
