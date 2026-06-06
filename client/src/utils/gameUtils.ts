import type { Card, GameState, Suit } from '../types/game';

/**
 * Returns the valid cards a player can play.
 * If leadSuit is set and player has card(s) of that suit, they must follow suit.
 * Otherwise, they can play any card (a cut).
 */
export function getValidCards(hand: Card[], leadSuit: Suit | null): Card[] {
  if (!leadSuit) {
    return [...hand];
  }
  const matchingCards = hand.filter((c) => c.suit === leadSuit);
  if (matchingCards.length > 0) {
    return matchingCards;
  }
  return [...hand];
}

/**
 * Returns true if it is the player's turn.
 */
export function isMyTurn(state: GameState, myId: string): boolean {
  return state.currentPlayerId === myId && state.phase === 'playing';
}

interface SeatPosition {
  left: string;
  top: string;
  transform: string;
}

/**
 * Computes seat positions around an oval table.
 * Index 0 in the returned array corresponds to the player at myIndex (bottom center).
 * The remaining players are distributed clockwise around the table.
 *
 * Positions are defined as percentages of the table container.
 */
export function getPlayerSeatPositions(totalPlayers: number, myIndex: number): SeatPosition[] {
  const positions: SeatPosition[] = [];
  
  // Reorder players so that 'myIndex' is at index 0 (bottom center)
  // We want to generate position specs for index 0, 1, ..., totalPlayers - 1 in that reordered array.
  // Then we map them back to the original index.
  
  // Let's pre-define layouts based on the active player count (3 to 8).
  // These positions are for the players around the table, starting from the one next to us (clockwise).
  // The current player (me) is always at bottom center, so we don't need a seat for them in PlayerSeats,
  // or we can include them at bottom center but style them differently.
  // Let's include positions for ALL players, where index 0 of the reordered list is at the bottom.
  // Then we can render seats for players 1 to N-1 (since player 0 is the current player at the bottom).
  
  // Let's define the positions for the reordered players:
  // index 0: bottom center
  // index 1..N-1: placed around the top/sides
  
  // We'll return an array of positions of size `totalPlayers`.
  // positions[i] will be the seat position for the player at original index `i`.
  
  for (let originalIdx = 0; originalIdx < totalPlayers; originalIdx++) {
    // Calculate relative index: how far is this player from 'me' (clockwise)
    const relIdx = (originalIdx - myIndex + totalPlayers) % totalPlayers;
    
    let pos: SeatPosition = { left: '50%', top: '85%', transform: 'translate(-50%, -50%)' }; // default bottom
    
    if (relIdx === 0) {
      // Current player (bottom)
      pos = { left: '50%', top: '90%', transform: 'translate(-50%, -50%)' };
    } else {
      // Place others around the oval
      // We have totalPlayers - 1 other players to place.
      // We want to spread them from the left side, around the top, to the right side.
      
      // Let's define manual layout coordinates for each playerCount to make it look perfect
      switch (totalPlayers) {
        case 3:
          if (relIdx === 1) pos = { left: '15%', top: '35%', transform: 'translate(-50%, -50%)' }; // Left top
          if (relIdx === 2) pos = { left: '85%', top: '35%', transform: 'translate(-50%, -50%)' }; // Right top
          break;
          
        case 4:
          if (relIdx === 1) pos = { left: '12%', top: '45%', transform: 'translate(-50%, -50%)' }; // Left middle
          if (relIdx === 2) pos = { left: '50%', top: '15%', transform: 'translate(-50%, -50%)' }; // Top center
          if (relIdx === 3) pos = { left: '88%', top: '45%', transform: 'translate(-50%, -50%)' }; // Right middle
          break;
          
        case 5:
          if (relIdx === 1) pos = { left: '12%', top: '55%', transform: 'translate(-50%, -50%)' }; // Left bottom
          if (relIdx === 2) pos = { left: '25%', top: '20%', transform: 'translate(-50%, -50%)' }; // Left top
          if (relIdx === 3) pos = { left: '75%', top: '20%', transform: 'translate(-50%, -50%)' }; // Right top
          if (relIdx === 4) pos = { left: '88%', top: '55%', transform: 'translate(-50%, -50%)' }; // Right bottom
          break;
          
        case 6:
          if (relIdx === 1) pos = { left: '12%', top: '60%', transform: 'translate(-50%, -50%)' }; // Left bottom
          if (relIdx === 2) pos = { left: '15%', top: '30%', transform: 'translate(-50%, -50%)' }; // Left top
          if (relIdx === 3) pos = { left: '50%', top: '15%', transform: 'translate(-50%, -50%)' }; // Top center
          if (relIdx === 4) pos = { left: '85%', top: '30%', transform: 'translate(-50%, -50%)' }; // Right top
          if (relIdx === 5) pos = { left: '88%', top: '60%', transform: 'translate(-50%, -50%)' }; // Right bottom
          break;
          
        case 7:
          if (relIdx === 1) pos = { left: '12%', top: '65%', transform: 'translate(-50%, -50%)' }; // Left bottom
          if (relIdx === 2) pos = { left: '12%', top: '40%', transform: 'translate(-50%, -50%)' }; // Left middle
          if (relIdx === 3) pos = { left: '30%', top: '18%', transform: 'translate(-50%, -50%)' }; // Left top
          if (relIdx === 4) pos = { left: '70%', top: '18%', transform: 'translate(-50%, -50%)' }; // Right top
          if (relIdx === 5) pos = { left: '88%', top: '40%', transform: 'translate(-50%, -50%)' }; // Right middle
          if (relIdx === 6) pos = { left: '88%', top: '65%', transform: 'translate(-50%, -50%)' }; // Right bottom
          break;
          
        case 8:
        default:
          if (relIdx === 1) pos = { left: '12%', top: '65%', transform: 'translate(-50%, -50%)' }; // Left bottom
          if (relIdx === 2) pos = { left: '12%', top: '42%', transform: 'translate(-50%, -50%)' }; // Left middle
          if (relIdx === 3) pos = { left: '22%', top: '22%', transform: 'translate(-50%, -50%)' }; // Left top
          if (relIdx === 4) pos = { left: '50%', top: '15%', transform: 'translate(-50%, -50%)' }; // Top center
          if (relIdx === 5) pos = { left: '78%', top: '22%', transform: 'translate(-50%, -50%)' }; // Right top
          if (relIdx === 6) pos = { left: '88%', top: '42%', transform: 'translate(-50%, -50%)' }; // Right middle
          if (relIdx === 7) pos = { left: '88%', top: '65%', transform: 'translate(-50%, -50%)' }; // Right bottom
          break;
      }
    }
    
    positions[originalIdx] = pos;
  }
  
  return positions;
}
