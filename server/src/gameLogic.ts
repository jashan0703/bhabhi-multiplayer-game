// ============================================================================
// Bhabhi Card Game — Pure Game Logic
// All functions are pure: no side effects, no direct state mutation.
// ============================================================================

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export interface Card {
  suit: Suit;
  value: string;
  rank: number;
}

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  isEliminated: boolean;
}

export interface TrickPlay {
  playerId: string;
  playerName: string;
  card: Card;
}

export type GamePhase = 'waiting' | 'playing' | 'finished';

export interface GameState {
  roomId: string;
  players: Player[];
  currentTrick: TrickPlay[];
  leadSuit: Suit | null;
  leadPlayerId: string | null;
  currentPlayerId: string | null;
  eliminated: string[];
  bhabhi: string | null;
  phase: GamePhase;
  trickHistory: TrickPlay[][];
  hostId: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const VALUES: { value: string; rank: number }[] = [
  { value: '2', rank: 2 },
  { value: '3', rank: 3 },
  { value: '4', rank: 4 },
  { value: '5', rank: 5 },
  { value: '6', rank: 6 },
  { value: '7', rank: 7 },
  { value: '8', rank: 8 },
  { value: '9', rank: 9 },
  { value: '10', rank: 10 },
  { value: 'J', rank: 11 },
  { value: 'Q', rank: 12 },
  { value: 'K', rank: 13 },
  { value: 'A', rank: 14 },
];

/**
 * Fisher-Yates (Knuth) shuffle — returns a new shuffled array.
 * @param arr - The array to shuffle.
 * @returns A new array with elements in random order.
 */
function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---------------------------------------------------------------------------
// Pure Game Functions
// ---------------------------------------------------------------------------

/**
 * Creates a standard 52-card deck, shuffled using Fisher-Yates.
 * @returns A shuffled array of 52 Card objects.
 */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const { value, rank } of VALUES) {
      deck.push({ suit, value, rank });
    }
  }
  return shuffle(deck);
}

/**
 * Deals cards to `playerCount` players as evenly as possible.
 * Any leftover cards go to the player at index 0.
 * @param deck - The full deck of cards.
 * @param playerCount - Number of players (3-8).
 * @returns An array of card arrays, one per player.
 */
export function dealCards(deck: Card[], playerCount: number): Card[][] {
  const hands: Card[][] = Array.from({ length: playerCount }, () => []);
  const cardsPerPlayer = Math.floor(deck.length / playerCount);
  const remainder = deck.length % playerCount;

  let idx = 0;
  for (let p = 0; p < playerCount; p++) {
    const count = cardsPerPlayer + (p < remainder ? 1 : 0);
    hands[p] = deck.slice(idx, idx + count);
    idx += count;
  }

  // Move any remainder cards that weren't already given to index 0.
  // With the approach above, remainder cards are distributed starting from index 0,
  // so index 0 already gets extra cards. But per the spec, ALL leftovers go to index 0.
  // Re-implement to match spec exactly: deal evenly, then give remainder to player 0.
  const evenHands: Card[][] = Array.from({ length: playerCount }, () => []);
  let i = 0;
  for (let p = 0; p < playerCount; p++) {
    evenHands[p] = deck.slice(i, i + cardsPerPlayer);
    i += cardsPerPlayer;
  }
  // Remaining cards go to player 0
  const leftover = deck.slice(i);
  evenHands[0] = [...evenHands[0], ...leftover];

  return evenHands;
}

/**
 * Returns the numeric rank of a card (2=2, ..., A=14).
 * @param card - The card to evaluate.
 * @returns The numeric rank.
 */
export function getCardRank(card: Card): number {
  return card.rank;
}

/**
 * Finds the trick play with the highest card rank of the lead suit.
 * Only cards matching the lead suit compete; cut cards are ignored.
 * If no card matches the lead suit (shouldn't happen since leader always plays lead suit),
 * returns the first play.
 * @param trickPlays - The plays in the current trick.
 * @param leadSuit - The suit that was led.
 * @returns The TrickPlay with the highest card of the lead suit.
 */
