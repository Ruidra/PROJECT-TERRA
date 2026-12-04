import React, { useEffect, useState } from 'react';
import {
  Baby,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Heart,
  ListChecks,
  MessageCircleWarning,
  Moon,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  CharacterGender,
  ChildGrowthStage,
  FamilyChildMember,
  TerraSaveData,
} from '../game/types/game';
import { isTimeOutActive } from '../game/systems/childSystem';

export type ChildNurtureAction = 'feed' | 'play' | 'praise' | 'teach';
export type ChildDisciplineAction = 'time_out' | 'chores' | 'gentle_scold' | 'early_bedtime';

interface Props {
  save: TerraSaveData;
  worldTime: number;
  initialChildId?: string | null;
  onClose: () => void;
  onWelcomeChild: (name: string, gender: CharacterGender, startStage: 'baby' | 'toddler') => void;
  onNurtureChild: (childId: string, action: ChildNurtureAction) => string;
  onDisciplineChild: (childId: string, action: ChildDisciplineAction) => string;
  onTakeFamilyPhoto: () => void;
  onCelebrateFamilyDinner: () => void;
}

const STAGE_LABEL: Record<ChildGrowthStage, string> = {
  baby: 'Baby',
  toddler: 'Toddler',
  young_child: 'Young Child',
  older_child: 'Older Child',
  teenager: 'Teenager',
};

