import { useEffect, useRef } from 'react';
import type { GameLogEntry } from '../types/game';
import './GameLog.css';

interface GameLogProps {
  logs: GameLogEntry[];
}

export default function GameLog({ logs }: GameLogProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when logs change
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const min = date.getMinutes().toString().padStart(2, '0');
    const sec = date.getSeconds().toString().padStart(2, '0');
    return `${min}:${sec}`;
  };

  return (
    <div className="game-log-panel">
      <div className="game-log-header">
        <span className="game-log-icon">📜</span>
        <h2>GAME LOG</h2>
      </div>

      <div className="game-log-entries" ref={containerRef}>
        {logs.length === 0 ? (
          <div className="empty-log-state">
            <p>No actions logged yet.</p>
          </div>
        ) : (
          logs.map((log, index) => (
            <div key={index} className={`log-entry log-${log.type}`}>
              <span className="log-time">[{formatTime(log.timestamp)}]</span>
              <span className="log-message">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