export function getHighestCard(trickPlays: TrickPlay[], leadSuit: Suit): TrickPlay {
  const leadSuitPlays = trickPlays.filter((tp) => tp.card.suit === leadSuit);

  // If somehow no one followed lead suit, return the first play (leader)
  if (leadSuitPlays.length === 0) {
    return trickPlays[0];
  }

  let highest = leadSuitPlays[0];
  for (let i = 1; i < leadSuitPlays.length; i++) {
    if (leadSuitPlays[i].card.rank > highest.card.rank) {
      highest = leadSuitPlays[i];
    }
  }
  return highest;
}

/**
 * Returns the valid cards a player can play given the lead suit.
 * If the player has cards of the lead suit, only those are valid.
 * If the player has no cards of the lead suit (or lead suit is null — first play), all cards are valid.
 * @param hand - The player's current hand.
 * @param leadSuit - The current lead suit, or null if this is the first play of the trick.
 * @returns An array of valid cards to play.
 */
export function getValidCards(hand: Card[], leadSuit: Suit | null): Card[] {
  if (leadSuit === null) {
    return [...hand];
  }
  const suitCards = hand.filter((c) => c.suit === leadSuit);
  return suitCards.length > 0 ? suitCards : [...hand];
}

/**
 * Finds the index of the player who holds the Ace of Spades.
 * @param players - Array of players with dealt hands.
 * @returns The index of the player holding the Ace of Spades, or 0 if not found.
 */
function findAceOfSpadesHolder(players: Player[]): number {
  for (let i = 0; i < players.length; i++) {
    if (players[i].hand.some((c) => c.suit === 'spades' && c.value === 'A')) {
      return i;
    }
  }
  return 0;
}

/**
 * Initializes the game: deals cards, finds the Ace of Spades holder,
 * and sets the game phase to 'playing'.
 * @param state - The current game state (in 'waiting' phase).
 * @returns A new GameState with cards dealt and phase set to 'playing'.
 */
export function startGame(state: GameState): GameState {
  const deck = createDeck();
  const hands = dealCards(deck, state.players.length);

  const players: Player[] = state.players.map((p, i) => ({
    ...p,
    hand: hands[i],
    isEliminated: false,
  }));

  const starterIndex = findAceOfSpadesHolder(players);
  const starterId = players[starterIndex].id;

  return {
    ...state,
    players,
    currentTrick: [],
    leadSuit: null,
    leadPlayerId: null,
    currentPlayerId: starterId,
    eliminated: [],
    bhabhi: null,
    phase: 'playing',
    trickHistory: [],
  };
}

/**
 * Gets the next non-eliminated player index after the given index,
 * cycling through the players array.
 * @param players - Array of players.
 * @param currentIndex - The index to start searching from (exclusive).
 * @returns The index of the next non-eliminated player.
 */
function getNextActivePlayerIndex(players: Player[], currentIndex: number): number {
  const count = players.length;
  let next = (currentIndex + 1) % count;
  while (next !== currentIndex) {
    if (!players[next].isEliminated) {
      return next;
    }
    next = (next + 1) % count;
  }
  // Only one active player left (shouldn't normally reach here during play)
  return currentIndex;
}

/**
 * Checks whether a card exists in a player's hand.
 * @param hand - The player's hand.
 * @param card - The card to look for.
 * @returns True if the card is in the hand.
 */
function hasCard(hand: Card[], card: Card): boolean {
  return hand.some(
    (c) => c.suit === card.suit && c.value === card.value && c.rank === card.rank
  );
}

/**
 * Removes a specific card from a hand, returning a new array.
 * @param hand - The player's hand.
 * @param card - The card to remove.
 * @returns A new hand without the specified card.
 */
function removeCardFromHand(hand: Card[], card: Card): Card[] {
  const idx = hand.findIndex(
    (c) => c.suit === card.suit && c.value === card.value && c.rank === card.rank
  );
  if (idx === -1) return [...hand];
  return [...hand.slice(0, idx), ...hand.slice(idx + 1)];
}

/**
 * Counts the number of non-eliminated players.
 * @param players - Array of players.
 * @returns The number of active (non-eliminated) players.
 */
function countActivePlayers(players: Player[]): number {
  return players.filter((p) => !p.isEliminated).length;
}

