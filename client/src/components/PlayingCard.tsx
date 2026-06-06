import type { Card } from '../types/game';
import { getSuitSymbol, getSuitColor } from '../utils/cardUtils';
import './PlayingCard.css';

interface PlayingCardProps {
  card: Card;
  isPlayable?: boolean;
  isFaceDown?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

export default function PlayingCard({
  card,
  isPlayable = true,
  isFaceDown = false,
  onClick,
  size = 'md',
}: PlayingCardProps) {
  const suitSymbol = getSuitSymbol(card.suit);
  const suitColor = getSuitColor(card.suit);

  const handleClick = () => {
    if (isPlayable && onClick) {
      onClick();
    }
  };

  if (isFaceDown) {
    return (
      <div className={`playing-card card-back card-${size}`}>
        <div className="card-back-pattern">
          <div className="card-back-inner">
            <span className="card-back-symbol">♠</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`playing-card card-face card-${size} ${isPlayable ? 'playable' : 'not-playable'}`}
      onClick={handleClick}
      style={{ '--suit-color': suitColor } as React.CSSProperties}
    >
      <div className="card-corner card-corner-top">
        <span className="card-value">{card.value}</span>
        <span className="card-suit-small">{suitSymbol}</span>
      </div>
      <div className="card-center">
        <span className="card-suit-large">{suitSymbol}</span>
      </div>
      <div className="card-corner card-corner-bottom">
        <span className="card-value">{card.value}</span>
        <span className="card-suit-small">{suitSymbol}</span>
      </div>
    </div>
  );
}
