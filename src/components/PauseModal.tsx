import React from 'react';
import { GameSettings } from '../game/types/game';

interface Props {
  settings: GameSettings;
  onResume: () => void;
  onSaveGame: () => void;
  onOpenModal: (m: 'inventory' | 'map' | 'craft' | 'journal') => void;
  onUpdateSettings: (next: GameSettings) => void;
  onReturnToTitle: () => void;
}

export const PauseModal: React.FC<Props> = ({
  settings,
  onResume,
  onSaveGame,
  onOpenModal,
  onUpdateSettings,
  onReturnToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-xl bg-[#11171E] border border-white/15 rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto terra-scroll">
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-white">Expedition Paused</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Single-Player Local Authority · Saved in Browser Storage
            </p>
          </div>
          <button
            onClick={onResume}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Resume (Esc)
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
          <button
            onClick={() => onOpenModal('inventory')}
            className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 cursor-pointer"
          >
            Inventory
          </button>
          <button
            onClick={() => onOpenModal('map')}
            className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 cursor-pointer"
          >
            World Map
          </button>
          <button
            onClick={() => onOpenModal('craft')}
            className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 cursor-pointer"
          >
            Crafting
          </button>
          <button
            onClick={onSaveGame}
            className="py-2.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-semibold text-white cursor-pointer"
          >
            Save Game
          </button>
        </div>

        <div className="space-y-4 border-t border-white/10 pt-5">
          <h3 className="font-display font-semibold text-sm text-slate-200">
            Graphics, Gameplay & Audio Settings
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1.5">Graphics Preset</label>
              <div className="grid grid-cols-4 gap-1">
                {(['low', 'medium', 'high', 'ultra'] as const).map((preset) => (
                  <button
                    key={preset}
                    onClick={() =>
                      onUpdateSettings({ ...settings, graphicsPreset: preset })
                    }
                    className={`py-1.5 rounded font-semibold capitalize border cursor-pointer ${
                      settings.graphicsPreset === preset
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-slate-300 border-white/10'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5">Mobile Touch Controls</label>
              <div className="grid grid-cols-3 gap-1">
                {(['auto', 'on', 'off'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() =>
                      onUpdateSettings({ ...settings, mobileControlsMode: mode })
                    }
                    className={`py-1.5 rounded font-semibold capitalize border cursor-pointer ${
                      settings.mobileControlsMode === mode
                        ? 'bg-teal-500 text-slate-950 border-teal-400'
                        : 'bg-slate-900 text-slate-300 border-white/10'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs py-1">
            <span className="text-slate-300">HDR Bloom &amp; Atmospheric Glow (High / Ultra)</span>
            <button
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  bloomEnabled: !(settings.bloomEnabled ?? true),
                })
              }
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                settings.bloomEnabled ?? true
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.bloomEnabled ?? true ? 'Enabled' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between text-xs py-1">
            <span className="text-slate-300">Survival Mechanics (Hunger, Thirst, Temp, Rest)</span>
            <button
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  survivalEnabled: !settings.survivalEnabled,
                })
              }
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                settings.survivalEnabled
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.survivalEnabled ? 'Active' : 'Disabled'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <SliderField
              label="Camera Sensitivity"
              value={settings.cameraSensitivity}
              min={0.4}
              max={2.0}
              step={0.1}
              display={`${settings.cameraSensitivity.toFixed(1)}x`}
              onChange={(v) => onUpdateSettings({ ...settings, cameraSensitivity: v })}
            />
            <SliderField
              label="Master Volume"
              value={settings.masterVolume}
              min={0}
              max={1}
              step={0.05}
              display={`${Math.round(settings.masterVolume * 100)}%`}
              onChange={(v) => onUpdateSettings({ ...settings, masterVolume: v })}
            />
            <SliderField
              label="Music & Ambience"
              value={settings.musicVolume}
              min={0}
              max={1}
              step={0.05}
              display={`${Math.round(settings.musicVolume * 100)}%`}
              onChange={(v) => onUpdateSettings({ ...settings, musicVolume: v })}
            />
            <SliderField
              label="Sound Effects"
              value={settings.sfxVolume}
              min={0}
              max={1}
              step={0.05}
              display={`${Math.round(settings.sfxVolume * 100)}%`}
              onChange={(v) => onUpdateSettings({ ...settings, sfxVolume: v })}
            />
            <SliderField
              label="Weather & Rain Audio"
              value={settings.weatherVolume}
              min={0}
              max={1}
              step={0.05}
              display={`${Math.round(settings.weatherVolume * 100)}%`}
              onChange={(v) => onUpdateSettings({ ...settings, weatherVolume: v })}
            />
            <SliderField
              label="Days Per Season"
              value={settings.daysPerSeason}
              min={4}
              max={12}
              step={1}
              display={`${settings.daysPerSeason} days`}
              onChange={(v) => onUpdateSettings({ ...settings, daysPerSeason: Math.round(v) })}
            />
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex justify-between items-center">
          <button
            onClick={onReturnToTitle}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-rose-950 border border-white/10 text-xs text-slate-200 cursor-pointer"
          >
            Return to Title Screen
          </button>
          <span className="text-[11px] text-slate-500">
            Progress auto-saves on craft, build, and pause
          </span>
        </div>
      </div>
    </div>
  );
};

const SliderField: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, display, onChange }) => (
  <div>
    <div className="flex justify-between text-slate-300 mb-1">
      <span>{label}</span>
      <span className="font-mono-num">{display}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-amber-400"
    />
  </div>
);
