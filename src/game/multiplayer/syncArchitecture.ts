import { PlacedBuilding, TerraSaveData } from '../types/game';

/**
 * Multiplayer-Ready Authority Contract
 * ------------------------------------
 * All player actions (crafting, building placement/removal, inventory transfer,
 * storage box access, resource node harvesting) pass through clean serializable
 * intents so a WebSocket authoritative backend can replace LocalSinglePlayerAdapter
 * in Phase 5 without refactoring gameplay systems or faking multiplayer state.
 */

export type SyncIntent =
  | { type: 'CRAFT_ITEM'; playerId: string; recipeId: string; station: string }
  | { type: 'PLACE_BUILDING'; playerId: string; building: PlacedBuilding }
  | { type: 'REMOVE_BUILDING'; playerId: string; buildingId: string }
  | {
      type: 'HARVEST_NODE';
      playerId: string;
      nodeId: string;
      toolItemId: string | null;
    }
  | {
      type: 'TRANSFER_STORAGE';
      playerId: string;
      buildingId: string;
      direction: 'to_storage' | 'to_player';
      slotIndex: number;
    };

export interface AuthorityStatus {
  mode: 'singleplayer' | 'remote';
  connected: boolean;
  serverUrl: string | null;
  sessionId: string | null;
}

export interface AuthorityAdapter {
  getStatus(): AuthorityStatus;
  canModifyBuilding(playerId: string, building: PlacedBuilding): boolean;
  validateSaveSnapshot(snapshot: TerraSaveData): boolean;
  dispatchIntent(intent: SyncIntent): Promise<{ accepted: boolean; reason?: string }>;
}

export class LocalSinglePlayerAdapter implements AuthorityAdapter {
  getStatus(): AuthorityStatus {
    return {
      mode: 'singleplayer',
      connected: false,
      serverUrl: null,
      sessionId: null,
    };
  }

  canModifyBuilding(playerId: string, building: PlacedBuilding): boolean {
    return building.accessMode === 'shared' || building.ownerId === playerId;
  }

  validateSaveSnapshot(snapshot: TerraSaveData): boolean {
    return (
      typeof snapshot.playerId === 'string' &&
      Array.isArray(snapshot.inventory) &&
      Array.isArray(snapshot.buildings)
    );
  }

  async dispatchIntent(_intent: SyncIntent): Promise<{ accepted: boolean; reason?: string }> {
    // Authoritative validation executes deterministically in local single-player systems.
    return { accepted: true };
  }
}

export const authorityAdapter: AuthorityAdapter = new LocalSinglePlayerAdapter();
