import type { GameState, GameLogEntry, Card } from '../types/game';
import PlayerHand from './PlayerHand';
import TrickArea from './TrickArea';
import PlayerSeats from './PlayerSeats';
import GameLog from './GameLog';
import GameOverScreen from './GameOverScreen';
import { getValidCards, isMyTurn } from '../utils/gameUtils';
import './GameRoom.css';

interface GameRoomProps {
  gameState: GameState;
  gameLog: GameLogEntry[];
  myPlayerId: string | null;
  errorMessage: string | null;
  onPlayCard: (roomId: string, card: Card) => void;
  onStartGame: (roomId: string) => void;
  onLeaveRoom: () => void;
}

export default function GameRoom({
  gameState,
  gameLog,
  myPlayerId,
  errorMessage,
  onPlayCard,
  onStartGame,
  onLeaveRoom,
}: GameRoomProps) {
  const isHost = gameState.hostId === myPlayerId;
  const isPlaying = gameState.phase === 'playing';
  const isFinished = gameState.phase === 'finished';

  // Find current player object
  const me = gameState.players.find((p) => p.id === myPlayerId);
  const myHand = me?.hand || [];
  const validCards = getValidCards(myHand, gameState.leadSuit);
  const myTurn = isMyTurn(gameState, myPlayerId || '');

  // Find name of player whose turn it is
  const currentPlayer = gameState.players.find((p) => p.id === gameState.currentPlayerId);
  const turnName = currentPlayer ? (currentPlayer.id === myPlayerId ? 'You' : currentPlayer.name) : '';

  const handlePlayCard = (card: Card) => {
    if (myTurn) {
      onPlayCard(gameState.roomId, card);
    }
  };

  const handleStartGameClick = () => {
    onStartGame(gameState.roomId);
  };

  return (
    <div className="game-room-container">
      {/* Top Header Bar */}
      <div className="game-room-header">
        <div className="header-left">
          <button className="btn-leave" onClick={onLeaveRoom}>
            🚪 Leave Room
          </button>
          <div className="room-id-display">
            Room ID: <span className="room-code">{gameState.roomId}</span>
          </div>
        </div>

        {/* Turn / Phase Indicator Banner */}
        <div className="game-status-banner">
          {isPlaying ? (
            myTurn ? (
              <div className="turn-indicator my-turn-glow">YOUR TURN! Play a card</div>
            ) : (
              <div className="turn-indicator">
                Waiting for <span className="highlight-turn">{turnName}</span>...
              </div>
            )
          ) : isFinished ? (
            <div className="turn-banner-finished">Game Finished!</div>
          ) : (
            <div className="turn-banner-waiting">Waiting to Start</div>
          )}
        </div>

        <div className="header-right">
          {isHost && gameState.phase === 'waiting' && (
            <button
              className="btn-start"
              onClick={handleStartGameClick}
              disabled={gameState.players.length < 3}
            >
              🚀 Start Game
            </button>
          )}
        </div>
      </div>

      {/* Main Table + Layout Area */}
      <div className="game-room-main">
        <div className="table-area-container">
          {/* Oval Poker/Card Table */}
          <div className="poker-table">
            <div className="table-inner-felt">
              {/* Center Trick Area */}
              <TrickArea
                currentTrick={gameState.currentTrick}
                leadSuit={gameState.leadSuit}
                roundNumber={gameState.trickHistory.length + 1}
              />
            </div>

            {/* Players seated around the table */}
            <PlayerSeats
              players={gameState.players}
              currentPlayerId={gameState.currentPlayerId}
              myPlayerId={myPlayerId}
              currentTrick={gameState.currentTrick}
            />
          </div>

          {/* Error Message Toast Overlay */}
          {errorMessage && <div className="error-toast">{errorMessage}</div>}

          {/* Bottom Player Area (Only shown when playing) */}
          {isPlaying && (
            <div className="bottom-player-panel">
              <div className="bottom-player-status">
                {myTurn ? (
                  <span className="status-label label-active">YOUR TURN</span>
                ) : me?.isEliminated ? (
                  <span className="status-label label-safe">SAFE! You finished your cards</span>
                ) : (
                  <span className="status-label">WAITING</span>
                )}
              </div>
              
              {!me?.isEliminated && (
                <PlayerHand
                  cards={myHand}
                  validCards={validCards}
                  isMyTurn={myTurn}
                  onPlayCard={handlePlayCard}
                />
              )}
            </div>
          )}
        </div>

        {/* Right side Game Log */}
        <GameLog logs={gameLog} />
      </div>

      {/* Game Over Screen Overlay */}
      {isFinished && (
        <GameOverScreen
          bhabhiId={gameState.bhabhi}
          players={gameState.players}
          eliminatedIds={gameState.eliminated}
          onPlayAgain={onLeaveRoom} // Redirect back to lobby to restart or play again
          onBackToLobby={onLeaveRoom}
        />
      )}
    </div>
  );
}
