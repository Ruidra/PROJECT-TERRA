import React, { useState } from 'react';
import { GitBranch, Heart, Home, MapPin, Users, X } from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { getRelationshipLabel, NPCS } from '../game/data/npcs';
import { TerraSaveData } from '../game/types/game';

interface Props {
  save: TerraSaveData;
  worldTime: number;
  onClose: () => void;
}

export const RelationshipsModal: React.FC<Props> = ({ save, worldTime, onClose }) => {
  const [filter, setFilter] = useState<'all' | 'friends' | 'romance' | 'tree'>('all');

  const getScheduleSlot = (workLabel: string) => {
    if (worldTime >= 6 && worldTime < 8.5) return 'Village Plaza (Morning)';
    if (worldTime >= 8.5 && worldTime < 16.5) return workLabel;
    if (worldTime >= 16.5 && worldTime < 21.0) return 'Village Plaza (Evening)';
    return 'Resting at Home';
  };

  const list = NPCS.filter((npc) => {
    const st = save.npcStates[npc.id];
    if (filter === 'friends') return (st?.friendship ?? 0) >= 35;
    if (filter === 'romance') return st?.relationshipStage === 'partner' || st?.relationshipStage === 'spouse';
    return true;
  });

  const spouseNpc = save.family.spouseNpcId
    ? NPCS.find((n) => n.id === save.family.spouseNpcId)
    : NPCS.find((n) => save.npcStates[n.id]?.relationshipStage === 'spouse');
  const partnerNpc = !spouseNpc
    ? NPCS.find((n) => save.npcStates[n.id]?.relationshipStage === 'partner')
    : undefined;
  const householdPartner = save.family.partner;
  const displayedPartnerName =
    spouseNpc?.name ?? partnerNpc?.name ?? householdPartner?.name ?? 'None yet';
  const closeFriends = NPCS.filter(
    (n) =>
      n.id !== spouseNpc?.id &&
      n.id !== partnerNpc?.id &&
      (save.npcStates[n.id]?.friendship ?? 0) >= 60,
  );
  const friends = NPCS.filter(
    (n) =>
      n.id !== spouseNpc?.id &&
      n.id !== partnerNpc?.id &&
      (save.npcStates[n.id]?.friendship ?? 0) >= 35 &&
      (save.npcStates[n.id]?.friendship ?? 0) < 60,
  );
  const acquaintances = NPCS.filter(
    (n) =>
      n.id !== spouseNpc?.id &&
      n.id !== partnerNpc?.id &&
      (save.npcStates[n.id]?.friendship ?? 0) >= 15 &&
      (save.npcStates[n.id]?.friendship ?? 0) < 35,
  );

  const totalPopulation =
    1 + (householdPartner ? 1 : 0) + NPCS.length + save.family.children.length;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                Green Valley Residents & Relationships
              </h2>
              <p className="text-xs text-slate-400">
                Visit villagers in the Plaza (14, -8) to talk, give gifts, and build lifelong bonds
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

        {/* Household & Settlement Summary Strip */}
        <div className="px-6 py-2.5 border-b border-white/10 bg-[#0A0F14] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Users className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span>
              Population:{' '}
              <strong className="font-mono-num text-white">{totalPopulation}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Home className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              Home:{' '}
              <strong className="text-white">
                {save.home.owned ? save.home.name : 'Starter Camp'}
              </strong>
            </span>
          </div>
          <div className="text-slate-300 truncate">
            Spouse / Partner:{' '}
            <strong className="text-rose-300">{displayedPartnerName}</strong>
          </div>
          <div className="text-slate-300 sm:text-right">
            Credits:{' '}
            <strong className="font-mono-num text-amber-300">{save.credits} TC</strong>
          </div>
        </div>

        <div className="px-6 py-3 border-b border-white/10 bg-[#0E1318] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: `All Villagers (${NPCS.length})` },
                { id: 'friends', label: 'Friends (35+ Trust)' },
                { id: 'romance', label: 'Partners & Family' },
                { id: 'tree', label: 'Family & Social Tree' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5 ${
                  filter === tab.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {tab.id === 'tree' && <GitBranch className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-400 font-mono-num">
            Village Plaza Center: X 14, Z -8
          </div>
        </div>

        <div className="p-6 overflow-y-auto">
          {filter === 'tree' ? (
            <div className="space-y-5">
              {/* Core Household Node */}
              <div className="bg-[#0B1015] border border-amber-400/25 rounded-xl p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-3">
                  Immediate Household
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="bg-[#141C24] border border-white/15 rounded-xl px-4 py-3 min-w-[180px]">
                    <div className="text-[11px] text-teal-300 font-medium">Pioneer (You)</div>
                    <div className="font-display font-bold text-base text-white">
                      {save.characterProfile.name}
                    </div>
                    <div className="text-[11px] text-slate-400 capitalize">
                      Level <span className="font-mono-num">{save.level}</span> ·{' '}
                      {save.job.profession === 'unemployed' ? 'Explorer' : save.job.profession}
                    </div>
                  </div>

                  <div className="text-slate-500 text-sm font-mono-num">—</div>

                  {spouseNpc || partnerNpc || householdPartner ? (
                    <div className="bg-[#141C24] border border-rose-400/35 rounded-xl px-4 py-3 min-w-[210px]">
                      <div className="flex items-center gap-1.5 text-[11px] text-rose-300 font-medium">
                        <Heart className="w-3 h-3" />
                        <span>{spouseNpc ? 'Spouse' : 'Life Partner'}</span>
                      </div>
                      <div className="font-display font-bold text-base text-white">
                        {(spouseNpc ?? partnerNpc)?.name ?? householdPartner.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {(spouseNpc ?? partnerNpc)?.role ?? householdPartner.personality}
                        {save.family.marriedDay ? ` · Together since Day ${save.family.marriedDay}` : ''}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#121820] border border-dashed border-white/15 rounded-xl px-4 py-3 text-xs text-slate-400 max-w-xs">
                      No partner or spouse yet. Reach 70+ Trust with an adult villager to begin a
                      partnership, and 85+ Trust to celebrate marriage.
                    </div>
                  )}
                </div>

                {save.family.children.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <div className="text-[11px] text-slate-400 mb-2">Children</div>
                    <div className="flex flex-wrap gap-2.5">
                      {save.family.children.map((child) => (
                        <div
                          key={child.id}
                          className="bg-[#141C24] border border-white/10 rounded-lg px-3 py-2 text-xs"
                        >
                          <div className="font-semibold text-white">{child.name}</div>
                          <div className="text-slate-400 capitalize">
                            {child.stage.replace('_', ' ')} · Age {child.ageDays}d
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Extended Social Circles */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    { title: 'Close Friends (60+)', items: closeFriends, accent: 'border-teal-400/30' },
                    { title: 'Friends (35–59)', items: friends, accent: 'border-amber-400/25' },
                    { title: 'Acquaintances (15–34)', items: acquaintances, accent: 'border-white/10' },
                  ] as const
                ).map((tier) => (
                  <div
                    key={tier.title}
                    className={`bg-[#0B1015] border ${tier.accent} rounded-xl p-4 space-y-2.5`}
                  >
                    <div className="text-xs font-semibold text-slate-200">{tier.title}</div>
                    {tier.items.length === 0 ? (
                      <div className="text-xs text-slate-500">None in this tier yet.</div>
                    ) : (
                      <div className="space-y-2">
                        {tier.items.map((n) => (
                          <div
                            key={n.id}
                            className="flex items-center justify-between text-xs bg-[#121922] rounded-lg px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="text-white font-medium truncate">{n.name}</div>
                              <div className="text-[10px] text-slate-400 truncate">{n.role}</div>
                            </div>
                            <span className="font-mono-num text-teal-300 ml-2">
                              {save.npcStates[n.id]?.friendship ?? 0}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : list.length === 0 && filter !== 'romance' ? (
            <div className="text-center py-10 text-sm text-slate-400">
              No residents match this filter yet. Visit the Valley Village Plaza and talk with neighbors!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(filter === 'romance' || filter === 'all') && householdPartner && (
                <div className="bg-[#0B1015] border border-rose-400/30 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-base text-white">
                          {householdPartner.name}
                        </span>
                        <Heart className="w-3.5 h-3.5 text-rose-400" />
                      </div>
                      <div className="text-xs text-slate-400">
                        Life Partner · {householdPartner.personality}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-rose-300">Homestead</span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{householdPartner.bio}</p>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Relationship & Happiness</span>
                      <span className="font-mono-num text-rose-300">
                        {householdPartner.relationship}/100 · Happy {householdPartner.happiness}/100
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-amber-400"
                        style={{ width: `${householdPartner.relationship}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-400" />
                      {householdPartner.currentActivity}
                    </span>
                    <span className="capitalize">Mood: {householdPartner.mood}</span>
                  </div>

                  <div className="text-[11px] text-slate-400">
                    Favorite Gifts:{' '}
                    <span className="text-slate-200">
                      {householdPartner.favoriteItems.map((id) => ITEMS[id]?.name ?? id).join(', ')}
                    </span>
                  </div>
                </div>
              )}
              {list.map((npc) => {
                const st = save.npcStates[npc.id];
                const friendship = st?.friendship ?? 0;
                const stageLabel = st ? getRelationshipLabel(st.relationshipStage) : 'Stranger';
                const isPartner =
                  st?.relationshipStage === 'partner' || st?.relationshipStage === 'spouse';

                return (
                  <div
                    key={npc.id}
                    className="bg-[#0B1015] border border-white/10 rounded-xl p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-base text-white">
                            {npc.name}
                          </span>
                          {isPartner && <Heart className="w-3.5 h-3.5 text-rose-400" />}
                        </div>
                        <div className="text-xs text-slate-400">{npc.role}</div>
                      </div>
                      <span className="text-xs font-semibold text-amber-400">{stageLabel}</span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{npc.bio}</p>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-400">Trust</span>
                        <span className="font-mono-num text-teal-300">{friendship} / 100</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-teal-400 to-amber-400"
                          style={{ width: `${friendship}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-teal-400" />
                        {getScheduleSlot(npc.workLabel)}
                      </span>
                      <span className="capitalize">Mood: {st?.mood ?? 'content'}</span>
                    </div>

                    <div className="text-[11px] text-slate-400">
                      Favorite Gifts:{' '}
                      <span className="text-slate-200">
                        {npc.favoriteItems.map((id) => ITEMS[id]?.name ?? id).join(', ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
