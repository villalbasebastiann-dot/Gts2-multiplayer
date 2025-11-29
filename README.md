GTS2 Companion Server
=====================

This is a starter Node.js WebSocket server for the GTS2 Companion multiplayer system.

Quick start:
  cd server
  npm install
  node server.js

Notes:
- It's a lightweight skeleton. For production use add authentication, persistence, rate-limits, and mapping socket->playerId.
- Consider running behind PM2 or Docker and using HTTPS/WSS in production.
