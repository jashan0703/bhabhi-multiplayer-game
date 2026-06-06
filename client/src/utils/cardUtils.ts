import type { Card, Suit } from '../types/game';

export function getSuitSymbol(suit: Suit): string {
  switch (suit) {
    case 'spades':
      return '♠';
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
    default:
      return '';
  }
}

export function getSuitColor(suit: Suit): string {
  switch (suit) {
    case 'hearts':
    case 'diamonds':
      return '#ef4444'; // Red
    case 'spades':
    case 'clubs':
      return '#1e293b'; // Slate/Black
    default:
      return '#000000';
  }
}

export function sortHand(cards: Card[]): Card[] {
  const suitOrder: Record<Suit, number> = {
    spades: 0,
    hearts: 1,
    diamonds: 2,
    clubs: 3,
  };

  return [...cards].sort((a, b) => {
    if (a.suit !== b.suit) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    return b.rank - a.rank; // Descending rank (Ace first)
  });
}

export function formatCardName(card: Card): string {
  const suitNames: Record<Suit, string> = {
    spades: 'Spades',
    hearts: 'Hearts',
    diamonds: 'Diamonds',
    clubs: 'Clubs',
  };
  return `${card.value} of ${suitNames[card.suit]}`;
}
