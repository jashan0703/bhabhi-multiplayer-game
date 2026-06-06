import { useSocket } from './hooks/useSocket';
import { useGameState } from './hooks/useGameState';
import WaitingRoom from './components/WaitingRoom';
import GameRoom from './components/GameRoom';
import './App.css';

export default function App() {
  const { socket, isConnected } = useSocket();
  const {
    gameState,
    gameLog,
    myPlayerId,
    errorMessage,
    joinRoom,
    startGame,
    playCard,
    resetGame,
  } = useGameState(socket);

  const handleLeaveRoom = () => {
    resetGame();
    // Socket will handle cleanup and notify others automatically
    window.location.reload();
  };

  const handleStartGame = () => {
    if (gameState) {
      startGame(gameState.roomId);
    }
  };

  return (
    <div className="app-container">
      {/* Top Connection Indicator */}
      <div className="connection-status">
        <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`} />
        <span className="status-text">{isConnected ? 'Server Connected' : 'Connecting...'}</span>
      </div>

      {!gameState || gameState.phase === 'waiting' ? (
        <WaitingRoom
          players={gameState?.players || []}
          hostId={gameState?.hostId || null}
          myPlayerId={myPlayerId}
          onJoinRoom={joinRoom}
          onStartGame={handleStartGame}
          isConnected={isConnected}
          roomId={gameState?.roomId || null}
        />
      ) : (
        <GameRoom
          gameState={gameState}
          gameLog={gameLog}
          myPlayerId={myPlayerId}
          errorMessage={errorMessage}
          onPlayCard={playCard}
          onStartGame={startGame}
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </div>
  );
}