/**
 * Plays a card from a player's hand into the current trick.
 * Validates that it's the player's turn, the card is in their hand,
 * and the card is a legal play (follows suit if possible).
 *
 * If this is the first card of the trick, sets the lead suit and lead player.
 * After playing, advances currentPlayerId to the next non-eliminated player.
 * The trick is complete when all non-eliminated players have played.
 *
 * @param state - The current game state.
 * @param playerId - The ID of the player playing the card.
 * @param card - The card being played.
 * @returns An object with the updated state and whether the trick is complete.
 * @throws Error if the move is invalid.
 */
export function playCard(
  state: GameState,
  playerId: string,
  card: Card
): { state: GameState; trickComplete: boolean } {
  // Validate game is in progress
  if (state.phase !== 'playing') {
    throw new Error('Game is not in progress.');
  }

  // Validate it's this player's turn
  if (state.currentPlayerId !== playerId) {
    throw new Error('It is not your turn.');
  }

  // Find the player
  const playerIndex = state.players.findIndex((p) => p.id === playerId);
  if (playerIndex === -1) {
    throw new Error('Player not found.');
  }
  const player = state.players[playerIndex];

  // Validate the card is in their hand
  if (!hasCard(player.hand, card)) {
    throw new Error('You do not have this card.');
  }

  // Validate the card is a legal play
  const validCards = getValidCards(player.hand, state.leadSuit);
  if (!validCards.some((c) => c.suit === card.suit && c.value === card.value && c.rank === card.rank)) {
    throw new Error('You must follow the lead suit if you can.');
  }

  // Determine lead suit (first card of trick sets it)
  const isFirstCard = state.currentTrick.length === 0;
  const newLeadSuit: Suit = isFirstCard ? card.suit : state.leadSuit!;
  const newLeadPlayerId: string = isFirstCard ? playerId : state.leadPlayerId!;

  // Build new trick play
  const trickPlay: TrickPlay = {
    playerId,
    playerName: player.name,
    card,
  };

  // Remove card from player's hand
  const newHand = removeCardFromHand(player.hand, card);
  const newPlayers = state.players.map((p, i) =>
    i === playerIndex ? { ...p, hand: newHand } : { ...p }
  );

  // Add to current trick
  const newTrick = [...state.currentTrick, trickPlay];

  // Count how many non-eliminated players there are
  const activeCount = countActivePlayers(newPlayers);

  // Check if trick is complete (all active players have played)
  const trickComplete = newTrick.length >= activeCount;

  // Advance to next player (if trick not complete)
  let nextPlayerId: string;
  if (trickComplete) {
    // Will be resolved by resolveTrick; keep current for now
    nextPlayerId = playerId;
  } else {
    const nextIndex = getNextActivePlayerIndex(newPlayers, playerIndex);
    nextPlayerId = newPlayers[nextIndex].id;
  }

  const newState: GameState = {
    ...state,
    players: newPlayers,
    currentTrick: newTrick,
    leadSuit: newLeadSuit,
    leadPlayerId: newLeadPlayerId,
    currentPlayerId: nextPlayerId,
  };

  return { state: newState, trickComplete };
}

/**
 * Resolves the current trick:
 *  - Finds the winner (highest card of lead suit).
 *  - Collects "cut" cards (cards not of the lead suit) and adds them to the winner's hand.
 *  - Checks if any players are now eliminated (empty hand).
 *  - Sets the trick winner as the next lead player.
 *  - If only one player remains, marks them as the bhabhi.
 *
 * Edge case: if ALL players cut (no one followed lead suit except possibly the leader),
 * the leader wins the trick and no cut cards are assigned.
 *
 * @param state - The current game state with a completed trick.
 * @returns An object with the new state, winner ID, cut cards, and eliminated player IDs.
 */
