export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export interface Card {
  suit: Suit;
  value: string;
  rank: number;
}

export interface Player {
  id: string;
  name: string;
  hand?: Card[];  // Only visible to the current player
  cardCount: number;
  isEliminated: boolean;
}

export interface TrickPlay {
  playerId: string;
  playerName: string;
  card: Card;
}

export interface GameState {
  roomId: string;
  players: Player[];
  currentTrick: TrickPlay[];
  leadSuit: Suit | null;
  leadPlayerId: string | null;
  currentPlayerId: string | null;
  eliminated: string[];
  bhabhi: string | null;
  phase: 'waiting' | 'playing' | 'finished';
  trickHistory: TrickPlay[][];
  hostId: string;
}

export interface GameLogEntry {
  message: string;
  timestamp: number;
  type: 'play' | 'win' | 'cut' | 'eliminate' | 'system' | 'join' | 'leave';
}
