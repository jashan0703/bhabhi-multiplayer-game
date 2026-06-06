// ============================================================================
// Bhabhi Card Game — Server Entry Point
// Express + Socket.io on port 3001
// ============================================================================

import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { registerHandlers } from './socketHandlers';

const PORT = 3001;

// Express setup
const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Health-check endpoint
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    game: 'Bhabhi Card Game Server',
    uptime: process.uptime(),
  });
});

// HTTP server
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

// Register socket handlers on each new connection
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);
  registerHandlers(io, socket);
});

// Start listening
server.listen(PORT, () => {
  console.log(`🃏 Bhabhi server running on http://localhost:${PORT}`);
});