export function resolveTrick(state: GameState): {
  state: GameState;
  winnerId: string;
  cutCards: Card[];
  eliminatedPlayers: string[];
} {
  const trick = state.currentTrick;
  const leadSuit = state.leadSuit!;
  const leadPlayerId = state.leadPlayerId!;

  // Find cards of the lead suit (excluding the leader's own card doesn't matter,
  // since the leader always plays lead suit by definition — they set it)
  const leadSuitPlays = trick.filter((tp) => tp.card.suit === leadSuit);

  // Determine cut cards — cards NOT of the lead suit
  const cutCardsPlayed = trick.filter((tp) => tp.card.suit !== leadSuit);
  const cutCards = cutCardsPlayed.map((tp) => tp.card);

  let winnerId: string;

  // Edge case: if only the leader followed the lead suit (everyone else cut)
  // OR if all players cut (the leader's card is the only lead suit card)
  // Leader wins, and the cut card behavior depends:
  // - If ALL players cut (no one followed), leader wins with no cuts assigned
  // - Otherwise, normal resolution: winner gets cut cards
  const everyoneElseCut = leadSuitPlays.length === 1 && leadSuitPlays[0].playerId === leadPlayerId;
  const allPlayersCut = leadSuitPlays.length === 0;

  if (allPlayersCut) {
    // Nobody followed lead suit at all (theoretically shouldn't happen since leader sets the suit)
    // Leader wins, no cuts
    winnerId = leadPlayerId;
  } else {
    // Normal: find highest card of lead suit
    const winner = getHighestCard(trick, leadSuit);
    winnerId = winner.playerId;
  }

  // Determine if cuts should be assigned
  // If ALL other players cut (only leader played lead suit), no cuts assigned
  const shouldAssignCuts = !allPlayersCut && !everyoneElseCut ? true : 
    // If leader is the only one with lead suit and there are cuts,
    // but leader wins — this is the "everyone else cut" scenario
    // Per rules: "If ALL players cut, lead player wins with no cut cards"
    // This means if everyone EXCEPT leader cut, leader still gets no cut cards
    // Actually re-reading the rules: "If ALL players cut (no one followed lead suit), lead player wins their own trick with no cut cards"
    // The leader by definition played the lead suit. So "all players cut" means all OTHER players cut.
    // In that case, no cuts are assigned.
    everyoneElseCut ? false : cutCards.length > 0;

  const actualCutCards = shouldAssignCuts ? cutCards : [];

  // Update players: add cut cards to winner's hand
  let newPlayers = state.players.map((p) => {
    if (p.id === winnerId && actualCutCards.length > 0) {
      return { ...p, hand: [...p.hand, ...actualCutCards] };
    }
    return { ...p };
  });

  // Check for eliminations — players whose hand is now empty
  const newlyEliminated: string[] = [];
  newPlayers = newPlayers.map((p) => {
    if (!p.isEliminated && p.hand.length === 0) {
      newlyEliminated.push(p.id);
      return { ...p, isEliminated: true };
    }
    return p;
  });

  const allEliminated = [...state.eliminated, ...newlyEliminated];

  // Archive the trick
  const newTrickHistory = [...state.trickHistory, trick];

  // Determine next player (the winner leads next)
  const winnerIndex = newPlayers.findIndex((p) => p.id === winnerId);
  let nextPlayerId: string;

  if (newPlayers[winnerIndex].isEliminated) {
    // Winner got eliminated (played their last card and got no cuts, or had no cuts to receive)
    // Move to next non-eliminated player
    const nextIdx = getNextActivePlayerIndex(newPlayers, winnerIndex);
    nextPlayerId = newPlayers[nextIdx].id;
  } else {
    nextPlayerId = winnerId;
  }

  // Check if game is over
  const activePlayersRemaining = countActivePlayers(newPlayers);
  let newPhase: GamePhase = state.phase;
  let bhabhiId: string | null = state.bhabhi;

  if (activePlayersRemaining <= 1) {
    newPhase = 'finished';
    const lastPlayer = newPlayers.find((p) => !p.isEliminated);
    bhabhiId = lastPlayer ? lastPlayer.id : null;
  }

  const newState: GameState = {
    ...state,
    players: newPlayers,
    currentTrick: [],
    leadSuit: null,
    leadPlayerId: null,
    currentPlayerId: nextPlayerId,
    eliminated: allEliminated,
    bhabhi: bhabhiId,
    phase: newPhase,
    trickHistory: newTrickHistory,
  };

  return {
    state: newState,
    winnerId,
    cutCards: actualCutCards,
    eliminatedPlayers: newlyEliminated,
  };
}

/**
 * Checks if the game is over (only 1 or fewer non-eliminated players remain).
 * @param state - The current game state.
 * @returns True if the game is over.
 */
export function checkGameOver(state: GameState): boolean {
  return countActivePlayers(state.players) <= 1;
}

