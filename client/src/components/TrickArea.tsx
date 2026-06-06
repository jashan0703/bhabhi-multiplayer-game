import type { TrickPlay, Suit } from '../types/game';
import PlayingCard from './PlayingCard';
import { getSuitSymbol } from '../utils/cardUtils';
import './TrickArea.css';

interface TrickAreaProps {
  currentTrick: TrickPlay[];
  leadSuit: Suit | null;
  roundNumber: number;
}

export default function TrickArea({ currentTrick, leadSuit, roundNumber }: TrickAreaProps) {
  return (
    <div className="trick-area-container">
      {/* Trick Info / Status Badges */}
      <div className="trick-info">
        <div className="round-badge">TRICK {roundNumber}</div>
        {leadSuit && (
          <div className="lead-suit-badge">
            LEAD: <span className={`suit-symbol suit-${leadSuit}`}>{getSuitSymbol(leadSuit)}</span>
          </div>
        )}
      </div>

      <div className="trick-table-center">
        {currentTrick.length === 0 ? (
          <div className="empty-trick-placeholder">
            <div className="placeholder-content">
              <span className="placeholder-icon">🃏</span>
              <p>Waiting for lead card...</p>
            </div>
          </div>
        ) : (
          <div className="trick-cards-grid">
            {currentTrick.map((play, index) => (
              <div
                key={play.playerId + '-' + index}
                className="trick-card-wrapper animate-card-throw"
              >
                <div className="trick-card-player-name">{play.playerName}</div>
                <PlayingCard card={play.card} size="sm" isPlayable={false} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
