import React, { useEffect, useState } from 'react';
import { GameSettings } from '../game/types/game';

interface Props {
  hasSave: boolean;
  settings: GameSettings;
  onContinue: () => void;
  onNewGame: () => void;
  onCustomize: () => void;
  onUpdateSettings: (next: GameSettings) => void;
}

export const TitleScreen: React.FC<Props> = ({
  hasSave,
  settings,
  onContinue,
  onNewGame,
  onCustomize,
  onUpdateSettings,
}) => {
  const [panel, setPanel] = useState<'main' | 'settings' | 'multiplayer' | 'credits'>('main');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (panel !== 'main') return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (hasSave) onContinue();
        else onNewGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, hasSave, onContinue, onNewGame]);

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-start p-6 sm:p-12 md:p-16 bg-gradient-to-r from-[#0B1015]/88 via-[#0B1015]/55 to-transparent">
      <div className="max-w-lg w-full">
        {/* Bespoke inline SVG Title Lockup */}
        <div className="mb-8">
          <svg
            viewBox="0 0 360 88"
            className="w-72 sm:w-88 h-auto mb-3"
            aria-label="PROJECT TERRA"
          >
            <polygon
              points="18,62 34,26 50,62"
              fill="none"
              stroke="#E59A3C"
              strokeWidth="2.5"
            />
            <polygon
              points="28,62 42,36 56,62"
              fill="none"
              stroke="#2DD4BF"
              strokeWidth="2"
            />
            <circle cx="38" cy="20" r="3" fill="#E59A3C" />
            <text
              x="72"
              y="38"
              fill="#F8FAFC"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="28"
              letterSpacing="4"
            >
              PROJECT
            </text>
            <text
              x="72"
              y="68"
              fill="#E59A3C"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="32"
              letterSpacing="6"
            >
              TERRA
            </text>
          </svg>
          <p className="text-sm sm:text-base text-slate-300 max-w-md leading-relaxed">
            Explore the Green Valley, forage and craft frontier equipment, shelter against the night, and uncover ancient crystal mysteries.
          </p>
        </div>

        {panel === 'main' && (
          <div className="flex flex-col gap-3 max-w-xs">
            {hasSave && (
              <button
                onClick={onContinue}
                className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base tracking-wide transition-colors text-left flex items-center justify-between cursor-pointer"
              >
                <span>Continue Expedition</span>
                <span className="text-xs font-mono-num">Enter</span>
              </button>
            )}
            <button
              onClick={onNewGame}
              className={`px-6 py-3.5 rounded-xl font-display font-bold text-base tracking-wide transition-colors text-left cursor-pointer ${
                hasSave
                  ? 'bg-[#151C24] hover:bg-slate-800 text-slate-100 border border-white/15'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {hasSave ? 'New Expedition' : 'Start Expedition'}
            </button>
            <button
              onClick={onCustomize}
              className="px-6 py-3 rounded-xl bg-[#151C24] hover:bg-slate-800 text-teal-300 border border-teal-400/30 font-display font-semibold text-sm tracking-wide transition-colors text-left cursor-pointer"
            >
              Customize Character
            </button>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => setPanel('settings')}
                className="px-3 py-2.5 rounded-lg bg-[#151C24] hover:bg-slate-800 border border-white/12 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Settings
              </button>
              <button
                onClick={() => setPanel('multiplayer')}
                className="px-3 py-2.5 rounded-lg bg-[#151C24] hover:bg-slate-800 border border-white/12 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Multiplayer
              </button>
              <button
                onClick={() => setPanel('credits')}
                className="px-3 py-2.5 rounded-lg bg-[#151C24] hover:bg-slate-800 border border-white/12 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Controls
              </button>
            </div>
          </div>
        )}

        {panel === 'settings' && (
          <div className="bg-[#121820] border border-white/15 rounded-xl p-5 space-y-4 max-w-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Settings</h2>
              <button
                onClick={() => setPanel('main')}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Back
              </button>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Graphics Preset</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['low', 'medium', 'high', 'ultra'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => onUpdateSettings({ ...settings, graphicsPreset: p })}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                      settings.graphicsPreset === p
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-slate-300 border-white/10'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Survival Mechanics (Hunger/Thirst/Temp)</span>
              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, survivalEnabled: !settings.survivalEnabled })
                }
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  settings.survivalEnabled
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.survivalEnabled ? 'Enabled' : 'Relaxed'}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Camera Sensitivity</span>
                <span className="font-mono-num">{settings.cameraSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="2.0"
                step="0.1"
                value={settings.cameraSensitivity}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    cameraSensitivity: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>
          </div>
        )}

        {panel === 'multiplayer' && (
          <div className="bg-[#121820] border border-white/15 rounded-xl p-5 space-y-3 max-w-sm text-xs text-slate-300">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-white">
                Multiplayer Architecture
              </h2>
              <button
                onClick={() => setPanel('main')}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Back
              </button>
            </div>
            <p className="leading-relaxed">
              PROJECT TERRA is running in offline-capable Single-Player mode using the local authoritative engine.
            </p>
            <p className="leading-relaxed text-slate-400">
              All inventories, crafting validation, storage ownership, and building positions use serializable intent contracts ready for Phase 5 WebSocket synchronization once a multiplayer server endpoint is connected.
            </p>
          </div>
        )}

        {panel === 'credits' && (
          <div className="bg-[#121820] border border-white/15 rounded-xl p-5 space-y-2.5 max-w-sm text-xs text-slate-300">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-white">Controls & Guide</h2>
              <button
                onClick={() => setPanel('main')}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Back
              </button>
            </div>
            <div className="grid grid-cols-2 gap-y-1.5 text-slate-300">
              <span>Move / Sprint</span>
              <span className="font-mono-num text-amber-300">WASD + Shift</span>
              <span>Jump</span>
              <span className="font-mono-num text-amber-300">Space</span>
              <span>Attack / Harvest</span>
              <span className="font-mono-num text-amber-300">Left Click</span>
              <span>Interact / Station</span>
              <span className="font-mono-num text-amber-300">E or F</span>
              <span>Inventory / Craft</span>
              <span className="font-mono-num text-amber-300">I / C</span>
              <span>Build / Rotate</span>
              <span className="font-mono-num text-amber-300">B / R</span>
              <span>Equipment / Map</span>
              <span className="font-mono-num text-amber-300">K / M</span>
              <span>Journal / Hotbar</span>
              <span className="font-mono-num text-amber-300">J / 1-6</span>
              <span>Profile / Social</span>
              <span className="font-mono-num text-amber-300">P / L</span>
              <span>Seasons / Garden</span>
              <span className="font-mono-num text-amber-300">V</span>
            </div>
          </div>
        )}

        <div className="mt-8 text-xs text-slate-400 font-mono-num">
          WASD Move · Space Jump · Left-Click Act · E Interact · P Profile · L Social · I Inv · C Craft · B Build
        </div>
      </div>
    </div>
  );
};