/**
 * Removes a player from the game (disconnect handling).
 * If the game is in progress and it was the disconnected player's turn,
 * advances to the next player. If a trick was in progress and the removed
 * player hadn't played yet, adjusts accordingly.
 *
 * If removing the player leaves only 1 active player, that player becomes bhabhi.
 *
 * @param state - The current game state.
 * @param playerId - The ID of the player to remove.
 * @returns A new GameState with the player removed.
 */
export function removePlayer(state: GameState, playerId: string): GameState {
  const playerIndex = state.players.findIndex((p) => p.id === playerId);
  if (playerIndex === -1) {
    return state;
  }

  // If game hasn't started, simply remove the player from the array
  if (state.phase === 'waiting') {
    const newPlayers = state.players.filter((p) => p.id !== playerId);
    // If host left and there are remaining players, reassign host
    const newHostId =
      state.hostId === playerId && newPlayers.length > 0
        ? newPlayers[0].id
        : state.hostId;
    return {
      ...state,
      players: newPlayers,
      hostId: newHostId,
    };
  }

  // Game is in progress — mark player as eliminated
  let newPlayers = state.players.map((p) =>
    p.id === playerId ? { ...p, isEliminated: true, hand: [] } : { ...p }
  );

  const newEliminated = [...state.eliminated, playerId];

  // If it was this player's turn, advance to next
  let newCurrentPlayerId = state.currentPlayerId;
  if (state.currentPlayerId === playerId) {
    const nextIdx = getNextActivePlayerIndex(newPlayers, playerIndex);
    newCurrentPlayerId = newPlayers[nextIdx].id;
  }

  // Remove the disconnected player's play from current trick if present
  // Actually, we keep their play if they already played, but if they haven't,
  // we need to check if the trick is now complete
  const hasPlayedInTrick = state.currentTrick.some((tp) => tp.playerId === playerId);
  let newTrick = state.currentTrick;

  // If player was in the middle of a trick and hadn't played, the trick might now be complete
  // The trick is complete when all remaining active players have played
  const activeCount = countActivePlayers(newPlayers);

  // Count plays from still-active players
  const activePlaysInTrick = newTrick.filter(
    (tp) => newPlayers.find((p) => p.id === tp.playerId && !p.isEliminated) || tp.playerId === playerId
  );

  // Check game over
  let newPhase: GamePhase = state.phase;
  let bhabhiId: string | null = state.bhabhi;

  if (activeCount <= 1) {
    newPhase = 'finished';
    const lastPlayer = newPlayers.find((p) => !p.isEliminated);
    bhabhiId = lastPlayer ? lastPlayer.id : null;
    newTrick = [];
  }

  // If the lead player disconnected and trick just started, reset trick
  if (state.leadPlayerId === playerId && newTrick.length <= 1) {
    newTrick = [];
    // Next player leads fresh
  }

  return {
    ...state,
    players: newPlayers,
    currentTrick: newTrick,
    currentPlayerId: newCurrentPlayerId,
    eliminated: newEliminated,
    bhabhi: bhabhiId,
    phase: newPhase,
  };
}

/**
 * Returns a filtered view of the game state for a specific player.
 * The player can see their own hand, but other players' hands are hidden —
 * only a `cardCount` is provided for them.
 *
 * @param state - The full game state.
 * @param playerId - The ID of the player requesting the view.
 * @returns A sanitised state object safe to send to the client.
 */
export function getFilteredStateForPlayer(
  state: GameState,
  playerId: string
): Record<string, unknown> {
  const filteredPlayers = state.players.map((p) => {
    if (p.id === playerId) {
      return {
        id: p.id,
        name: p.name,
        hand: p.hand,
        cardCount: p.hand.length,
        isEliminated: p.isEliminated,
      };
    }
    return {
      id: p.id,
      name: p.name,
      cardCount: p.hand.length,
      isEliminated: p.isEliminated,
    };
  });

  return {
    roomId: state.roomId,
    players: filteredPlayers,
    currentTrick: state.currentTrick,
    leadSuit: state.leadSuit,
    leadPlayerId: state.leadPlayerId,
    currentPlayerId: state.currentPlayerId,
    eliminated: state.eliminated,
    bhabhi: state.bhabhi,
    phase: state.phase,
    trickHistory: state.trickHistory,
    hostId: state.hostId,
  };
}
