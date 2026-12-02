import React, { useState } from 'react';
import { User, X } from 'lucide-react';
import {
  HAIR_COLORS,
  NPCS,
  OUTFIT_COLORS,
  SKIN_TONES,
} from '../game/data/npcs';
import {
  CharacterExpression,
  CharacterGender,
  CharacterProfile,
  FaceStyle,
  HairStyle,
  OutfitStyle,
  PlayerPose,
  TerraSaveData,
} from '../game/types/game';

interface Props {
  save: TerraSaveData;
  currentPose: PlayerPose;
  onClose: () => void;
  onSaveProfile: (profile: CharacterProfile) => void;
  onSetPose: (pose: PlayerPose) => void;
}

const FACE_STYLES: { id: FaceStyle; label: string }[] = [
  { id: 'warm', label: 'Warm' },
  { id: 'keen', label: 'Keen' },
  { id: 'gentle', label: 'Gentle' },
  { id: 'bright', label: 'Bright' },
];

const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'short_crop', label: 'Short Crop' },
  { id: 'long_waves', label: 'Long Waves' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'curly_bob', label: 'Curly Bob' },
  { id: 'ranger_sweep', label: 'Ranger Sweep' },
];

const OUTFIT_STYLES: { id: OutfitStyle; label: string }[] = [
  { id: 'pioneer', label: 'Pioneer Jacket' },
  { id: 'meadow', label: 'Meadow Tunic' },
  { id: 'artisan', label: 'Artisan Vest' },
  { id: 'nomad', label: 'Nomad Coat' },
];

const EXPRESSIONS: { id: CharacterExpression; label: string }[] = [
  { id: 'neutral', label: 'Calm' },
  { id: 'happy', label: 'Happy' },
  { id: 'focused', label: 'Focused' },
  { id: 'tired', label: 'Tired' },
];

export const CharacterModal: React.FC<Props> = ({
  save,
  currentPose,
  onClose,
  onSaveProfile,
  onSetPose,
}) => {
  const [draft, setDraft] = useState<CharacterProfile>(() => ({
    ...save.characterProfile,
  }));

  const spouseNpc = NPCS.find(
    (n) => save.npcStates[n.id]?.relationshipStage === 'spouse',
  );
  const partnerNpc = NPCS.find(
    (n) => save.npcStates[n.id]?.relationshipStage === 'partner',
  );
  const friendsCount = Object.values(save.npcStates).filter(
    (s) => s.friendship >= 35,
  ).length;

  const update = <K extends keyof CharacterProfile>(key: K, val: CharacterProfile[K]) => {
    const next = { ...draft, [key]: val };
    setDraft(next);
    onSaveProfile(next);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                Character Profile & Customization
              </h2>
              <p className="text-xs text-slate-400">
                Customize appearance, facial expression, and character posture in real time
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Identity, Gender, Skin, Face, Expression */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Character Name
              </label>
              <input
                type="text"
                maxLength={24}
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
                onBlur={() => {
                  if (!draft.name.trim()) update('name', 'Pioneer');
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1015] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Body Style
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['female', 'male'] as CharacterGender[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => update('gender', g)}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                      draft.gender === g
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-[#0B1015] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Skin Tone
              </label>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map((s) => (
                  <button
                    key={s.id}
                    title={s.label}
                    onClick={() => update('skinTone', s.hex)}
                    className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition-transform ${
                      draft.skinTone === s.hex
                        ? 'border-amber-400 scale-110'
                        : 'border-white/15'
                    }`}
                    style={{ backgroundColor: s.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Face Features
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {FACE_STYLES.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => update('faceStyle', f.id)}
                    className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                      draft.faceStyle === f.id
                        ? 'bg-teal-600 text-white border-teal-400'
                        : 'bg-[#0B1015] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Facial Expression & Emotion
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {EXPRESSIONS.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => update('expression', ex.id)}
                    className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                      draft.expression === ex.id
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-[#0B1015] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Character Posture
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['standing', 'sitting', 'sleeping'] as PlayerPose[]).map((pose) => (
                  <button
                    key={pose}
                    onClick={() => onSetPose(pose)}
                    className={`py-2 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                      currentPose === pose
                        ? 'bg-teal-600 text-white border-teal-400 font-semibold'
                        : 'bg-[#0B1015] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {pose}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Hair, Outfit & Life Summary */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Hairstyle
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {HAIR_STYLES.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => update('hairStyle', h.id)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium border text-left cursor-pointer ${
                      draft.hairStyle === h.id
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-[#0B1015] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Hair Color
              </label>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLORS.map((hc) => (
                  <button
                    key={hc.id}
                    title={hc.label}
                    onClick={() => update('hairColor', hc.hex)}
                    className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition-transform ${
                      draft.hairColor === hc.hex
                        ? 'border-amber-400 scale-110'
                        : 'border-white/15'
                    }`}
                    style={{ backgroundColor: hc.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Casual Outfit Style
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {OUTFIT_STYLES.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => update('outfitStyle', o.id)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium border text-left cursor-pointer ${
                      draft.outfitStyle === o.id
                        ? 'bg-teal-600 text-white border-teal-400 font-semibold'
                        : 'bg-[#0B1015] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Outfit Primary Color
              </label>
              <div className="flex flex-wrap gap-2">
                {OUTFIT_COLORS.map((oc) => (
                  <button
                    key={oc.id}
                    title={oc.label}
                    onClick={() => update('outfitColor', oc.hex)}
                    className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition-transform ${
                      draft.outfitColor === oc.hex
                        ? 'border-amber-400 scale-110'
                        : 'border-white/15'
                    }`}
                    style={{ backgroundColor: oc.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Life & Settlement Summary Card */}
            <div className="bg-[#0B1015] border border-white/10 rounded-xl p-4 space-y-2 text-xs">
              <div className="font-semibold text-amber-400">Life Profile Summary</div>
              <div className="grid grid-cols-2 gap-y-1.5 text-slate-300">
                <span className="text-slate-400">Resident</span>
                <span className="font-medium text-right">{draft.name || 'Pioneer'}</span>
                <span className="text-slate-400">Day / Level</span>
                <span className="font-mono-num text-right">
                  Day {save.dayCount} · Lv.{save.level}
                </span>
                <span className="text-slate-400">Terra Credits</span>
                <span className="font-mono-num text-right text-amber-300">
                  {save.credits} TC
                </span>
                <span className="text-slate-400">Valley Friends</span>
                <span className="font-mono-num text-right">{friendsCount} / {NPCS.length}</span>
                <span className="text-slate-400">Relationship</span>
                <span className="text-right text-teal-300">
                  {spouseNpc
                    ? `Married to ${spouseNpc.name}`
                    : partnerNpc
                      ? `Partner: ${partnerNpc.name}`
                      : 'Independent Pioneer'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-white/10 bg-[#0E1318] flex items-center justify-between text-xs">
          <span className="text-slate-400">
            Changes update your 3D character model immediately and save automatically.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
