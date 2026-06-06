import { useState, useMemo } from 'react';
import type { Card } from '../types/game';
import { sortHand } from '../utils/cardUtils';
import PlayingCard from './PlayingCard';
import './PlayerHand.css';

interface PlayerHandProps {
  cards: Card[];
  validCards: Card[];
  isMyTurn: boolean;
  onPlayCard: (card: Card) => void;
}

export default function PlayerHand({
  cards,
  validCards,
  isMyTurn,
  onPlayCard,
}: PlayerHandProps) {
  const [sorted, setSorted] = useState(false);

  const displayCards = useMemo(() => {
    return sorted ? sortHand(cards) : cards;
  }, [cards, sorted]);

  const isCardValid = (card: Card): boolean => {
    return validCards.some(
      (vc) => vc.suit === card.suit && vc.value === card.value
    );
  };

  const totalCards = displayCards.length;

  const getCardStyle = (index: number): React.CSSProperties => {
    const maxRotation = 15;
    const centerIndex = (totalCards - 1) / 2;
    const normalizedIndex = index - centerIndex;
    const rotationStep = totalCards > 1 ? (maxRotation * 2) / (totalCards - 1) : 0;
    const rotation = totalCards > 1 ? normalizedIndex * rotationStep : 0;

    // Arc effect: cards in center are higher
    const distFromCenter = Math.abs(normalizedIndex) / Math.max(centerIndex, 1);
    const translateY = distFromCenter * distFromCenter * 25;

    // Horizontal spread
    const spreadWidth = Math.min(totalCards * 35, 600);
    const cardSpacing = totalCards > 1 ? spreadWidth / (totalCards - 1) : 0;
    const translateX = totalCards > 1 ? (index - centerIndex) * cardSpacing : 0;

    return {
      transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotation}deg)`,
      zIndex: index,
    };
  };

  return (
    <div className={`player-hand-container ${!isMyTurn ? 'not-my-turn' : ''}`}>
      <div className="hand-info">
        <button
          className="sort-btn"
          onClick={() => setSorted(!sorted)}
          title="Sort hand"
        >
          {sorted ? '🔀 Unsort' : '🃏 Sort'}
        </button>
        <span className="card-count-badge">
          {cards.length} card{cards.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="hand-cards">
        {displayCards.map((card, index) => {
          const playable = isMyTurn && isCardValid(card);
          return (
            <div
              key={`${card.suit}-${card.value}`}
              className={`hand-card-wrapper ${playable ? 'can-play' : ''}`}
              style={getCardStyle(index)}
            >
              <PlayingCard
                card={card}
                isPlayable={playable}
                onClick={() => {
                  if (playable) onPlayCard(card);
                }}
                size="md"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
