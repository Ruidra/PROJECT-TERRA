import { ITEMS } from '../data/items';
import {
  EquipmentSlot,
  EquipmentState,
  InventoryItemInstance,
  ItemCategory,
  Rarity,
} from '../types/game';

export const BASE_INVENTORY_SLOTS = 16;
export const BASE_CARRY_CAPACITY = 50; // kg

let uidCounter = 1;
export function createUid(prefix = 'itm'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export function createItemInstance(
  itemId: string,
  quantity = 1,
  upgradeLevel = 1,
): InventoryItemInstance {
  const def = ITEMS[itemId];
  const maxDur = def?.maxDurability
    ? Math.round(def.maxDurability * (1 + (upgradeLevel - 1) * 0.2))
    : undefined;
  return {
    uid: createUid(),
    itemId,
    quantity,
    durability: maxDur,
    maxDurability: maxDur,
    upgradeLevel: def?.maxDurability || def?.equipSlot ? upgradeLevel : undefined,
  };
}

export function getEquipmentBonuses(equipment: EquipmentState) {
  let defense = 0;
  let maxStaminaBonus = 0;
  let insulation = 0;
  let carryCapacityBonus = 0;
  let extraSlots = 0;
  let speedBonus = 0;

  const slots: (InventoryItemInstance | null)[] = [
    equipment.head,
    equipment.body,
    equipment.legs,
    equipment.feet,
    equipment.backpack,
    equipment.secondaryHand,
  ];

  for (const inst of slots) {
    if (!inst) continue;
    if (inst.durability !== undefined && inst.durability <= 0) continue;
    const def = ITEMS[inst.itemId];
    if (!def?.stats) continue;
    const lvMult = 1 + ((inst.upgradeLevel ?? 1) - 1) * 0.15;
    defense += Math.round((def.stats.defense ?? 0) * lvMult);
    maxStaminaBonus += def.stats.maxStaminaBonus ?? 0;
    insulation += def.stats.insulation ?? 0;
    carryCapacityBonus += def.stats.carryCapacityBonus ?? 0;
    extraSlots += def.stats.extraSlots ?? 0;
    speedBonus += def.stats.speedBonus ?? 0;
  }

  return {
    defense,
    maxStaminaBonus,
    insulation,
    carryCapacityBonus,
    extraSlots,
    speedBonus,
  };
}

export function getTotalSlots(equipment: EquipmentState): number {
  return BASE_INVENTORY_SLOTS + getEquipmentBonuses(equipment).extraSlots;
}

export function getMaxCarryWeight(equipment: EquipmentState): number {
  return BASE_CARRY_CAPACITY + getEquipmentBonuses(equipment).carryCapacityBonus;
}

export function getInventoryWeight(
  inventory: (InventoryItemInstance | null)[],
  equipment: EquipmentState,
): number {
  let weight = 0;
  for (const inst of inventory) {
    if (!inst) continue;
    const def = ITEMS[inst.itemId];
    if (def) weight += def.weight * inst.quantity;
  }
  const eqList = Object.values(equipment);
  for (const inst of eqList) {
    if (!inst) continue;
    const def = ITEMS[inst.itemId];
    if (def) weight += def.weight * 0.5; // worn gear feels lighter
  }
  return Math.round(weight * 10) / 10;
}

export function countItemInInventory(
  inventory: (InventoryItemInstance | null)[],
  itemId: string,
): number {
  let total = 0;
  for (const slot of inventory) {
    if (slot && slot.itemId === itemId) total += slot.quantity;
  }
  return total;
}

export function ensureInventorySize(
  inventory: (InventoryItemInstance | null)[],
  targetSize: number,
): (InventoryItemInstance | null)[] {
  const next = [...inventory];
  while (next.length < targetSize) next.push(null);
  return next;
}

export function addItemToInventory(
  inventory: (InventoryItemInstance | null)[],
  itemId: string,
  quantity: number,
  maxSlots: number,
  upgradeLevel = 1,
): {
  nextInventory: (InventoryItemInstance | null)[];
  added: number;
  remainder: number;
  createdUids: string[];
} {
  const def = ITEMS[itemId];
  if (!def || quantity <= 0) {
    return { nextInventory: inventory, added: 0, remainder: quantity, createdUids: [] };
  }

  const next = ensureInventorySize(inventory, maxSlots);
  let remaining = quantity;
  const createdUids: string[] = [];

  // 1. Stack onto existing slots if stackable
  if (def.maxStack > 1) {
    for (let i = 0; i < next.length && remaining > 0; i++) {
      const slot = next[i];
      if (slot && slot.itemId === itemId && slot.quantity < def.maxStack) {
        const space = def.maxStack - slot.quantity;
        const add = Math.min(space, remaining);
        next[i] = { ...slot, quantity: slot.quantity + add };
        remaining -= add;
      }
    }
  }

  // 2. Fill empty slots up to maxSlots
  for (let i = 0; i < maxSlots && remaining > 0; i++) {
    if (next[i] === null) {
      const add = Math.min(def.maxStack, remaining);
      const inst = createItemInstance(itemId, add, upgradeLevel);
      next[i] = inst;
      createdUids.push(inst.uid);
      remaining -= add;
    }
  }

  return {
    nextInventory: next,
    added: quantity - remaining,
    remainder: remaining,
    createdUids,
  };
}

export function addExistingInstanceToInventory(
  inventory: (InventoryItemInstance | null)[],
  instance: InventoryItemInstance,
  maxSlots: number,
): { nextInventory: (InventoryItemInstance | null)[]; placed: boolean } {
  const next = ensureInventorySize(inventory, maxSlots);
  const def = ITEMS[instance.itemId];
  if (def && def.maxStack > 1) {
    let rem = instance.quantity;
    for (let i = 0; i < next.length && rem > 0; i++) {
      const slot = next[i];
      if (slot && slot.itemId === instance.itemId && slot.quantity < def.maxStack) {
        const add = Math.min(def.maxStack - slot.quantity, rem);
        next[i] = { ...slot, quantity: slot.quantity + add };
        rem -= add;
      }
    }
    if (rem <= 0) return { nextInventory: next, placed: true };
    instance = { ...instance, quantity: rem };
  }
  for (let i = 0; i < maxSlots; i++) {
    if (next[i] === null) {
      next[i] = instance;
      return { nextInventory: next, placed: true };
    }
  }
  return { nextInventory: inventory, placed: false };
}

export function removeItemsFromInventory(
  inventory: (InventoryItemInstance | null)[],
  requirements: { itemId: string; quantity: number }[],
): { ok: boolean; nextInventory: (InventoryItemInstance | null)[] } {
  for (const req of requirements) {
    if (countItemInInventory(inventory, req.itemId) < req.quantity) {
      return { ok: false, nextInventory: inventory };
    }
  }

  const next = inventory.map((s) => (s ? { ...s } : null));
  for (const req of requirements) {
    let toRemove = req.quantity;
    for (let i = next.length - 1; i >= 0 && toRemove > 0; i--) {
      const slot = next[i];
      if (slot && slot.itemId === req.itemId) {
        if (slot.quantity <= toRemove) {
          toRemove -= slot.quantity;
          next[i] = null;
        } else {
          slot.quantity -= toRemove;
          toRemove = 0;
        }
      }
    }
  }

  return { ok: true, nextInventory: next };
}

export function swapInventorySlots(
  inventory: (InventoryItemInstance | null)[],
  fromIdx: number,
  toIdx: number,
): (InventoryItemInstance | null)[] {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return inventory;
  const next = [...inventory];
  const a = next[fromIdx];
  const b = next[toIdx];
  if (a && b && a.itemId === b.itemId) {
    const def = ITEMS[a.itemId];
    if (def && def.maxStack > 1 && b.quantity < def.maxStack) {
      const move = Math.min(def.maxStack - b.quantity, a.quantity);
      next[toIdx] = { ...b, quantity: b.quantity + move };
      next[fromIdx] = a.quantity - move > 0 ? { ...a, quantity: a.quantity - move } : null;
      return next;
    }
  }
  next[fromIdx] = b ?? null;
  next[toIdx] = a ?? null;
  return next;
}

const RARITY_ORDER: Record<Rarity, number> = {
  legendary: 5,
  epic: 4,
  rare: 3,
  uncommon: 2,
  common: 1,
};

const CAT_ORDER: Record<ItemCategory, number> = {
  weapons: 1,
  tools: 2,
  equipment: 3,
  food: 4,
  resources: 5,
  materials: 6,
  special: 7,
};

export function sortInventory(
  inventory: (InventoryItemInstance | null)[],
  mode: 'category' | 'rarity' | 'name' | 'quantity',
  totalSlots: number,
): (InventoryItemInstance | null)[] {
  const filled = inventory.filter((x): x is InventoryItemInstance => x !== null);
  filled.sort((a, b) => {
    const da = ITEMS[a.itemId];
    const db = ITEMS[b.itemId];
    if (!da || !db) return 0;
    if (mode === 'rarity') {
      const d = RARITY_ORDER[db.rarity] - RARITY_ORDER[da.rarity];
      return d !== 0 ? d : da.name.localeCompare(db.name);
    }
    if (mode === 'name') return da.name.localeCompare(db.name);
    if (mode === 'quantity') return b.quantity - a.quantity;
    const c = CAT_ORDER[da.category] - CAT_ORDER[db.category];
    return c !== 0 ? c : da.name.localeCompare(db.name);
  });
  return ensureInventorySize(filled, totalSlots);
}

export function getWeaponDamage(inst: InventoryItemInstance | null): number {
  if (!inst) return 8; // bare hands
  if (inst.durability !== undefined && inst.durability <= 0) return 4; // broken tool
  const def = ITEMS[inst.itemId];
  const base = def?.stats?.damage ?? 8;
  const lv = inst.upgradeLevel ?? 1;
  return Math.round(base * (1 + (lv - 1) * 0.22));
}

export function getEquipmentSlotLabel(slot: EquipmentSlot): string {
  switch (slot) {
    case 'head':
      return 'Head';
    case 'body':
      return 'Body';
    case 'legs':
      return 'Legs';
    case 'feet':
      return 'Feet';
    case 'backpack':
      return 'Backpack';
    case 'mainHand':
      return 'Main Hand';
    case 'secondaryHand':
      return 'Off-Hand';
  }
}
