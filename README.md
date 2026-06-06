# Bhabhi Card Game — Indian Card Game

A real-time multiplayer implementation of the classic Indian card game **Bhabhi**, built using React + TypeScript for the frontend, and Node.js + Express + Socket.io for the backend.

It features a premium dark-themed dashboard UI, glassmorphic felt card tables, responsive seat arrangements, and a live, scrollable game event log.

---

## 🎴 Game Rules
- **Players**: 3 to 8 players.
- **Deck**: Standard 52-card deck. All cards are dealt equally. Leftover cards go to the first player.
- **Goal**: Empty your hand! The last player remaining with cards in hand is declared the **Bhabhi** (loser).
- **Trick Play**:
  - The player holding the **Ace of Spades** starts the very first trick.
  - Players must follow the lead suit of the trick if they have it.
  - If a player cannot follow suit, they can play any card from another suit (called a **"Cut"**).
  - The player who plays the highest card of the lead suit wins the trick. (Card Rank: Ace is highest, 2 is lowest).
  - If a cut card was played, the winner of the trick collects all cut cards into their hand!
  - If no one cut, the trick cards are simply archived, and the winner starts the next trick.
  - **Edge Case**: If everyone else cuts (no one followed lead suit except the leader), the leader wins their own trick back with no cut cards assigned.

---

## 🛠️ Technology Stack
- **Frontend**: React, TypeScript, Vite
- **Backend**: Node.js, Express, Socket.io
- **Styling**: Vanilla CSS with custom properties & design tokens
- **In-Memory**: All game rooms and state are stored in-memory on the server map

---

## 🚀 How to Run Locally

### 1. Start the Server
Navigate to the `server` directory, install dependencies, and start the development server:
```bash
cd server
npm install
npm run dev
```
The server will start on [http://localhost:3001](http://localhost:3001).

### 2. Start the Client
Navigate to the `client` directory, install dependencies, and start the Vite dev server:
```bash
cd client
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your web browser. Open multiple tabs to test multiplayer!
