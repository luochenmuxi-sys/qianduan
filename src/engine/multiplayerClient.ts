import { io, Socket } from "socket.io-client";

export interface BattlePlayer {
  id: string;
  name: string;
  progress: number;
  finished: boolean;
  finishTime?: number;
}

export interface BattleRoomSnapshot {
  roomId: string;
  seed: string;
  started: boolean;
  players: BattlePlayer[];
}

export interface BattleResult {
  roomId: string;
  winnerId: string;
  winnerName: string;
  players: BattlePlayer[];
}

const SERVER_URL = (import.meta as any).env?.VITE_BATTLE_SERVER_URL || "http://localhost:3001";

class MultiplayerClient {
  socket: Socket | null = null;

  connect() {
    if (this.socket?.connected) return this.socket;
    if (!this.socket) {
      this.socket = io(SERVER_URL, {
        autoConnect: false,
        transports: ["websocket", "polling"],
      });
    }
    this.socket.connect();
    return this.socket;
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }

  createRoom(name: string) {
    this.connect().emit("create_room", { name });
  }

  joinRoom(roomId: string, name: string) {
    this.connect().emit("join_room", { roomId, name });
  }

  sendProgress(roomId: string, progress: number) {
    this.socket?.emit("progress", { roomId, progress });
  }

  finish(roomId: string, finishTime: number) {
    this.socket?.emit("finished", { roomId, finishTime });
  }

  leaveRoom(roomId: string) {
    this.socket?.emit("leave_room", { roomId });
  }
}

export const multiplayerClient = new MultiplayerClient();
