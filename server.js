// server.js - GTS2 Multiplayer Companion Server (WebSocket)
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
let rooms = {}; // { roomId: { players: {}, banned: [] } }

io.on("connection", (socket) => {
  console.log("conn:", socket.id);
  socket.on("joinRoom", ({ roomId, playerId }) => {
    if (!rooms[roomId]) rooms[roomId] = { players: {}, banned: [] };
    if (rooms[roomId].banned && rooms[roomId].banned.includes(playerId)) {
      socket.emit("banned");
      return;
    }
    rooms[roomId].players[playerId] = { x:0, y:0, z:0, r:0, lastSeen:Date.now() };
    socket.join(roomId);
    io.to(roomId).emit("playerList", Object.keys(rooms[roomId].players));
    console.log(playerId, "joined", roomId);
  });

  socket.on("updatePosition", ({ roomId, playerId, pos }) => {
    if (rooms[roomId] && rooms[roomId].players[playerId]) {
      rooms[roomId].players[playerId] = { ...pos, lastSeen: Date.now() };
      io.to(roomId).emit("sync", rooms[roomId].players);
    }
  });

  socket.on("chatMessage", ({ roomId, playerId, message }) => {
    io.to(roomId).emit("chatMessage", { playerId, message, time: Date.now() });
  });

  socket.on("privateMessage", ({ to, from, message }) => {
    io.to(to).emit("privateMessage", { from, message });
  });

  socket.on("lights", ({ roomId, playerId, left, right, brake }) => {
    io.to(roomId).emit("lights", { playerId, left, right, brake });
  });

  socket.on("waypoint", ({ roomId, x, y }) => {
    io.to(roomId).emit("waypoint", { x, y });
  });

  socket.on("kick", ({ roomId, target }) => {
    io.to(target).emit("kicked");
    if (rooms[roomId]) delete rooms[roomId].players[target];
    io.to(roomId).emit("playerList", Object.keys(rooms[roomId]?.players||{}));
  });

  socket.on("ban", ({ roomId, target }) => {
    if (!rooms[roomId]) return;
    rooms[roomId].banned.push(target);
    io.to(target).emit("banned");
    if (rooms[roomId].players[target]) delete rooms[roomId].players[target];
    io.to(roomId).emit("playerList", Object.keys(rooms[roomId].players));
  });

  socket.on("disconnecting", () => {
    // remove player from all rooms
    for (const roomId of socket.rooms) {
      if (rooms[roomId]) {
        for (const pid of Object.keys(rooms[roomId].players)) {
          // can't reliably map socket->playerId here without tracking, this is a simple skeleton
        }
      }
    }
  });

  socket.on("trafficLightRequest", () => {
    // simple single-source traffic light broadcast
    const state = Date.now() % 9000 < 3000 ? "green" : (Date.now() % 9000 < 6000 ? "yellow" : "red");
    io.emit("trafficLight", state);
  });

  socket.on("voiceStart", ({ roomId, playerId }) => {
    io.to(roomId).emit("voiceStart", playerId);
  });
  socket.on("voiceStop", ({ roomId, playerId }) => {
    io.to(roomId).emit("voiceStop", playerId);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("GTS2 Companion Server listening on", PORT));
