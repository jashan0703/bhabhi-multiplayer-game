import { useState, useMemo } from 'react';
import type { Player } from '../types/game';
import './WaitingRoom.css';

interface WaitingRoomProps {
  players: Player[];
  hostId: string | null;
  myPlayerId: string | null;
  onJoinRoom: (roomId: string, playerName: string) => void;
  onStartGame: () => void;
  isConnected: boolean;
  roomId: string | null;
}

function generateRoomId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function WaitingRoom({
  players,
  hostId,
  myPlayerId,
  onJoinRoom,
  onStartGame,
  isConnected,
  roomId: currentRoomId,
}: WaitingRoomProps) {
  const [roomId, setRoomId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const isInRoom = currentRoomId !== null;
  const isHost = myPlayerId === hostId;
  const canStart = isHost && players.length >= 3;

  const handleJoin = () => {
    if (!roomId.trim() || !playerName.trim()) return;
    setIsJoining(true);
    onJoinRoom(roomId.trim().toUpperCase(), playerName.trim());
  };

  const handleCreate = () => {
    if (!playerName.trim()) return;
    const newRoomId = generateRoomId();
    setRoomId(newRoomId);
    setIsJoining(true);
    onJoinRoom(newRoomId, playerName.trim());
  };

  const handleGenerateId = () => {
    setRoomId(generateRoomId());
  };

  const handleCopyRoomId = async () => {
    if (currentRoomId) {
      try {
        await navigator.clipboard.writeText(currentRoomId);
      } catch {
        // Fallback for clipboard API not available
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleJoin();
    }
  };

  const floatingSuits = useMemo(() => {
    const suits = ['♠', '♥', '♦', '♣'];
    return Array.from({ length: 20 }, (_, i) => ({
      id: i,
      suit: suits[i % 4],
      left: Math.random() * 100,
      delay: Math.random() * 20,
      duration: 15 + Math.random() * 20,
      size: 16 + Math.random() * 32,
      opacity: 0.03 + Math.random() * 0.05,
    }));
  }, []);

  return (
    <div className="waiting-room">
      {/* Floating background suits */}
      <div className="floating-suits">
        {floatingSuits.map((s) => (
          <span
            key={s.id}
            className="floating-suit"
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.duration}s`,
              fontSize: `${s.size}px`,
              opacity: s.opacity,
            }}
          >
            {s.suit}
          </span>
        ))}
      </div>

      {/* Title */}
      <div className="waiting-room-header">
        <h1 className="game-title">BHABHI</h1>
        <p className="game-subtitle">The Classic Card Game</p>
      </div>

      <div className="waiting-room-content">
        {/* Left Panel - Room Controls */}
        <div className="panel room-panel">
          <div className="panel-inner">
            {!isInRoom ? (
              <>
                <h2 className="panel-title">Join or Create a Room</h2>

                <div className="input-group">
                  <label className="input-label">Your Name</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Enter your name..."
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={20}
                    disabled={isJoining}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Room Code</label>
                  <div className="input-with-button">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Enter room code..."
                      value={roomId}
                      onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                      onKeyDown={handleKeyDown}
                      maxLength={10}
                      disabled={isJoining}
                    />
                    <button
                      className="btn-icon"
                      onClick={handleGenerateId}
                      title="Generate Random Code"
                      disabled={isJoining}
                    >
                      🎲
                    </button>
                  </div>
                </div>

                <div className="button-group">
                  <button
                    className="btn btn-primary"
                    onClick={handleJoin}
                    disabled={!playerName.trim() || !roomId.trim() || !isConnected || isJoining}
                  >
                    Join Room
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={handleCreate}
                    disabled={!playerName.trim() || !isConnected || isJoining}
                  >
                    Create Room
                  </button>
                </div>

                {!isConnected && (
                  <div className="connection-warning">
                    <span className="warning-dot" />
                    Connecting to server...
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="panel-title">Room Created</h2>
                <div className="room-id-display">
                  <span className="room-id-label">Room Code</span>
                  <div className="room-id-value" onClick={handleCopyRoomId}>
                    <span>{currentRoomId}</span>
                    <span className="copy-icon" title="Copy to clipboard">📋</span>
                  </div>
                  <span className="room-id-hint">Share this code with friends</span>
                </div>

                {isHost && (
                  <button
                    className="btn btn-start"
                    onClick={onStartGame}
                    disabled={!canStart}
                  >
                    {canStart ? '🎮 Start Game' : `Need ${3 - players.length} more player${3 - players.length !== 1 ? 's' : ''}`}
                  </button>
                )}

                {!isHost && (
                  <div className="waiting-host">
                    <div className="waiting-dots">
                      <span />
                      <span />
                      <span />
                    </div>
                    <p>Waiting for host to start...</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Panel - Player List */}
        <div className="panel players-panel">
          <div className="panel-inner">
            <h2 className="panel-title">
              Players
              {isInRoom && (
                <span className="player-count">{players.length}/8</span>
              )}
            </h2>

            {!isInRoom ? (
              <div className="no-players">
                <span className="no-players-icon">👥</span>
                <p>Join a room to see players</p>
              </div>
            ) : (
              <div className="player-list">
                {players.map((player, index) => (
                  <div
                    key={player.id}
                    className="player-item"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="player-avatar-small">
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="player-info">
                      <span className="player-name-text">
                        {player.name}
                        {player.id === myPlayerId && (
                          <span className="you-badge">YOU</span>
                        )}
                      </span>
                      {player.id === hostId && (
                        <span className="host-badge">HOST</span>
                      )}
                    </div>
                  </div>
                ))}
                {players.length < 3 && (
                  <div className="player-item player-placeholder">
                    <div className="player-avatar-small placeholder-avatar">?</div>
                    <div className="player-info">
                      <span className="player-name-text placeholder-text">
                        Waiting for players...
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
