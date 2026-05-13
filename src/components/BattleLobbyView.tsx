import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Copy, Gamepad2, Link2, Loader2, Swords, Users } from "lucide-react";
import { motion } from "motion/react";
import {
  BattleRoomSnapshot,
  BattleResult,
  multiplayerClient,
} from "../engine/multiplayerClient";

interface BattleStartPayload {
  roomId: string;
  playerId: string;
  seed: string;
  players: BattleRoomSnapshot["players"];
}

interface Props {
  onBack: () => void;
  onBattleStart: (payload: BattleStartPayload) => void;
}

export default function BattleLobbyView({ onBack, onBattleStart }: Props) {
  const [playerName, setPlayerName] = useState(() => localStorage.getItem("battle_player_name") || "云端玩家");
  const [joinCode, setJoinCode] = useState("");
  const [room, setRoom] = useState<BattleRoomSnapshot | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [status, setStatus] = useState("未连接");
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState<number | null>(null);

  const socket = useMemo(() => multiplayerClient.connect(), []);

  useEffect(() => {
    const onConnect = () => setStatus("已连接本地对战服务器");
    const onDisconnect = () => setStatus("已断开连接，请确认后端服务器是否启动");
    const onRoomCreated = (data: BattleRoomSnapshot & { playerId: string }) => {
      setRoom(data);
      setPlayerId(data.playerId);
      setError("");
      setStatus("房间已创建，等待另一名玩家加入");
    };
    const onRoomJoined = (data: BattleRoomSnapshot & { playerId: string }) => {
      setRoom(data);
      setPlayerId(data.playerId);
      setError("");
      setStatus("加入成功，等待对战开始");
    };
    const onRoomUpdate = (data: BattleRoomSnapshot) => setRoom(data);
    const onCountdown = ({ seconds, room }: { seconds: number; room: BattleRoomSnapshot }) => {
      setRoom(room);
      setCountdown(seconds);
      setStatus("两名玩家已就绪，即将开始");
      let current = seconds;
      const timer = window.setInterval(() => {
        current -= 1;
        setCountdown(current > 0 ? current : null);
        if (current <= 0) window.clearInterval(timer);
      }, 1000);
    };
    const onBattleStartSocket = (data: BattleRoomSnapshot) => {
      setCountdown(null);
      onBattleStart({
        roomId: data.roomId,
        playerId,
        seed: data.seed,
        players: data.players,
      });
    };
    const onBattleError = ({ message }: { message: string }) => {
      setError(message || "联机发生错误");
      setStatus("操作失败");
    };
    const ignoreResult = (_data: BattleResult) => {};

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room_created", onRoomCreated);
    socket.on("room_joined", onRoomJoined);
    socket.on("room_update", onRoomUpdate);
    socket.on("battle_countdown", onCountdown);
    socket.on("battle_start", onBattleStartSocket);
    socket.on("battle_error", onBattleError);
    socket.on("battle_result", ignoreResult);

    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room_created", onRoomCreated);
      socket.off("room_joined", onRoomJoined);
      socket.off("room_update", onRoomUpdate);
      socket.off("battle_countdown", onCountdown);
      socket.off("battle_start", onBattleStartSocket);
      socket.off("battle_error", onBattleError);
      socket.off("battle_result", ignoreResult);
    };
  }, [socket, onBattleStart, playerId]);

  const saveName = () => {
    const name = playerName.trim() || "云端玩家";
    localStorage.setItem("battle_player_name", name);
    return name;
  };

  const handleCreate = () => {
    setError("");
    setStatus("正在创建房间...");
    multiplayerClient.createRoom(saveName());
  };

  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      setError("请输入房间号");
      return;
    }
    setError("");
    setStatus("正在加入房间...");
    multiplayerClient.joinRoom(code, saveName());
  };

  const handleCopy = async () => {
    if (!room?.roomId) return;
    try {
      await navigator.clipboard.writeText(room.roomId);
      setStatus("房间号已复制");
    } catch {
      setStatus(`房间号：${room.roomId}`);
    }
  };

  const players = room?.players || [];

  return (
    <div className="w-full h-full bg-gradient-to-br from-sky-50 via-pink-50 to-violet-50 overflow-y-auto">
      <div className="max-w-5xl mx-auto p-4 sm:p-8 pb-24">
        <header className="flex items-center justify-between mb-6">
          <button
            onClick={() => {
              if (room?.roomId) multiplayerClient.leaveRoom(room.roomId);
              onBack();
            }}
            className="flex items-center gap-2 bg-white/80 border border-white rounded-2xl px-4 py-3 shadow-sm text-slate-600 font-bold"
          >
            <ArrowLeft size={20} /> 返回大厅
          </button>
          <div className="hidden sm:flex items-center gap-2 bg-white/70 rounded-2xl px-4 py-2 text-sm font-bold text-emerald-600 border border-white">
            <Link2 size={16} /> {status}
          </div>
        </header>

        <section className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-white shadow-xl border border-white mb-4">
            <Swords className="text-rose-500" size={40} />
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-slate-800 tracking-tight mb-3">云端竞速战</h1>
          <p className="text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
            本地双人原型：一人创建房间，另一人输入房间号加入。两边使用同一个随机种子生成云朵，谁先清理完成谁获胜。
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/85 backdrop-blur-xl rounded-3xl p-5 sm:p-6 shadow-xl border border-white"
          >
            <h2 className="text-2xl font-black text-slate-800 mb-4 flex items-center gap-2"><Gamepad2 className="text-blue-500" /> 对战设置</h2>
            <label className="block text-sm font-black text-slate-500 mb-2">你的昵称</label>
            <input
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={12}
              className="w-full px-4 py-3 rounded-2xl border-2 border-slate-100 bg-slate-50 outline-none focus:border-blue-300 font-bold text-slate-700 mb-5"
              placeholder="云端玩家"
            />

            <button
              onClick={handleCreate}
              className="w-full py-4 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-black shadow-lg active:scale-[0.98] transition-all mb-4 flex items-center justify-center gap-2"
            >
              <Users size={20} /> 创建房间
            </button>

            <div className="relative my-5">
              <div className="h-px bg-slate-200" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-xs font-black text-slate-400">或</span>
            </div>

            <label className="block text-sm font-black text-slate-500 mb-2">加入房间号</label>
            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={4}
                className="flex-1 px-4 py-3 rounded-2xl border-2 border-slate-100 bg-slate-50 outline-none focus:border-rose-300 font-black text-slate-700 text-center tracking-[0.35em] uppercase"
                placeholder="ABCD"
              />
              <button
                onClick={handleJoin}
                className="px-5 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black shadow-lg active:scale-[0.98] transition-all"
              >
                加入
              </button>
            </div>

            {error && <p className="mt-4 bg-rose-50 border border-rose-100 text-rose-600 font-bold rounded-2xl p-3 text-sm">{error}</p>}
            <p className="sm:hidden mt-4 text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-2xl p-3">{status}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="bg-white/85 backdrop-blur-xl rounded-3xl p-5 sm:p-6 shadow-xl border border-white min-h-[360px]"
          >
            <div className="flex items-center justify-between gap-3 mb-5">
              <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2"><Users className="text-violet-500" /> 房间</h2>
              {room?.roomId ? (
                <button onClick={handleCopy} className="flex items-center gap-2 bg-amber-50 text-amber-700 border border-amber-100 px-4 py-2 rounded-2xl font-black">
                  <Copy size={16} /> {room.roomId}
                </button>
              ) : (
                <span className="text-sm font-bold text-slate-400">尚未创建 / 加入</span>
              )}
            </div>

            {countdown !== null && (
              <div className="mb-5 rounded-3xl bg-gradient-to-br from-rose-500 to-amber-400 text-white p-6 text-center shadow-lg">
                <p className="text-sm font-black tracking-widest opacity-90">对战即将开始</p>
                <p className="text-6xl font-black leading-none">{countdown}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {[0, 1].map((index) => {
                const p = players[index];
                const isMe = p?.id === playerId;
                return (
                  <div key={index} className={`rounded-3xl p-5 border-2 ${p ? "bg-slate-50 border-blue-100" : "bg-slate-50/60 border-dashed border-slate-200"}`}>
                    <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-3 text-3xl">
                      {p ? (isMe ? "🧑‍🚀" : "🧑‍🔧") : "☁️"}
                    </div>
                    <p className="text-xs font-black text-slate-400 mb-1">{index === 0 ? "玩家 1" : "玩家 2"}</p>
                    <h3 className="text-xl font-black text-slate-800">{p ? p.name : "等待加入..."}</h3>
                    {isMe && <p className="mt-2 text-xs font-black text-blue-500">你</p>}
                  </div>
                );
              })}
            </div>

            <div className="bg-blue-50/70 border border-blue-100 rounded-3xl p-4 text-sm text-slate-600 leading-relaxed">
              <p className="font-black text-blue-600 mb-2">本地测试方法</p>
              <p>先运行后端，再运行前端。打开两个浏览器窗口：第一个点创建房间，第二个输入房间号加入。两人到齐后自动倒计时开始。</p>
            </div>

            {status.includes("正在") && (
              <div className="mt-4 flex items-center gap-2 text-slate-400 font-bold text-sm">
                <Loader2 className="animate-spin" size={16} /> {status}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
