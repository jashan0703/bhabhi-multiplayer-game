import type { Player, TrickPlay } from '../types/game';
import { getPlayerSeatPositions } from '../utils/gameUtils';
import PlayingCard from './PlayingCard';
import './PlayerSeats.css';

interface PlayerSeatsProps {
  players: Player[];
  currentPlayerId: string | null;
  myPlayerId: string | null;
  currentTrick: TrickPlay[];
}

export default function PlayerSeats({
  players,
  currentPlayerId,
  myPlayerId,
  currentTrick,
}: PlayerSeatsProps) {
  const myIndex = players.findIndex((p) => p.id === myPlayerId);
  const safeMyIndex = myIndex === -1 ? 0 : myIndex;
  
  // Calculate position coordinates for all players relative to "me" (index 0)
  const seatPositions = getPlayerSeatPositions(players.length, safeMyIndex);

  // Helper to extract initials
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="player-seats-container">
      {players.map((player, index) => {
        // Current player (me) is rendered at the bottom center.
        // We will only render seats for OTHER players around the table.
        if (player.id === myPlayerId) {
          return null; // Rendered elsewhere (PlayerHand/GameRoom)
        }

        const seatStyle = seatPositions[index];
        const isCurrentTurn = currentPlayerId === player.id;
        
        // Find if this player played a card in the current trick
        const play = currentTrick.find((tp) => tp.playerId === player.id);

        return (
          <div
            key={player.id}
            className={`player-seat ${isCurrentTurn ? 'active-turn' : ''} ${
              player.isEliminated ? 'eliminated' : ''
            }`}
            style={{
              left: seatStyle.left,
              top: seatStyle.top,
              transform: seatStyle.transform,
            } as React.CSSProperties}
          >
            {/* Player Avatar Card */}
            <div className="avatar-circle">
              {player.isEliminated ? (
                <span className="eliminated-checkmark">✓</span>
              ) : (
                <span className="avatar-initials">{getInitials(player.name)}</span>
              )}
              
              {/* Card Count Badge */}
              {!player.isEliminated && (
                <div className="card-count-badge">
                  {player.cardCount}
                </div>
              )}
            </div>

            {/* Player Info Box */}
            <div className="player-info-card">
              <div className="player-name">{player.name}</div>
              {player.isEliminated ? (
                <div className="player-status status-safe">SAFE</div>
              ) : isCurrentTurn ? (
                <div className="player-status status-thinking">THINKING...</div>
              ) : (
                <div className="player-status">IN GAME</div>
              )}
            </div>

            {/* Played card display next to seat */}
            {play && (
              <div className="seat-played-card">
                <PlayingCard card={play.card} size="sm" isPlayable={false} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
