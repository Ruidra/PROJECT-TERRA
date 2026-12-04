import React, { useState } from 'react';
import {
  BedDouble,
  Footprints,
  Gift,
  HandHeart,
  Heart,
  Home,
  MessageSquare,
  Music,
  Sofa,
  Sunset,
  Utensils,
  X,
} from 'lucide-react';
import { ITEMS } from '../game/data/items';
import {
  PartnerActionKind,
  PartnerBehaviorMode,
  TerraSaveData,
} from '../game/types/game';
import { ItemIcon } from './ItemIcon';

interface Props {
  save: TerraSaveData;
  partnerActivity: string;
  partnerMode: PartnerBehaviorMode;
  worldTime: number;
  onClose: () => void;
  onAction: (kind: PartnerActionKind) => string | void;
  onGiveGift: (slotIdx: number) => string;
  onOpenFamily?: () => void;
}

export const PartnerModal: React.FC<Props> = ({
  save,
  partnerActivity,
  partnerMode,
  worldTime,
  onClose,
  onAction,
  onGiveGift,
  onOpenFamily,
}) => {
  const partner = save.family.partner;
  const [showGiftPicker, setShowGiftPicker] = useState(false);
  const [speechLine, setSpeechLine] = useState<string>(() => {
    const hour = Math.floor(worldTime);
    if (hour >= 20 || hour < 6) {
      return `The evening air feels peaceful tonight, ${save.characterProfile.name}. Ready to unwind together?`;
    }
    if (hour >= 6 && hour < 10) {
      return `Good morning, ${save.characterProfile.name}! I made warm tea in the kitchen—what are our plans today?`;
    }
    return `It is always good having you nearby, ${save.characterProfile.name}. Want to spend some time together?`;
  });

  const giftableSlots = save.inventory
    .map((inst, idx) => ({ inst, idx }))
    .filter((entry) => entry.inst !== null && ITEMS[entry.inst.itemId] !== undefined);

  const runAction = (kind: PartnerActionKind) => {
    const res = onAction(kind);
    if (typeof res === 'string' && res.length > 0) {
      setSpeechLine(res);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-2xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-white/10 bg-[#0E1318]">
          <div>
            <div className="flex items-center gap-2.5">
              <Heart className="w-5 h-5 text-rose-400" />
              <h2 className="font-display font-bold text-xl text-white">{partner.name}</h2>
              <span className="text-xs font-semibold text-amber-400">
                Life Partner · Homestead
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {partner.personality} · Activity:{' '}
              <span className="text-teal-300">{partnerActivity}</span> · Mood:{' '}
              <span className="capitalize text-amber-300">{partner.mood}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          {/* Relationship & Happiness Meters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0B1015] border border-white/10 rounded-xl p-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300 font-medium">Relationship Bond</span>
                <span className="font-mono-num text-rose-300 font-semibold">
                  {partner.relationship} / 100
                </span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${partner.relationship}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300 font-medium">Happiness</span>
                <span className="font-mono-num text-teal-300 font-semibold">
                  {partner.happiness} / 100
                </span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${partner.happiness}%` }}
                />
              </div>
            </div>

            <div className="sm:col-span-2 text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <span>{partner.bio}</span>
              <span className="text-slate-300">
                Favorites:{' '}
                {partner.favoriteItems.map((id) => ITEMS[id]?.name ?? id).join(', ')}
              </span>
            </div>
          </div>

          {/* Speech Bubble */}
          <div className="bg-[#161F29] border border-rose-400/25 rounded-xl p-4 text-sm text-slate-100 leading-relaxed">
            “{speechLine}”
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
                  Your backpack is empty. Gather berries, herbs, or crystals first.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {giftableSlots.map(({ inst, idx }) => {
                    const def = ITEMS[inst!.itemId]!;
                    const isFav = partner.favoriteItems.includes(def.id);
                    return (
                      <button
                        key={inst!.uid}
                        onClick={() => {
                          const reply = onGiveGift(idx);
                          setSpeechLine(reply);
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

          {/* 10 Real Interactive Partner Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              onClick={() => runAction('talk')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Talk</span>
            </button>

            <button
              onClick={() => runAction('hug')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer"
            >
              <Heart className="w-4 h-4 shrink-0" />
              <span>Hug</span>
            </button>

            <button
              onClick={() => runAction('hold_hands')}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                partnerMode === 'hold_hands'
                  ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                  : 'bg-slate-800 hover:bg-slate-700 border-white/10 text-slate-100'
              }`}
            >
              <HandHeart className="w-4 h-4 shrink-0 text-rose-300" />
              <span>{partnerMode === 'hold_hands' ? 'Release Hands' : 'Hold Hands'}</span>
            </button>

            <button
              onClick={() => runAction('sit_together')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100 text-xs font-medium cursor-pointer"
            >
              <Sofa className="w-4 h-4 shrink-0 text-amber-300" />
              <span>Sit Together</span>
            </button>

            <button
              onClick={() => runAction('eat_together')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100 text-xs font-medium cursor-pointer"
            >
              <Utensils className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>Eat Together</span>
            </button>

            <button
              onClick={() => runAction('dance')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100 text-xs font-medium cursor-pointer"
            >
              <Music className="w-4 h-4 shrink-0 text-teal-300" />
              <span>Dance</span>
            </button>

            <button
              onClick={() => runAction('watch_sunset')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100 text-xs font-medium cursor-pointer"
            >
              <Sunset className="w-4 h-4 shrink-0 text-amber-400" />
              <span>Watch Sunset</span>
            </button>

            <button
              onClick={() => setShowGiftPicker((v) => !v)}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-teal-600/90 hover:bg-teal-500 text-white font-semibold text-xs cursor-pointer"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span>Give Gift</span>
            </button>

            <button
              onClick={() => runAction('sleep_together')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-600/85 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer"
            >
              <BedDouble className="w-4 h-4 shrink-0" />
              <span>Sleep Together</span>
            </button>

            <button
              onClick={() => runAction('toggle_follow')}
              className={`col-span-1 sm:col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border cursor-pointer ${
                partnerMode === 'follow'
                  ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                  : 'bg-slate-800 hover:bg-slate-700 border-white/10 text-slate-100'
              }`}
            >
              <Footprints className="w-4 h-4 shrink-0 text-teal-300" />
              <span>
                {partnerMode === 'follow'
                  ? 'Following You (Click to Resume Routine)'
                  : 'Explore & Walk Together'}
              </span>
            </button>

            <button
              onClick={() => runAction('go_home')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-medium cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0 text-amber-300" />
              <span>Daily Routine</span>
            </button>

            {onOpenFamily && (
              <button
                onClick={onOpenFamily}
                className="col-span-2 sm:col-span-3 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer"
              >
                <Heart className="w-4 h-4 shrink-0 text-rose-400" />
                <span>
                  Family & Kids ({save.family.children.length} {save.family.children.length === 1 ? 'Child' : 'Children'} · Welcome / Raise Family)
                </span>
              </button>
            )}
          </div>

          {/* Shared Memories */}
          {partner.memories.length > 0 && (
            <div className="pt-2 border-t border-white/10">
              <div className="text-[11px] font-semibold text-slate-400 mb-1">
                Shared Homestead Memories
              </div>
              <div className="text-xs text-slate-300 space-y-1 max-h-20 overflow-y-auto">
                {partner.memories.slice(-3).reverse().map((m, i) => (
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
