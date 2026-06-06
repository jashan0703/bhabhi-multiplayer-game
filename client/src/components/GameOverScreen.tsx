import type { Player } from '../types/game';
import './GameOverScreen.css';

interface GameOverScreenProps {
  bhabhiId: string | null;
  players: Player[];
  eliminatedIds: string[];
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export default function GameOverScreen({
  bhabhiId,
  players,
  eliminatedIds,
  onPlayAgain,
  onBackToLobby,
}: GameOverScreenProps) {
  // Find Bhabhi player
  const bhabhiPlayer = players.find((p) => p.id === bhabhiId);

  // Generate rankings based on elimination order
  // The first eliminated player is #1, the second is #2, etc.
  // The Bhabhi player (last remaining) is at the bottom.
  const rankingList: { rank: number; name: string; status: string }[] = [];

  eliminatedIds.forEach((id, index) => {
    const player = players.find((p) => p.id === id);
    if (player) {
      rankingList.push({
        rank: index + 1,
        name: player.name,
        status: 'Safe',
      });
    }
  });

  // If bhabhi is not already added, add them at the bottom
  if (bhabhiPlayer && !eliminatedIds.includes(bhabhiPlayer.id)) {
    rankingList.push({
      rank: rankingList.length + 1,
      name: bhabhiPlayer.name,
      status: 'BHABHI 🚨',
    });
  }

  // Fallback if some player didn't get added
  players.forEach((player) => {
    if (!eliminatedIds.includes(player.id) && player.id !== bhabhiId) {
      rankingList.push({
        rank: rankingList.length + 1,
        name: player.name,
        status: 'Safe',
      });
    }
  });

  return (
    <div className="game-over-overlay">
      {/* CSS Confetti / Sparks */}
      <div className="sparkles">
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className={`spark spark-${i}`} />
        ))}
      </div>

      <div className="game-over-card">
        <div className="game-over-title">GAME OVER</div>
        
        {bhabhiPlayer && (
          <div className="bhabhi-showcase">
            <div className="bhabhi-avatar">
              <span className="bhabhi-avatar-symbol">🚨</span>
            </div>
            <div className="bhabhi-label">THE BHABHI IS</div>
            <div className="bhabhi-name">{bhabhiPlayer.name}</div>
          </div>
        )}

        <div className="rankings-section">
          <h3>FINAL STANDINGS</h3>
          <div className="rankings-list">
            {rankingList.map((entry) => (
              <div
                key={entry.rank}
                className={`ranking-row ${
                  entry.status.includes('BHABHI') ? 'row-bhabhi' : 'row-safe'
                }`}
              >
                <span className="row-rank">#{entry.rank}</span>
                <span className="row-name">{entry.name}</span>
                <span className={`row-status ${entry.status.includes('Safe') ? 'safe' : 'bhabhi'}`}>
                  {entry.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="game-over-actions">
          <button className="btn-play-again" onClick={onPlayAgain}>
            Play Again
          </button>
          <button className="btn-back-lobby" onClick={onBackToLobby}>
            Back to Lobby
          </button>
        </div>
      </div>
    </div>
  );
}
