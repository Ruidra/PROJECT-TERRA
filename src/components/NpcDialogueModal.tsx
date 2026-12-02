import React, { useState } from 'react';
import { Gift, Heart, MessageSquare, Sparkles, Users, X } from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { getRelationshipLabel, NPCS } from '../game/data/npcs';
import { NpcRuntimeState, TerraSaveData } from '../game/types/game';
import { ItemIcon } from './ItemIcon';

interface Props {
  npcId: string;
  activityLabel: string;
  save: TerraSaveData;
  onClose: () => void;
  onChat: (npcId: string, kind: 'casual' | 'work' | 'interests' | 'hangout') => string;
  onGiveGift: (npcId: string, inventorySlotIdx: number) => string;
  onAdvanceRelationship: (npcId: string, target: 'partner' | 'spouse') => string;
}

export const NpcDialogueModal: React.FC<Props> = ({
  npcId,
  activityLabel,
  save,
  onClose,
  onChat,
  onGiveGift,
  onAdvanceRelationship,
}) => {
  const npc = NPCS.find((n) => n.id === npcId);
  const state: NpcRuntimeState | undefined = save.npcStates[npcId];
  const [showGiftPicker, setShowGiftPicker] = useState(false);

  const [dialogueLine, setDialogueLine] = useState<string>(() => {
    if (!npc) return '';
    if (state && (state.relationshipStage === 'partner' || state.relationshipStage === 'spouse') && npc.partnerLines.length > 0) {
      return npc.partnerLines[0];
    }
    if (state && state.friendship >= 35 && npc.friendLines.length > 0) {
      return npc.friendLines[0];
    }
    return npc.greetings[0] ?? 'Hello!';
  });

  if (!npc || !state) return null;

  const giftableSlots = save.inventory
    .map((inst, idx) => ({ inst, idx }))
    .filter((entry) => entry.inst !== null && ITEMS[entry.inst.itemId] !== undefined);

  const hasSpouseElsewhere = Object.values(save.npcStates).some(
    (s) => s.id !== npc.id && s.relationshipStage === 'spouse',
  );
  const canBecomePartner =
    npc.canRomance &&
    state.relationshipStage === 'close_friend' &&
    state.friendship >= 70;
  const canProposeMarriage =
    npc.canRomance &&
    state.relationshipStage === 'partner' &&
    state.friendship >= 85 &&
    !hasSpouseElsewhere;

  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-2xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-white/10 bg-[#0E1318]">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display font-bold text-xl text-white">{npc.name}</h2>
              <span className="text-xs font-semibold text-amber-400">
                {getRelationshipLabel(state.relationshipStage)}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {npc.role} · Activity: {activityLabel} · Mood:{' '}
              <span className="capitalize text-teal-300">{state.mood}</span>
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
          {/* Friendship Progress */}
          <div className="bg-[#0B1015] border border-white/10 rounded-xl px-4 py-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 font-medium">
                Trust & Friendship ({npc.personality})
              </span>
              <span className="font-mono-num text-amber-300 font-semibold">
                {state.friendship} / 100
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-400 to-amber-400 transition-all duration-300"
                style={{ width: `${state.friendship}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
              <span>Interests: {npc.interests.join(', ')}</span>
              <span>
                Likes:{' '}
                {npc.favoriteItems
                  .map((id) => ITEMS[id]?.name ?? id)
                  .join(', ')}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">{npc.bio}</p>
          </div>

          {/* Speech Bubble */}
          <div className="bg-[#161F29] border border-amber-400/25 rounded-xl p-4 text-sm text-slate-100 leading-relaxed">
            “{dialogueLine}”
          </div>

          {/* Gift Picker Drawer */}
          {showGiftPicker && (
            <div className="bg-[#0B1015] border border-teal-400/30 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-teal-300">
                  Select an item from your Backpack to Gift
                </span>
                <button
                  onClick={() => setShowGiftPicker(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              {giftableSlots.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">
                  Your backpack is empty. Gather berries, leaves, wood, or crystals first.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {giftableSlots.map(({ inst, idx }) => {
                    const def = ITEMS[inst!.itemId]!;
                    const isFav = npc.favoriteItems.includes(def.id);
                    return (
                      <button
                        key={inst!.uid}
                        onClick={() => {
                          const reply = onGiveGift(npc.id, idx);
                          setDialogueLine(reply);
                          setShowGiftPicker(false);
                        }}
                        className="flex items-center gap-2 p-2 rounded-lg bg-[#121922] hover:bg-slate-800 border border-white/10 text-left cursor-pointer"
                      >
                        <ItemIcon itemId={def.id} size={22} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs text-slate-100 truncate">{def.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono-num">
                            x{inst!.quantity} {isFav ? '· Favorite' : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Dialogue & Relationship Action Choices */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={() => setDialogueLine(onChat(npc.id, 'casual'))}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Have Friendly Conversation (+5)</span>
            </button>

            <button
              onClick={() => setDialogueLine(onChat(npc.id, 'work'))}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10 font-medium text-xs cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-teal-400" />
              <span>Ask About Work & Valley Tips (+3)</span>
            </button>

            <button
              onClick={() => setDialogueLine(onChat(npc.id, 'interests'))}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10 font-medium text-xs cursor-pointer"
            >
              <Heart className="w-4 h-4 text-amber-300" />
              <span>Discuss Shared Interests (+6)</span>
            </button>

            <button
              onClick={() => setShowGiftPicker((v) => !v)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600/90 hover:bg-teal-500 text-white font-semibold text-xs cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              <span>Give Gift from Backpack</span>
            </button>

            <button
              disabled={state.friendship < 35}
              onClick={() => setDialogueLine(onChat(npc.id, 'hangout'))}
              className={`sm:col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border ${
                state.friendship >= 35
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-white/15 cursor-pointer'
                  : 'bg-slate-900/60 text-slate-500 border-white/5 cursor-not-allowed'
              }`}
            >
              <Users className="w-4 h-4 text-amber-300" />
              <span>
                {state.friendship >= 35
                  ? 'Spend Quality Time (+10)'
                  : 'Quality Time (Need 35 Trust)'}
              </span>
            </button>

            {canBecomePartner && (
              <button
                onClick={() => setDialogueLine(onAdvanceRelationship(npc.id, 'partner'))}
                className="sm:col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer"
              >
                <Heart className="w-4 h-4" />
                <span>Share Deeper Feelings (Become Partners)</span>
              </button>
            )}

            {canProposeMarriage && (
              <button
                onClick={() => setDialogueLine(onAdvanceRelationship(npc.id, 'spouse'))}
                className="sm:col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                <Heart className="w-4 h-4" />
                <span>Propose Marriage & Celebrate Partnership</span>
              </button>
            )}
          </div>

          {/* Shared Memories */}
          {state.memories.length > 0 && (
            <div className="pt-1 border-t border-white/10">
              <div className="text-[11px] font-semibold text-slate-400 mb-1">
                Recent Shared Memories
              </div>
              <div className="text-xs text-slate-300 space-y-1 max-h-20 overflow-y-auto">
                {state.memories.slice(-3).reverse().map((m, i) => (
                  <div key={i} className="truncate">
                    · {m}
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