export const FamilyModal: React.FC<Props> = ({
  save,
  worldTime,
  initialChildId = null,
  onClose,
  onWelcomeChild,
  onNurtureChild,
  onDisciplineChild,
  onTakeFamilyPhoto,
  onCelebrateFamilyDinner,
}) => {
  const children = save.family.children;
  const [selectedId, setSelectedId] = useState<string | null>(
    initialChildId ?? children[0]?.id ?? null,
  );
  const [showAddForm, setShowAddForm] = useState(children.length === 0);
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<CharacterGender>('female');
  const [startStage, setStartStage] = useState<'baby' | 'toddler'>('baby');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialChildId) {
      setSelectedId(initialChildId);
    } else if (!selectedId && children[0]) {
      setSelectedId(children[0].id);
    }
  }, [initialChildId, children, selectedId]);

  const activeChild: FamilyChildMember | null =
    children.find((c) => c.id === selectedId) ?? children[0] ?? null;

  const partner = save.family.partner;
  const avgChildHappy =
    children.length > 0
      ? children.reduce((acc, c) => acc + c.needs.happiness, 0) / children.length
      : partner.happiness;
  const avgObedience =
    children.length > 0
      ? children.reduce((acc, c) => acc + (c.obedience ?? 82), 0) / children.length
      : 90;
  const harmonyScore = Math.round(
    (partner.relationship + partner.happiness + avgChildHappy + avgObedience) / 4,
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim() || (newGender === 'female' ? 'Lily' : 'Leo');
    onWelcomeChild(cleaned, newGender, startStage);
    setNewName('');
    setShowAddForm(false);
    setFeedback(`${cleaned} has joined your Green Valley Homestead family!`);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/65">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0E1318]">
          <div className="flex items-center gap-3">
            <Heart className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <h2 className="font-display font-bold text-xl text-white">
                Happy Family & Raising Kids
              </h2>
              <div className="text-xs text-slate-400">
                {save.characterProfile.name} & {partner.name} ·{' '}
                <span className="text-amber-300 font-semibold">
                  Family Harmony {harmonyScore}%
                </span>{' '}
                · {children.length}/4 Children
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Family Overview Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B1015] border border-white/10 rounded-xl p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  onTakeFamilyPhoto();
                  setFeedback('Captured a warm family portrait for your Homestead album!');
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-medium text-slate-100 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-sky-300" />
                <span>Take Family Portrait</span>
              </button>
              <button
                onClick={() => {
                  onCelebrateFamilyDinner();
                  setFeedback('Shared a joyful Homestead family meal together!');
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Family Celebration Meal</span>
              </button>
            </div>
            {children.length < 4 && (
              <button
                onClick={() => setShowAddForm((v) => !v)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                <Baby className="w-4 h-4" />
                <span>{showAddForm ? 'Hide Form' : 'Welcome / Adopt Child'}</span>
              </button>
            )}
          </div>

          {feedback && (
            <div className="bg-[#16212C] border border-teal-400/35 rounded-xl px-4 py-2.5 text-xs text-teal-200 flex items-center justify-between">
              <span>{feedback}</span>
              <button
                onClick={() => setFeedback(null)}
                className="text-slate-400 hover:text-white ml-3 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Welcome New Child Form */}
          {showAddForm && children.length < 4 && (
            <form
              onSubmit={handleCreate}
              className="bg-[#0B1015] border border-amber-400/30 rounded-xl p-4 space-y-3"
            >
              <div className="text-sm font-semibold text-amber-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>Grow Your Green Valley Family</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Child Name</label>
                  <input
                    type="text"
                    maxLength={18}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={newGender === 'female' ? 'e.g. Lily' : 'e.g. Leo'}
                    className="w-full px-3 py-2 rounded-lg bg-[#141C25] border border-white/12 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Boy / Girl</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNewGender('female')}
                      className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        newGender === 'female'
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-slate-800 border-white/10 text-slate-300'
                      }`}
                    >
                      Girl
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewGender('male')}
                      className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        newGender === 'male'
                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                          : 'bg-slate-800 border-white/10 text-slate-300'
                      }`}
                    >
                      Boy
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Starting Stage</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStartStage('baby')}
                      className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        startStage === 'baby'
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-800 border-white/10 text-slate-300'
                      }`}
                    >
                      Baby (Cradle)
                    </button>
                    <button
                      type="button"
                      onClick={() => setStartStage('toddler')}
                      className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        startStage === 'toddler'
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-800 border-white/10 text-slate-300'
                      }`}
                    >
                      Toddler (Walks)
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  Welcome Into Family
                </button>
              </div>
            </form>
          )}

          {/* Children List & Detail View */}
          {children.length === 0 ? (
            <div className="text-center py-8 bg-[#0B1015] border border-white/10 rounded-xl px-4">
              <Baby className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <div className="text-sm font-semibold text-white">No Children in Homestead Yet</div>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                Use “Welcome / Adopt Child” above to raise children in 3D inside Green Valley Homestead, guide their habits, and grow together across stages!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Selector Column */}
              <div className="space-y-2">
                {children.map((c) => {
                  const isSelected = activeChild?.id === c.id;
                  const misbehaving = Boolean(c.mischiefReason);
                  const inTimeOut = isTimeOutActive(worldTime, c.timeOutUntilTime);
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#19232E] border-amber-400/60'
                          : 'bg-[#0B1015] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-white truncate">{c.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {STAGE_LABEL[c.stage]}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
                        <span>Day {c.ageDays} old</span>
                        <span className="font-mono-num text-teal-300">
                          Listen {Math.round(c.obedience ?? 82)}%
                        </span>
                      </div>
                      {misbehaving && (
                        <div className="mt-1.5 text-[11px] text-rose-300 font-medium flex items-center gap-1">
                          <MessageCircleWarning className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Not Listening!</span>
                        </div>
                      )}
                      {inTimeOut && !misbehaving && (
                        <div className="mt-1.5 text-[11px] text-sky-300 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>In Time-Out Corner</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Child Details, Nurturing & Gentle Discipline */}
              {activeChild && (
                <div className="md:col-span-2 bg-[#0B1015] border border-white/10 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-lg text-white">
                          {activeChild.name}
                        </h3>
                        <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">
                          {STAGE_LABEL[activeChild.stage]}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {activeChild.personality} · Favorite Toy: {activeChild.favoriteToy} · Chores Done:{' '}
                        <span className="text-slate-200 font-mono-num">
                          {activeChild.choresCompleted ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mischief / Listening Alert */}
                  {activeChild.mischiefReason ? (
                    <div className="bg-rose-950/45 border border-rose-500/40 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                      <MessageCircleWarning className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-rose-200">
                          Not Listening Right Now: “{activeChild.mischiefReason}”
                        </div>
                        <div className="text-rose-300/80 mt-0.5">
                          Use calm parenting below—give a Time-Out, Assign Chores, Gentle Firm Talk, or Early Bedtime—to teach good habits!
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-emerald-950/35 border border-emerald-500/30 rounded-xl p-2.5 flex items-center gap-2 text-xs text-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        {isTimeOutActive(worldTime, activeChild.timeOutUntilTime)
                          ? `${activeChild.name} is reflecting quietly in the Time-Out corner.`
                          : `${activeChild.name} is listening well and playing happily.`}
                      </span>
                    </div>
                  )}

                  {/* Needs & Obedience Bars */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px]">
                    <StatMeter label="Happiness" value={activeChild.needs.happiness} color="bg-rose-400" />
                    <StatMeter
                      label="Listening / Obedience"
                      value={activeChild.obedience ?? 82}
                      color="bg-amber-400"
                    />
                    <StatMeter label="Hunger" value={activeChild.needs.hunger} color="bg-emerald-400" />
                    <StatMeter label="Sleep" value={activeChild.needs.sleep} color="bg-indigo-400" />
                    <StatMeter label="Attention" value={activeChild.needs.attention} color="bg-sky-400" />
                    <div className="bg-[#121922] rounded-lg px-2.5 py-1.5 border border-white/8 flex flex-col justify-center">
                      <span className="text-slate-400 text-[10px]">Skills</span>
                      <span className="text-slate-200 font-mono-num">
                        Cur {activeChild.skills.curiosity} · Cre {activeChild.skills.creativity} · Kind {activeChild.skills.kindness}
                      </span>
                    </div>
                  </div>

                  {/* Nurturing Actions */}
                  <div>
                    <div className="text-[11px] font-semibold text-teal-300 uppercase tracking-wider mb-2">
                      Care & Nurturing
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        onClick={() => setFeedback(onNurtureChild(activeChild.id, 'feed'))}
                        className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Utensils className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Feed Meal</span>
                      </button>
                      <button
                        onClick={() => setFeedback(onNurtureChild(activeChild.id, 'play'))}
                        className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Play Together</span>
                      </button>
                      <button
                        onClick={() => setFeedback(onNurtureChild(activeChild.id, 'praise'))}
                        className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 text-rose-400" />
                        <span>Praise & Hug</span>
                      </button>
                      <button
                        onClick={() => setFeedback(onNurtureChild(activeChild.id, 'teach'))}
                        className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-sky-300" />
                        <span>Read & Teach</span>
                      </button>
                    </div>
                  </div>

                  {/* Non-Violent Parenting Discipline Actions */}
                  {activeChild.stage !== 'baby' && (
                    <div>
                      <div className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider mb-2">
                        Parenting & Discipline (When Not Listening)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button
                          onClick={() => setFeedback(onDisciplineChild(activeChild.id, 'time_out'))}
                          className="px-2.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Time-Out</span>
                        </button>
                        <button
                          onClick={() => setFeedback(onDisciplineChild(activeChild.id, 'chores'))}
                          className="px-2.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ListChecks className="w-3.5 h-3.5" />
                          <span>Assign Chores</span>
                        </button>
                        <button
                          onClick={() => setFeedback(onDisciplineChild(activeChild.id, 'gentle_scold'))}
                          className="px-2.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircleWarning className="w-3.5 h-3.5" />
                          <span>Firm Talk</span>
                        </button>
                        <button
                          onClick={() => setFeedback(onDisciplineChild(activeChild.id, 'early_bedtime'))}
                          className="px-2.5 py-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/35 text-xs text-indigo-200 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Moon className="w-3.5 h-3.5" />
                          <span>Early Bedtime</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Family Photo Album */}
          {save.family.photos.length > 0 && (
            <div className="bg-[#0B1015] border border-white/10 rounded-xl p-4">
              <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-sky-300" />
                <span>Homestead Family Photo Album ({save.family.photos.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-28 overflow-y-auto">
                {save.family.photos.slice(-6).reverse().map((ph) => (
                  <div
                    key={ph.id}
                    className="bg-[#121922] border border-white/8 rounded-lg px-3 py-2 text-xs"
                  >
                    <div className="font-semibold text-white truncate">{ph.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      Day {ph.dayCount} · {ph.locationName} · {ph.members.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatMeter: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="bg-[#121922] rounded-lg px-2.5 py-1.5 border border-white/8">
      <div className="flex justify-between text-slate-300 mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono-num font-semibold">{pct}%</span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-200`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
