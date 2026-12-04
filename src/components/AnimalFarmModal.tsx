import React, { useMemo, useState } from 'react';
import {
  Award,
  Droplets,
  Heart,
  Home,
  Package,
  PawPrint,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Utensils,
} from 'lucide-react';
import {
  ANIMAL_PRODUCT_SELL_VALUES,
  ANIMAL_SHOP_CATALOG,
  FARM_ANIMAL_CATALOG,
  PET_CATALOG,
} from '../game/data/animals';
import { ITEMS } from '../game/data/items';
import {
  AnimalAnimState,
  DomesticPet,
  FarmAnimalSpeciesId,
  PetCommandKind,
  PetSpeciesId,
  TerraSaveData,
} from '../game/types/game';
import { ItemIcon } from './ItemIcon';

export type FarmModalTab = 'pets' | 'shop' | 'farm' | 'storage';

interface Props {
  save: TerraSaveData;
  initialTab?: FarmModalTab;
  initialSelectedPetId?: string | null;
  initialSelectedFarmId?: string | null;
  onClose: () => void;
  onTriggerAnimalAnim: (id: string, anim: AnimalAnimState, durationSec?: number) => void;
  onPetAction: (
    petId: string,
    action: 'pet' | 'feed' | 'water' | 'play' | 'follow' | 'sit' | 'routine' | 'vet',
  ) => void;
  onTrainPet: (petId: string, command: PetCommandKind) => void;
  onRenamePet: (petId: string, nextName: string) => void;
  onAdoptPet: (
    species: PetSpeciesId,
    breedIdx: number,
    customName: string,
  ) => void;
  onBuyShopItem: (itemId: string) => void;
  onBuyFarmAnimal: (
    species: FarmAnimalSpeciesId,
    variantIdx: number,
    customName: string,
  ) => void;
  onFarmAnimalAction: (
    animalId: string,
    action: 'collect' | 'brush' | 'feed' | 'water' | 'sell',
  ) => void;
  onBreedLivestock: (species: FarmAnimalSpeciesId) => void;
  onFacilityAction: (
    action: 'refill_feed_hay' | 'refill_feed_credits' | 'refill_water' | 'clean_shelter' | 'collect_all' | 'vet_all',
  ) => void;
  onTransferToFarmStorage: (playerSlotIdx: number) => void;
  onTransferFromFarmStorage: (storageIdx: number) => void;
  onSellFromStorage: (storageIdx: number) => void;
  onSellAllProduce: () => void;
}

const PET_SPECIES_ORDER: PetSpeciesId[] = [
  'dog',
  'cat',
  'rabbit',
  'parrot',
  'songbird',
  'fox',
  'turtle',
];
const FARM_SPECIES_ORDER: FarmAnimalSpeciesId[] = [
  'chicken',
  'duck',
  'goose',
  'cow',
  'goat',
  'sheep',
  'alpaca',
  'pig',
  'horse',
];

