// ============================================================================
// Socket Event Handlers — wires Socket.io events to game logic & room manager
// ============================================================================

import { Server, Socket } from 'socket.io';
import {
  startGame,
  playCard,
  resolveTrick,
  checkGameOver,
  getFilteredStateForPlayer,
  Card,
} from './gameLogic';
import {
  joinRoom,
  getRoom,
  updateRoom,
  removePlayerFromRoom,
  findPlayerRoom,
} from './roomManager';

/**
 * Emits a filtered game state to every player in the room.
 * Each player receives a view where only their own hand is visible.
 * @param io - The Socket.io server instance.
 * @param roomId - The room to broadcast to.
 * @param eventName - The event name to emit.
 * @param extraData - Optional extra data to merge into each emission.
 */
function emitFilteredStateToRoom(
  io: Server,
  roomId: string,
  eventName: string,
  extraData?: Record<string, unknown>
): void {
  const state = getRoom(roomId);
  if (!state) return;

  for (const player of state.players) {
    const filtered = getFilteredStateForPlayer(state, player.id);
    const payload = extraData ? { ...extraData, state: filtered } : { state: filtered };
    io.to(player.id).emit(eventName, payload);
  }
}

/**
 * Registers all socket event handlers for a connected client.
 * @param io - The Socket.io server instance.
 * @param socket - The individual socket connection.
 */
export function registerHandlers(io: Server, socket: Socket): void {
  // -------------------------------------------------------------------------
  // JOIN ROOM
  // -------------------------------------------------------------------------
  socket.on(
    'join-room',
    (data: { roomId: string; playerName: string }, callback?: (response: unknown) => void) => {
      try {
        const { roomId, playerName } = data;

        if (!roomId || !playerName) {
          socket.emit('error', { message: 'Room ID and player name are required.' });
          return;
        }

        // Join the game room
        const state = joinRoom(roomId, socket.id, playerName);

        // Join the Socket.io room for broadcasts
        socket.join(roomId);

        // Store room association on the socket for disconnect handling
        (socket as Socket & { roomId?: string }).roomId = roomId;

        // Emit to the joiner
        const filtered = getFilteredStateForPlayer(state, socket.id);
        socket.emit('room-joined', { state: filtered });

        // Broadcast to everyone else in the room
        socket.to(roomId).emit('player-joined', {
          playerId: socket.id,
          playerName,
          playerCount: state.players.length,
        });

        // Also send updated state to all existing players
        emitFilteredStateToRoom(io, roomId, 'room-updated');

        if (callback) callback({ success: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to join room.';
        socket.emit('error', { message });
        if (callback) callback({ success: false, error: message });
      }
    }
  );

  // -------------------------------------------------------------------------
  // START GAME
  // -------------------------------------------------------------------------
  socket.on('start-game', (data: { roomId: string }, callback?: (response: unknown) => void) => {
    try {
      const { roomId } = data;
      const state = getRoom(roomId);

      if (!state) {
        socket.emit('error', { message: 'Room not found.' });
        return;
      }

      // Only host can start
      if (state.hostId !== socket.id) {
        socket.emit('error', { message: 'Only the host can start the game.' });
        return;
      }

      // Validate player count (3-8)
      if (state.players.length < 3) {
        socket.emit('error', { message: 'Need at least 3 players to start.' });
        return;
      }
      if (state.players.length > 8) {
        socket.emit('error', { message: 'Maximum 8 players allowed.' });
        return;
      }

      // Validate game phase
      if (state.phase !== 'waiting') {
        socket.emit('error', { message: 'Game has already started.' });
        return;
      }

      // Start the game
      const newState = startGame(state);
      updateRoom(roomId, newState);

      // Emit filtered state to each player individually
      emitFilteredStateToRoom(io, roomId, 'game-started');

      if (callback) callback({ success: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start game.';
      socket.emit('error', { message });
      if (callback) callback({ success: false, error: message });
    }
  });

  // -------------------------------------------------------------------------
  // PLAY CARD
  // -------------------------------------------------------------------------
  socket.on(
    'play-card',
    (data: { roomId: string; card: Card }, callback?: (response: unknown) => void) => {
      try {
        const { roomId, card } = data;
        const state = getRoom(roomId);

        if (!state) {
          socket.emit('error', { message: 'Room not found.' });
          return;
        }

        // Play the card (validates turn, card ownership, suit following)
        const result = playCard(state, socket.id, card);
        updateRoom(roomId, result.state);

        // Broadcast the played card to all players
        const playingPlayer = state.players.find((p) => p.id === socket.id);
        emitFilteredStateToRoom(io, roomId, 'card-played', {
          playerId: socket.id,
          playerName: playingPlayer?.name ?? 'Unknown',
          card,
        });

        if (callback) callback({ success: true });

        // If trick is complete, resolve after a delay
        if (result.trickComplete) {
          setTimeout(() => {
            const currentState = getRoom(roomId);
            if (!currentState) return;

            const trickResult = resolveTrick(currentState);
            updateRoom(roomId, trickResult.state);

            // Find winner name
            const winner = trickResult.state.players.find((p) => p.id === trickResult.winnerId);

            // Emit trick resolution to all players
            emitFilteredStateToRoom(io, roomId, 'trick-resolved', {
              winnerId: trickResult.winnerId,
              winnerName: winner?.name ?? 'Unknown',
              cutCards: trickResult.cutCards,
            });

            // Emit eliminations
            for (const eliminatedId of trickResult.eliminatedPlayers) {
              const eliminatedPlayer = trickResult.state.players.find(
                (p) => p.id === eliminatedId
              );
              io.to(roomId).emit('player-eliminated', {
                playerId: eliminatedId,
                playerName: eliminatedPlayer?.name ?? 'Unknown',
              });
            }

            // Check game over
            if (checkGameOver(trickResult.state)) {
              const bhabhiPlayer = trickResult.state.players.find(
                (p) => p.id === trickResult.state.bhabhi
              );
              io.to(roomId).emit('game-over', {
                bhabhiId: trickResult.state.bhabhi,
                bhabhiName: bhabhiPlayer?.name ?? 'Unknown',
              });
            }
          }, 1500);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Invalid move.';
        socket.emit('invalid-move', { message });
        if (callback) callback({ success: false, error: message });
      }
    }
  );

  // -------------------------------------------------------------------------
  // DISCONNECT
  // -------------------------------------------------------------------------
  socket.on('disconnect', () => {
    const roomId =
      (socket as Socket & { roomId?: string }).roomId ?? findPlayerRoom(socket.id);
    if (!roomId) return;

    console.log(`Player ${socket.id} disconnected from room ${roomId}`);

    const updatedState = removePlayerFromRoom(roomId, socket.id);

    if (!updatedState) {
      // Room was deleted (no players left)
      console.log(`Room ${roomId} deleted — no players remaining.`);
      return;
    }

    // Notify remaining players
    io.to(roomId).emit('player-disconnected', {
      playerId: socket.id,
    });

    // Send updated state to remaining players
    emitFilteredStateToRoom(io, roomId, 'room-updated');

    // If game was in progress and is now over, emit game-over
    if (checkGameOver(updatedState) && updatedState.phase === 'finished') {
      const bhabhiPlayer = updatedState.players.find(
        (p) => p.id === updatedState.bhabhi
      );
      io.to(roomId).emit('game-over', {
        bhabhiId: updatedState.bhabhi,
        bhabhiName: bhabhiPlayer?.name ?? 'Unknown',
      });
    }
  });
}
