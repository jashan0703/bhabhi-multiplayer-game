// ============================================================================
// Room Manager — CRUD operations for game rooms using in-memory Map storage
// ============================================================================

import { GameState, Player, removePlayer } from './gameLogic';

/** In-memory storage for all active game rooms. */
const rooms: Map<string, GameState> = new Map();

/**
 * Creates a new room with the given host player.
 * @param roomId - Unique identifier for the room.
 * @param hostId - Socket ID of the host player.
 * @param hostName - Display name of the host player.
 * @returns The newly created GameState for this room.
 * @throws Error if the room already exists.
 */
export function createRoom(roomId: string, hostId: string, hostName: string): GameState {
  if (rooms.has(roomId)) {
    throw new Error(`Room "${roomId}" already exists.`);
  }

  const host: Player = {
    id: hostId,
    name: hostName,
    hand: [],
    isEliminated: false,
  };

  const state: GameState = {
    roomId,
    players: [host],
    currentTrick: [],
    leadSuit: null,
    leadPlayerId: null,
    currentPlayerId: null,
    eliminated: [],
    bhabhi: null,
    phase: 'waiting',
    trickHistory: [],
    hostId: hostId,
  };

  rooms.set(roomId, state);
  return state;
}

/**
 * Adds a player to an existing room.
 * If the room doesn't exist, it creates the room with this player as host.
 * @param roomId - The room to join.
 * @param playerId - Socket ID of the joining player.
 * @param playerName - Display name of the joining player.
 * @returns The updated GameState.
 * @throws Error if the room is full (8 players max) or game is already in progress.
 */
export function joinRoom(roomId: string, playerId: string, playerName: string): GameState {
  let state = rooms.get(roomId);

  // If room doesn't exist, create it with this player as host
  if (!state) {
    return createRoom(roomId, playerId, playerName);
  }

  // Validate room is still in waiting phase
  if (state.phase !== 'waiting') {
    throw new Error('Game is already in progress. Cannot join.');
  }

  // Check max players
  if (state.players.length >= 8) {
    throw new Error('Room is full (maximum 8 players).');
  }

  // Check if player is already in the room
  if (state.players.some((p) => p.id === playerId)) {
    return state;
  }

  const newPlayer: Player = {
    id: playerId,
    name: playerName,
    hand: [],
    isEliminated: false,
  };

  const newState: GameState = {
    ...state,
    players: [...state.players, newPlayer],
  };

  rooms.set(roomId, newState);
  return newState;
}

/**
 * Retrieves the current state of a room.
 * @param roomId - The room to look up.
 * @returns The GameState if the room exists, otherwise undefined.
 */
export function getRoom(roomId: string): GameState | undefined {
  return rooms.get(roomId);
}

/**
 * Overwrites the stored state for a room.
 * @param roomId - The room to update.
 * @param state - The new GameState to store.
 */
export function updateRoom(roomId: string, state: GameState): void {
  rooms.set(roomId, state);
}

/**
 * Deletes a room from storage.
 * @param roomId - The room to delete.
 */
export function deleteRoom(roomId: string): void {
  rooms.delete(roomId);
}

/**
 * Removes a player from a room.
 * If the room is in a 'waiting' phase and no players remain, deletes the room.
 * If the game is in progress, uses gameLogic.removePlayer to handle mid-game removal.
 * @param roomId - The room the player is in.
 * @param playerId - The player to remove.
 * @returns The updated GameState, or null if the room was deleted.
 */
export function removePlayerFromRoom(roomId: string, playerId: string): GameState | null {
  const state = rooms.get(roomId);
  if (!state) {
    return null;
  }

  const newState = removePlayer(state, playerId);

  // If no players left, delete the room
  if (newState.players.length === 0 || newState.players.every((p) => p.isEliminated)) {
    rooms.delete(roomId);
    return null;
  }

  rooms.set(roomId, newState);
  return newState;
}

/**
 * Finds the room ID that a player is currently in.
 * @param playerId - The socket ID of the player.
 * @returns The room ID if found, otherwise undefined.
 */
export function findPlayerRoom(playerId: string): string | undefined {
  for (const [roomId, state] of rooms.entries()) {
    if (state.players.some((p) => p.id === playerId)) {
      return roomId;
    }
  }
  return undefined;
}