export const AnimalFarmModal: React.FC<Props> = ({
  save,
  initialTab = 'pets',
  initialSelectedPetId = null,
  initialSelectedFarmId = null,
  onClose,
  onTriggerAnimalAnim,
  onPetAction,
  onTrainPet,
  onRenamePet,
  onAdoptPet,
  onBuyShopItem,
  onBuyFarmAnimal,
  onFarmAnimalAction,
  onBreedLivestock,
  onFacilityAction,
  onTransferToFarmStorage,
  onTransferFromFarmStorage,
  onSellFromStorage,
  onSellAllProduce,
}) => {
  const [tab, setTab] = useState<FarmModalTab>(initialTab);
  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialSelectedPetId ?? save.pets[0]?.id ?? '',
  );
  const [selectedFarmId, setSelectedFarmId] = useState<string>(
    initialSelectedFarmId ?? save.farmAnimals[0]?.id ?? '',
  );
  const [renameDraft, setRenameDraft] = useState('');

  // Adoption form state
  const [adoptSpecies, setAdoptSpecies] = useState<PetSpeciesId>('dog');
  const [adoptBreedIdx, setAdoptBreedIdx] = useState(0);
  const [adoptName, setAdoptName] = useState('');

  // Livestock market state
  const [buyFarmSpecies, setBuyFarmSpecies] = useState<FarmAnimalSpeciesId>('chicken');
  const [buyVariantIdx, setBuyVariantIdx] = useState(0);
  const [buyFarmName, setBuyFarmName] = useState('');

  const activePet: DomesticPet | null =
    save.pets.find((p) => p.id === selectedPetId) ?? save.pets[0] ?? null;

  const readyCount = useMemo(
    () => save.farmAnimals.filter((a) => a.productReady && !a.isYoung).length,
    [save.farmAnimals],
  );

  const countOwnedItem = (itemId: string) =>
    save.inventory.reduce((acc, it) => (it?.itemId === itemId ? acc + it.quantity : acc), 0);

  const breedableSpecies = useMemo(() => {
    const map = new Map<FarmAnimalSpeciesId, number>();
    for (const a of save.farmAnimals) {
      if (!a.isYoung && a.health >= 65 && a.happiness >= 65) {
        map.set(a.species, (map.get(a.species) ?? 0) + 1);
      }
    }
    return FARM_SPECIES_ORDER.filter((sp) => (map.get(sp) ?? 0) >= 2);
  }, [save.farmAnimals]);

  const adoptDef = PET_CATALOG[adoptSpecies];
  const farmBuyDef = FARM_ANIMAL_CATALOG[buyFarmSpecies];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/75">
      <div className="w-full max-w-5xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
              <PawPrint className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-white">
                Pets, Farm &amp; Livestock
              </h2>
              <p className="text-xs text-slate-400">
                {save.pets.length} Pets · {save.farmAnimals.length} Farm Animals ·{' '}
                <span className="text-amber-300 font-mono-num">{save.credits} TC</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-wrap gap-1 bg-slate-900/90 p-1 rounded-xl border border-white/10 text-xs">
              {(
                [
                  { id: 'pets', label: 'My Pets', icon: <Heart className="w-3.5 h-3.5" /> },
                  { id: 'shop', label: 'Adopt & Shop', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
                  {
                    id: 'farm',
                    label: `Farm (${readyCount > 0 ? `${readyCount} Ready` : save.farmAnimals.length})`,
                    icon: <Home className="w-3.5 h-3.5" />,
                  },
                  { id: 'storage', label: 'Farm Storage & Sell', icon: <Package className="w-3.5 h-3.5" /> },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    tab === t.id
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
            >
              Close (N)
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 terra-scroll">
          {/* TAB 1: MY PETS */}
          {tab === 'pets' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Pet List */}
              <div className="lg:col-span-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>Adopted Companions ({save.pets.length}/6)</span>
                  <button
                    onClick={() => setTab('shop')}
                    className="text-amber-300 hover:underline cursor-pointer"
                  >
                    + Adopt New
                  </button>
                </div>
                {save.pets.length === 0 ? (
                  <div className="bg-slate-900/70 border border-white/10 rounded-xl p-4 text-xs text-slate-400">
                    No pets adopted yet. Visit the Adopt &amp; Shop tab to welcome a companion!
                  </div>
                ) : (
                  save.pets.map((p) => {
                    const selected = activePet?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          setSelectedPetId(p.id);
                          setRenameDraft('');
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-slate-800/95 border-amber-400/60'
                            : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                              style={{ backgroundColor: p.colorHex }}
                            />
                            <div>
                              <div className="font-semibold text-sm text-white">{p.name}</div>
                              <div className="text-[11px] text-slate-400">
                                {p.breed} · {PET_CATALOG[p.species].label}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                              p.healthStatus === 'healthy'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {p.healthStatus}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="truncate">{p.routineLabel}</span>
                          <span className="font-mono-num text-rose-300 shrink-0">
                            ♥ {Math.round(p.friendship)}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Selected Pet Care Panel */}
              <div className="lg:col-span-8">
                {activePet ? (
                  <div className="bg-slate-900/75 border border-white/12 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-xl text-white">
                            {activePet.name}
                          </h3>
                          <span className="text-xs px-2 py-0.5 rounded bg-teal-500/20 text-teal-300">
                            {activePet.breed}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {activePet.personality} · Age {Math.floor(activePet.ageDays)}d · Trained Lv.{activePet.trainedLevel}
                        </p>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (renameDraft.trim()) {
                            onRenamePet(activePet.id, renameDraft.trim());
                            setRenameDraft('');
                          }
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          placeholder="Rename pet..."
                          maxLength={18}
                          className="bg-slate-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white w-32 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                        >
                          Rename
                        </button>
                      </form>
                    </div>

                    {/* Vitals */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <Meter label="Happiness" value={activePet.happiness} color="bg-amber-400" />
                      <Meter label="Hunger" value={activePet.hunger} color="bg-emerald-400" />
                      <Meter label="Thirst" value={activePet.thirst} color="bg-sky-400" />
                      <Meter label="Energy" value={activePet.energy} color="bg-indigo-400" />
                      <Meter label="Health" value={activePet.health} color="bg-rose-400" />
                      <Meter label="Friendship" value={activePet.friendship} color="bg-pink-400" />
                    </div>

                    {/* Care & Interaction Actions */}
                    <div className="space-y-2 pt-1">
                      <div className="text-xs font-semibold text-slate-300">
                        Care, Walk &amp; Play
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <ActionBtn
                          icon={<Heart className="w-3.5 h-3.5 text-rose-400" />}
                          label="Pet & Cuddle"
                          onClick={() => {
                            onPetAction(activePet.id, 'pet');
                            onTriggerAnimalAnim(activePet.id, 'play', 2.0);
                          }}
                        />
                        <ActionBtn
                          icon={<Utensils className="w-3.5 h-3.5 text-emerald-400" />}
                          label="Feed Pet"
                          onClick={() => {
                            onPetAction(activePet.id, 'feed');
                            onTriggerAnimalAnim(activePet.id, 'eat', 2.2);
                          }}
                        />
                        <ActionBtn
                          icon={<Droplets className="w-3.5 h-3.5 text-sky-400" />}
                          label="Give Water"
                          onClick={() => {
                            onPetAction(activePet.id, 'water');
                            onTriggerAnimalAnim(activePet.id, 'drink', 2.0);
                          }}
                        />
                        <ActionBtn
                          icon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                          label="Play With Toy"
                          onClick={() => {
                            onPetAction(activePet.id, 'play');
                            onTriggerAnimalAnim(activePet.id, 'play', 2.6);
                          }}
                        />
                        <ActionBtn
                          icon={<PawPrint className="w-3.5 h-3.5 text-teal-400" />}
                          label={activePet.mode === 'follow' ? 'Stop Walking' : 'Walk / Follow'}
                          active={activePet.mode === 'follow'}
                          onClick={() => onPetAction(activePet.id, 'follow')}
                        />
                        <ActionBtn
                          icon={<Home className="w-3.5 h-3.5 text-amber-300" />}
                          label={activePet.mode === 'sit' ? 'Release Sit' : 'Stay / Sit'}
                          active={activePet.mode === 'sit'}
                          onClick={() => onPetAction(activePet.id, 'sit')}
                        />
                        <ActionBtn
                          icon={<Home className="w-3.5 h-3.5 text-slate-300" />}
                          label="Home Routine"
                          active={activePet.mode === 'routine'}
                          onClick={() => onPetAction(activePet.id, 'routine')}
                        />
                        <ActionBtn
                          icon={<Stethoscope className="w-3.5 h-3.5 text-emerald-300" />}
                          label="Vet Check (15 TC)"
                          onClick={() => onPetAction(activePet.id, 'vet')}
                        />
                      </div>
                    </div>

                    {/* Training */}
                    <div className="bg-slate-950/60 border border-white/10 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5" /> Train Commands
                        </span>
                        <span className="text-slate-400">
                          Known: {activePet.learnedCommands.join(', ')}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(['sit', 'stay', 'spin', 'follow'] as PetCommandKind[]).map((cmd) => {
                          const known = activePet.learnedCommands.includes(cmd);
                          return (
                            <button
                              key={cmd}
                              onClick={() => {
                                onTrainPet(activePet.id, cmd);
                                onTriggerAnimalAnim(
                                  activePet.id,
                                  cmd === 'sit' || cmd === 'stay' ? 'sit' : 'play',
                                  2.2,
                                );
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                                known
                                  ? 'bg-teal-600/25 border-teal-400/40 text-teal-200 hover:bg-teal-600/40'
                                  : 'bg-slate-800 border-white/10 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              {known ? `Practice ${cmd}` : `Teach ${cmd}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-8 text-center text-sm text-slate-400">
                    Select or adopt a pet companion to care for them.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ADOPT & PET SHOP */}
          {tab === 'shop' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Adopt Pets */}
              <div className="lg:col-span-7 bg-slate-900/75 border border-white/12 rounded-2xl p-4 space-y-4">
                <h3 className="font-display font-bold text-base text-white">
                  Green Valley Adoption Shelter ({PET_SPECIES_ORDER.length} Species)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PET_SPECIES_ORDER.map((sp) => {
                    const entry = PET_CATALOG[sp];
                    return (
                      <button
                        key={sp}
                        onClick={() => {
                          setAdoptSpecies(sp);
                          setAdoptBreedIdx(0);
                        }}
                        className={`p-2.5 rounded-xl border text-center text-xs cursor-pointer transition-colors ${
                          adoptSpecies === sp
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                            : 'bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>{entry.label}</div>
                        <div className="text-[11px] font-mono-num text-amber-300 mt-0.5">
                          {entry.adoptCost} TC
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="bg-slate-950/70 border border-white/10 rounded-xl p-3.5 space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">{adoptDef.description}</p>
                  <div>
                    <div className="text-[11px] text-slate-400 mb-1.5">Choose Breed / Coat</div>
                    <div className="flex flex-wrap gap-2">
                      {adoptDef.breeds.map((b, idx) => (
                        <button
                          key={b.name}
                          onClick={() => setAdoptBreedIdx(idx)}
                          className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                            adoptBreedIdx === idx
                              ? 'bg-teal-600/25 border-teal-400 text-white'
                              : 'bg-slate-900 border-white/10 text-slate-300'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-white/30"
                            style={{ backgroundColor: b.colorHex }}
                          />
                          {b.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      value={adoptName}
                      onChange={(e) => setAdoptName(e.target.value)}
                      placeholder={`Name your ${adoptDef.label}...`}
                      maxLength={18}
                      className="flex-1 min-w-44 bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                    <button
                      onClick={() => {
                        onAdoptPet(adoptSpecies, adoptBreedIdx, adoptName.trim());
                        setAdoptName('');
                        setTab('pets');
                      }}
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
                    >
                      Adopt ({adoptDef.adoptCost} TC)
                    </button>
                  </div>
                </div>

                {/* Vet Desk */}
                <div className="bg-emerald-950/30 border border-emerald-500/25 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                      <Stethoscope className="w-4 h-4" /> Homestead Veterinary Checkup
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Restores 100% health &amp; comfort for all pets and farm livestock.
                    </div>
                  </div>
                  <button
                    onClick={() => onFacilityAction('vet_all')}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer"
                  >
                    Heal All Animals (25 TC)
                  </button>
                </div>
              </div>

              {/* Pet & Farm Supplies Store */}
              <div className="lg:col-span-5 bg-slate-900/75 border border-white/12 rounded-2xl p-4 space-y-3">
                <h3 className="font-display font-bold text-base text-white">
                  Pet Food, Hay &amp; Toys Store
                </h3>
                <div className="space-y-2">
                  {ANIMAL_SHOP_CATALOG.map((entry) => {
                    const def = ITEMS[entry.itemId];
                    if (!def) return null;
                    const owned = countOwnedItem(entry.itemId);
                    return (
                      <div
                        key={entry.itemId}
                        className="flex items-center justify-between gap-2.5 bg-slate-950/70 border border-white/10 rounded-xl p-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ItemIcon itemId={entry.itemId} size={28} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {def.name}{' '}
                              {owned > 0 && (
                                <span className="text-teal-300 font-mono-num">(Owned: {owned})</span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {def.description}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => onBuyShopItem(entry.itemId)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs shrink-0 cursor-pointer"
                        >
                          Buy {entry.buyPrice} TC
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FARM & LIVESTOCK */}
          {tab === 'farm' && (
            <div className="space-y-5">
              {/* Pasture & Shelter Status Bar */}
              <div className="bg-slate-900/80 border border-white/12 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-6 grid grid-cols-3 gap-3 text-xs">
                  <Meter label="Feed Trough" value={save.farm.feedTroughLevel} color="bg-amber-400" />
                  <Meter label="Water Trough" value={save.farm.waterTroughLevel} color="bg-sky-400" />
                  <Meter
                    label="Barn & Coop Clean"
                    value={save.farm.shelterCleanliness}
                    color="bg-emerald-400"
                  />
                </div>
                <div className="md:col-span-6 flex flex-wrap justify-end gap-2 text-xs">
                  <button
                    onClick={() => onFacilityAction('refill_feed_hay')}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10 cursor-pointer"
                  >
                    Fill Hay (1 Hay)
                  </button>
                  <button
                    onClick={() => onFacilityAction('refill_feed_credits')}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-white/10 cursor-pointer"
                  >
                    Fill Hay (12 TC)
                  </button>
                  <button
                    onClick={() => onFacilityAction('refill_water')}
                    className="px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white cursor-pointer"
                  >
                    Refill Water
                  </button>
                  <button
                    onClick={() => onFacilityAction('clean_shelter')}
                    className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
                  >
                    Clean Barn
                  </button>
                  {readyCount > 0 && (
                    <button
                      onClick={() => onFacilityAction('collect_all')}
                      className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer"
                    >
                      Collect All ({readyCount})
                    </button>
                  )}
                </div>
              </div>

              {/* Breeding Banner if pairs available */}
              {breedableSpecies.length > 0 && (
                <div className="bg-teal-950/35 border border-teal-400/30 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-teal-300">Homestead Breeding Ready:</span>{' '}
                    <span className="text-slate-300">
                      Pair healthy, happy adults of the same species to raise a young offspring.
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {breedableSpecies.map((sp) => (
                      <button
                        key={sp}
                        onClick={() => onBreedLivestock(sp)}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold cursor-pointer"
                      >
                        Raise {FARM_ANIMAL_CATALOG[sp].label} Young
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Current Livestock Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {save.farmAnimals.map((a) => {
                  const spec = FARM_ANIMAL_CATALOG[a.species];
                  const isSel = selectedFarmId === a.id;
                  return (
                    <div
                      key={a.id}
                      onClick={() => setSelectedFarmId(a.id)}
                      className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                        isSel
                          ? 'bg-slate-800/90 border-amber-400/50'
                          : 'bg-slate-900/75 border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/30"
                            style={{ backgroundColor: a.colorHex }}
                          />
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {a.name}{' '}
                              {a.isYoung && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 ml-1">
                                  Young
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {spec.label} · {a.variant} · {Math.floor(a.ageDays)}d
                            </div>
                          </div>
                        </div>

                        {a.productReady && !a.isYoung && spec.productItemId && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onFarmAnimalAction(a.id, 'collect');
                              onTriggerAnimalAnim(a.id, 'play', 1.5);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-[11px] cursor-pointer"
                          >
                            Collect {ITEMS[spec.productItemId]?.name}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <Meter label="Hunger" value={a.hunger} color="bg-emerald-400" />
                        <Meter label="Thirst" value={a.thirst} color="bg-sky-400" />
                        <Meter label="Happiness" value={a.happiness} color="bg-amber-400" />
                        <Meter label="Clean" value={a.cleanliness} color="bg-teal-400" />
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onFarmAnimalAction(a.id, 'brush');
                            onTriggerAnimalAnim(a.id, 'play', 1.6);
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        >
                          Brush &amp; Care
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onFarmAnimalAction(a.id, 'feed');
                            onTriggerAnimalAnim(a.id, 'eat', 1.8);
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 cursor-pointer"
                        >
                          Feed
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onFarmAnimalAction(a.id, 'water');
                            onTriggerAnimalAnim(a.id, 'drink', 1.8);
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
                        >
                          Water
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onFarmAnimalAction(a.id, 'sell');
                          }}
                          className="ml-auto px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900 text-rose-200 cursor-pointer"
                        >
                          Sell ({spec.sellPrice} TC)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Buy Livestock Market */}
              <div className="bg-slate-900/75 border border-white/12 rounded-2xl p-4 space-y-3">
                <h3 className="font-display font-bold text-base text-white">
                  Green Valley Livestock Market ({FARM_SPECIES_ORDER.length} Farm Species)
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {FARM_SPECIES_ORDER.map((sp) => {
                    const entry = FARM_ANIMAL_CATALOG[sp];
                    return (
                      <button
                        key={sp}
                        onClick={() => {
                          setBuyFarmSpecies(sp);
                          setBuyVariantIdx(0);
                        }}
                        className={`p-2 rounded-xl border text-center text-xs cursor-pointer ${
                          buyFarmSpecies === sp
                            ? 'bg-teal-500/20 border-teal-400 text-teal-200 font-semibold'
                            : 'bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>{entry.label}</div>
                        <div className="text-[11px] font-mono-num text-amber-300">
                          {entry.buyPrice} TC
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/70 border border-white/10 rounded-xl p-3">
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-300">
                      Produces: <span className="text-amber-300 font-semibold">{farmBuyDef.productLabel}</span> · Shelter:{' '}
                      <span className="capitalize">{farmBuyDef.shelterType}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {farmBuyDef.variants.map((v, idx) => (
                        <button
                          key={v.name}
                          onClick={() => setBuyVariantIdx(idx)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] flex items-center gap-1.5 cursor-pointer ${
                            buyVariantIdx === idx
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-slate-900 border-white/10 text-slate-300'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: v.colorHex }}
                          />
                          {v.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={buyFarmName}
                      onChange={(e) => setBuyFarmName(e.target.value)}
                      placeholder={`Name ${farmBuyDef.label}...`}
                      maxLength={18}
                      className="bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white w-36 focus:outline-none focus:border-teal-400"
                    />
                    <button
                      onClick={() => {
                        onBuyFarmAnimal(buyFarmSpecies, buyVariantIdx, buyFarmName.trim());
                        setBuyFarmName('');
                      }}
                      className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs cursor-pointer"
                    >
                      Buy ({farmBuyDef.buyPrice} TC)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FARM STORAGE & PRODUCE ECONOMY */}
          {tab === 'storage' && (
            <div className="space-y-4">
              <div className="bg-amber-950/30 border border-amber-400/25 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-amber-300">Homestead Farm Crate &amp; Market:</span>{' '}
                  <span className="text-slate-300">
                    Store Eggs, Milk, Wool &amp; Truffles, sell them for Terra Credits, or cook Eggs &amp; Milk at a Basic Workbench!
                  </span>
                </div>
                <button
                  onClick={onSellAllProduce}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer"
                >
                  Sell All Animal Products
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Player Backpack */}
                <div className="bg-slate-900/75 border border-white/12 rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-300">
                    Your Backpack (Click item to Store in Farm Crate)
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {save.inventory.map((inst, idx) => {
                      const def = inst ? ITEMS[inst.itemId] : null;
                      return (
                        <button
                          key={idx}
                          disabled={!inst}
                          onClick={() => inst && onTransferToFarmStorage(idx)}
                          title={def ? `${def.name} (Click to store)` : 'Empty'}
                          className={`relative h-14 rounded-xl border flex flex-col items-center justify-center p-1 ${
                            inst
                              ? 'bg-slate-950 border-white/15 hover:border-teal-400 cursor-pointer'
                              : 'bg-slate-950/40 border-white/5 opacity-50'
                          }`}
                        >
                          {def && <ItemIcon itemId={def.id} size={24} />}
                          {inst && inst.quantity > 1 && (
                            <span className="absolute bottom-0.5 right-1.5 text-[10px] font-mono-num text-amber-300 font-semibold">
                              {inst.quantity}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Farm Crate Storage */}
                <div className="bg-slate-900/75 border border-white/12 rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-300">
                    Farm Supply Crate (16 Slots · Take or Sell)
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {save.farm.storage.map((inst, idx) => {
                      const def = inst ? ITEMS[inst.itemId] : null;
                      const sellPrice = inst ? ANIMAL_PRODUCT_SELL_VALUES[inst.itemId] : undefined;
                      return (
                        <div
                          key={idx}
                          className={`rounded-xl border p-2 flex flex-col items-center justify-between min-h-22 ${
                            inst ? 'bg-slate-950 border-white/15' : 'bg-slate-950/40 border-white/5'
                          }`}
                        >
                          {def && inst ? (
                            <>
                              <button
                                onClick={() => onTransferFromFarmStorage(idx)}
                                title={`Take ${def.name}`}
                                className="flex flex-col items-center gap-0.5 cursor-pointer"
                              >
                                <ItemIcon itemId={def.id} size={24} />
                                <span className="text-[10px] text-slate-200 truncate max-w-20">
                                  {def.name} x{inst.quantity}
                                </span>
                              </button>
                              {sellPrice !== undefined ? (
                                <button
                                  onClick={() => onSellFromStorage(idx)}
                                  className="mt-1 w-full py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 text-[10px] font-semibold cursor-pointer"
                                >
                                  Sell +{sellPrice * inst.quantity} TC
                                </button>
                              ) : (
                                <button
                                  onClick={() => onTransferFromFarmStorage(idx)}
                                  className="mt-1 w-full py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] cursor-pointer"
                                >
                                  Take
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-[10px] text-slate-600 m-auto">Empty</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Meter: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="flex justify-between text-slate-300 mb-0.5 font-mono-num">
        <span className="text-slate-400">{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-200`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const ActionBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}> = ({ icon, label, active = false, onClick }) => (
  <button
    onClick={onClick}
    className={`px-2.5 py-2 rounded-xl border flex items-center gap-1.5 font-medium transition-colors cursor-pointer ${
      active
        ? 'bg-teal-600/30 border-teal-400 text-teal-200'
        : 'bg-slate-950/80 border-white/10 hover:border-white/25 text-slate-200'
    }`}
  >
    {icon}
    <span className="truncate">{label}</span>
  </button>
);
