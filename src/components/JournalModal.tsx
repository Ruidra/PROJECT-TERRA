import React, { useState } from 'react';
import { Award, CheckCircle2, X } from 'lucide-react';
import { ITEMS, RARITY_META } from '../game/data/items';
import { LORE_POINTS, REGION_LIST } from '../game/data/locations';
import { CREATURE_SPECIES, QUESTS } from '../game/data/quests';
import { CreatureSpeciesId, TerraSaveData } from '../game/types/game';

interface Props {
  save: TerraSaveData;
  onClose: () => void;
  onClaimQuest: (questId: string) => void;
}

export const JournalModal: React.FC<Props> = ({ save, onClose, onClaimQuest }) => {
  const [tab, setTab] = useState<'quests' | 'wildlife' | 'locations'>('quests');
  const speciesList = Object.values(CREATURE_SPECIES);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/70">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display font-bold text-xl text-white">Exploration Journal</h2>
            <div className="flex bg-slate-900 p-1 rounded-lg border border-white/10">
              <button
                onClick={() => setTab('quests')}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  tab === 'quests' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Missions ({save.questProgress.completedIds.length}/{QUESTS.length})
              </button>
              <button
                onClick={() => setTab('wildlife')}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  tab === 'wildlife' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Wildlife ({Object.keys(save.discoveredCreatures).length}/{speciesList.length})
              </button>
              <button
                onClick={() => setTab('locations')}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                  tab === 'locations' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Regions & Lore
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto terra-scroll">
          {tab === 'quests' && (
            <div className="space-y-3">
              {QUESTS.map((q) => {
                const completed = save.questProgress.completedIds.includes(q.id);
                const claimed = save.questProgress.claimedIds.includes(q.id);
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      completed
                        ? 'bg-emerald-950/25 border-emerald-500/30'
                        : 'bg-slate-900/80 border-white/10'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {completed && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        <h3 className="font-semibold text-sm text-white">{q.title}</h3>
                        <span className="text-xs font-mono-num text-amber-300">+{q.xpReward} XP</span>
                      </div>
                      <p className="text-xs text-slate-400">{q.description}</p>
                      <div className="text-xs text-teal-300">Objective: {q.objectiveText}</div>
                      {q.rewardItems && (
                        <div className="text-[11px] text-slate-400">
                          Rewards:{' '}
                          {q.rewardItems
                            .map((r) => `${r.quantity}x ${ITEMS[r.itemId]?.name}`)
                            .join(', ')}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0">
                      {claimed ? (
                        <span className="text-xs text-emerald-400 font-semibold">Claimed</span>
                      ) : completed ? (
                        <button
                          onClick={() => onClaimQuest(q.id)}
                          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Claim Reward</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">In Progress</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'wildlife' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {speciesList.map((sp) => {
                const record = save.discoveredCreatures[sp.id as CreatureSpeciesId];
                const rarity = RARITY_META[sp.rarity];
                const aiBadge =
                  sp.behaviorRole === 'territorial_charge'
                    ? { label: 'Territorial Charger', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/30' }
                    : sp.behaviorRole === 'flee'
                      ? { label: 'Flees Threat', cls: 'bg-sky-500/20 text-sky-300 border-sky-400/30' }
                      : { label: 'Active Forager', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' };
                return (
                  <div
                    key={sp.id}
                    className="p-4 rounded-xl bg-slate-900/90 border space-y-2"
                    style={{ borderColor: record ? rarity.border : 'rgba(255,255,255,0.08)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-white">
                          {record ? sp.name : 'Undiscovered Species'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {sp.classification} · <span style={{ color: rarity.color }}>{rarity.label}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${aiBadge.cls}`}>
                          {aiBadge.label}
                        </span>
                        {record && (
                          <span className="text-[11px] font-mono-num text-teal-300">
                            Sightings: {record.sightings}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {record
                        ? sp.description
                        : `Habitat clue: ${sp.habitat}. Approach within 16m to log this creature.`}
                    </p>
                    {record && (
                      <div className="text-[11px] text-slate-400 pt-1 border-t border-white/8">
                        Habitat: {sp.habitat} · Temperament: <span className="capitalize">{sp.temperament}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'locations' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {REGION_LIST.map((reg) => {
                  const known = save.discoveredLocations.includes(reg.id);
                  return (
                    <div
                      key={reg.id}
                      className="p-4 rounded-xl bg-slate-900/85 border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm" style={{ color: known ? reg.color : '#64748B' }}>
                          {known ? reg.name : 'Uncharted Region'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {known ? 'Charted' : 'Undiscovered'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300">
                        {known ? reg.description : 'Explore the Green Valley to uncover this area.'}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <h3 className="font-display font-semibold text-sm text-white mb-2">
                  Field Terminals & Ruins Archives
                </h3>
                <div className="space-y-2">
                  {LORE_POINTS.map((l) => {
                    const known = save.discoveredLocations.includes(l.region);
                    return (
                      <div key={l.id} className="p-3.5 rounded-xl bg-slate-900/75 border border-white/8">
                        <div className="text-xs font-semibold text-amber-300">{l.title}</div>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          {known ? l.content : 'Locate and inspect this terminal in the field to archive its log.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
