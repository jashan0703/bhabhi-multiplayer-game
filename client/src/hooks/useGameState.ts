import { useEffect, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import type { GameState, GameLogEntry, Card } from '../types/game';
import { formatCardName } from '../utils/cardUtils';

export function useGameState(socket: Socket | null) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [gameLog, setGameLog] = useState<GameLogEntry[]>([]);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Helper to add log entries
  const addLog = useCallback((message: string, type: GameLogEntry['type']) => {
    setGameLog((prev) => [
      ...prev,
      {
        message,
        timestamp: Date.now(),
        type,
      },
    ]);
  }, []);

  // Listeners for socket events
  useEffect(() => {
    if (!socket) return;

    // Capture our own socket ID as player ID
    setMyPlayerId(socket.id || null);

    const handleRoomJoined = (data: { state: GameState }) => {
      setGameState(data.state);
      setMyPlayerId(socket.id || null);
      setGameLog([]);
      addLog(`Joined room ${data.state.roomId}`, 'join');
    };

    const handlePlayerJoined = (data: { playerId: string; playerName: string; playerCount: number }) => {
      addLog(`${data.playerName} joined the room. (${data.playerCount} players)`, 'join');
    };

    const handleRoomUpdated = (data: { state: GameState }) => {
      setGameState(data.state);
    };

    const handleGameStarted = (data: { state: GameState }) => {
      setGameState(data.state);
      addLog('Game has started! Good luck!', 'system');
      // Highlight who starts
      const firstPlayer = data.state.players.find(p => p.id === data.state.currentPlayerId);
      if (firstPlayer) {
        addLog(`${firstPlayer.name} has the Ace of Spades and leads the first trick.`, 'system');
      }
    };

    const handleCardPlayed = (data: { playerId: string; playerName: string; card: Card; state: GameState }) => {
      setGameState(data.state);
      addLog(`${data.playerName} played the ${formatCardName(data.card)}.`, 'play');
    };

    const handleTrickResolved = (data: { winnerId: string; winnerName: string; cutCards: Card[]; state: GameState }) => {
      setGameState(data.state);
      
      if (data.cutCards.length > 0) {
        const cutNames = data.cutCards.map(formatCardName).join(', ');
        addLog(
          `💥 CUT! ${data.winnerName} wins the trick but collects ${data.cutCards.length} cut card(s): ${cutNames}.`,
          'cut'
        );
      } else {
        addLog(`🏆 ${data.winnerName} wins the trick!`, 'win');
      }
    };

    const handlePlayerEliminated = (data: { playerId: string; playerName: string }) => {
      addLog(`🎉 ${data.playerName} has emptied their hand and is safe!`, 'eliminate');
    };

    const handleGameOver = (data: { bhabhiId: string; bhabhiName: string }) => {
      addLog(`🚨 GAME OVER! ${data.bhabhiName} is the BHABHI (loser)!`, 'system');
    };

    const handlePlayerDisconnected = (data: { playerId: string }) => {
      // Find player name from current state
      setGameState((current) => {
        if (!current) return current;
        const player = current.players.find(p => p.id === data.playerId);
        if (player) {
          addLog(`${player.name} disconnected.`, 'leave');
        }
        return current;
      });
    };

    const handleInvalidMove = (data: { message: string }) => {
      setErrorMessage(data.message);
      setTimeout(() => setErrorMessage(null), 3000);
    };

    const handleSocketError = (data: { message: string }) => {
      setErrorMessage(data.message);
      setTimeout(() => setErrorMessage(null), 3000);
    };

    socket.on('room-joined', handleRoomJoined);
    socket.on('player-joined', handlePlayerJoined);
    socket.on('room-updated', handleRoomUpdated);
    socket.on('game-started', handleGameStarted);
    socket.on('card-played', handleCardPlayed);
    socket.on('trick-resolved', handleTrickResolved);
    socket.on('player-eliminated', handlePlayerEliminated);
    socket.on('game-over', handleGameOver);
    socket.on('player-disconnected', handlePlayerDisconnected);
    socket.on('invalid-move', handleInvalidMove);
    socket.on('error', handleSocketError);

    return () => {
      socket.off('room-joined', handleRoomJoined);
      socket.off('player-joined', handlePlayerJoined);
      socket.off('room-updated', handleRoomUpdated);
      socket.off('game-started', handleGameStarted);
      socket.off('card-played', handleCardPlayed);
      socket.off('trick-resolved', handleTrickResolved);
      socket.off('player-eliminated', handlePlayerEliminated);
      socket.off('game-over', handleGameOver);
      socket.off('player-disconnected', handlePlayerDisconnected);
      socket.off('invalid-move', handleInvalidMove);
      socket.off('error', handleSocketError);
    };
  }, [socket, addLog]);

  // Actions
  const joinRoom = useCallback(
    (roomId: string, playerName: string) => {
      if (socket) {
        socket.emit('join-room', { roomId, playerName });
      }
    },
    [socket]
  );

  const startGame = useCallback(
    (roomId: string) => {
      if (socket) {
        socket.emit('start-game', { roomId });
      }
    },
    [socket]
  );

  const playCard = useCallback(
    (roomId: string, card: Card) => {
      if (socket) {
        socket.emit('play-card', { roomId, card });
      }
    },
    [socket]
  );

  const resetGame = useCallback(() => {
    setGameState(null);
    setGameLog([]);
    setErrorMessage(null);
  }, []);

  return {
    gameState,
    gameLog,
    myPlayerId,
    errorMessage,
    joinRoom,
    startGame,
    playCard,
    resetGame,
  };
}
