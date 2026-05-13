import express from "express";
import http from "http";
import { Server } from "socket.io";

const PORT = Number(process.env.BATTLE_PORT || 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [CLIENT_ORIGIN, "http://127.0.0.1:3000", "http://localhost:5173"],
    methods: ["GET", "POST"],
  },
});

/** @type {Map<string, {roomId: string, seed: string, started: boolean, createdAt: number, winnerId?: string, players: Map<string, {id: string, name: string, progress: number, finished: boolean, finishTime?: number}>}>} */
const rooms = new Map();

function makeRoomId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "";
  do {
    id = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  } while (rooms.has(id));
  return id;
}

function roomSnapshot(room) {
  return {
    roomId: room.roomId,
    seed: room.seed,
    started: room.started,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      progress: p.progress,
      finished: p.finished,
      finishTime: p.finishTime,
    })),
  };
}

function addPlayerToRoom(socket, room, name) {
  room.players.set(socket.id, {
    id: socket.id,
    name: (name || "云端玩家").slice(0, 12),
    progress: 0,
    finished: false,
  });
  socket.join(room.roomId);
}

function startBattleIfReady(room) {
  if (room.started || room.players.size < 2) return;
  room.started = true;
  io.to(room.roomId).emit("battle_countdown", { seconds: 3, room: roomSnapshot(room) });
  setTimeout(() => {
    io.to(room.roomId).emit("battle_start", roomSnapshot(room));
  }, 3000);
}

io.on("connection", (socket) => {
  socket.on("create_room", ({ name } = {}) => {
    const roomId = makeRoomId();
    const room = {
      roomId,
      seed: `battle_${roomId}_${Date.now()}`,
      started: false,
      createdAt: Date.now(),
      players: new Map(),
    };
    rooms.set(roomId, room);
    addPlayerToRoom(socket, room, name);
    socket.emit("room_created", { ...roomSnapshot(room), playerId: socket.id });
    io.to(roomId).emit("room_update", roomSnapshot(room));
  });

  socket.on("join_room", ({ roomId, name } = {}) => {
    const normalizedRoomId = String(roomId || "").trim().toUpperCase();
    const room = rooms.get(normalizedRoomId);
    if (!room) {
      socket.emit("battle_error", { message: "房间不存在，请检查房间号。" });
      return;
    }
    if (room.players.has(socket.id)) {
      socket.emit("room_joined", { ...roomSnapshot(room), playerId: socket.id });
      return;
    }
    if (room.players.size >= 2) {
      socket.emit("battle_error", { message: "这个房间已经满员。" });
      return;
    }
    if (room.started) {
      socket.emit("battle_error", { message: "这个房间已经开始对战。" });
      return;
    }
    addPlayerToRoom(socket, room, name);
    socket.emit("room_joined", { ...roomSnapshot(room), playerId: socket.id });
    io.to(normalizedRoomId).emit("room_update", roomSnapshot(room));
    startBattleIfReady(room);
  });

  socket.on("progress", ({ roomId, progress } = {}) => {
    const room = rooms.get(String(roomId || "").toUpperCase());
    if (!room || !room.players.has(socket.id)) return;
    const player = room.players.get(socket.id);
    player.progress = Math.max(0, Math.min(100, Number(progress) || 0));
    socket.to(room.roomId).emit("opponent_progress", {
      playerId: socket.id,
      progress: player.progress,
    });
  });

  socket.on("finished", ({ roomId, finishTime } = {}) => {
    const room = rooms.get(String(roomId || "").toUpperCase());
    if (!room || !room.players.has(socket.id)) return;
    const player = room.players.get(socket.id);
    player.progress = 100;
    player.finished = true;
    player.finishTime = Number(finishTime) || Date.now();

    if (!room.winnerId) {
      room.winnerId = socket.id;
      const winner = room.players.get(socket.id);
      io.to(room.roomId).emit("battle_result", {
        roomId: room.roomId,
        winnerId: socket.id,
        winnerName: winner?.name || "云端玩家",
        players: roomSnapshot(room).players,
      });
    } else {
      io.to(room.roomId).emit("room_update", roomSnapshot(room));
    }
  });

  socket.on("leave_room", ({ roomId } = {}) => {
    const room = rooms.get(String(roomId || "").toUpperCase());
    if (!room) return;
    room.players.delete(socket.id);
    socket.leave(room.roomId);
    if (room.players.size === 0) rooms.delete(room.roomId);
    else io.to(room.roomId).emit("room_update", roomSnapshot(room));
  });

  socket.on("disconnect", () => {
    for (const [roomId, room] of rooms.entries()) {
      if (!room.players.has(socket.id)) continue;
      room.players.delete(socket.id);
      if (room.players.size === 0) rooms.delete(roomId);
      else io.to(roomId).emit("room_update", roomSnapshot(room));
    }
  });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Local battle server running on http://localhost:${PORT}`);
});
