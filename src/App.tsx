import { useState, useEffect, useRef } from "react";
import { Cloud, Pickaxe, Store, Shield, BookImage, Swords } from "lucide-react";
import { audioEngine } from "./engine/audio";
import DiggingGame3D from "./components/DiggingGame3D";
import MarketView from "./components/MarketView";
import WorkshopView from "./components/WorkshopView";
import CloudShopView from "./components/CloudShopView";
import GalleryView from "./components/GalleryView";
import BattleLobbyView from "./components/BattleLobbyView";
import { BattlePlayer, BattleResult, multiplayerClient } from "./engine/multiplayerClient";
import { PlayerStats } from "./types";
import { checkAchievements, ACHIEVEMENTS } from "./engine/achievements";
import { AchievementPopup } from "./components/AchievementPopup";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles } from "lucide-react";

function GuideDialog({ onComplete, step }: { onComplete: () => void, step: number }) {
  if (step > 2) return null;
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      className="fixed bottom-8 right-8 z-50 flex items-end gap-4 pointer-events-none"
    >
      <div className="bg-white p-6 rounded-3xl shadow-xl border-2 border-blue-100 max-w-sm pointer-events-auto relative">
         <div className="absolute -right-4 top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-r-2 border-b-2 border-blue-100 transform -rotate-45 hidden md:block"></div>
         <h3 className="font-black text-blue-500 mb-2 flex items-center gap-2">
            <Sparkles size={18} />
            {step === 0 ? "你好呀！新员工！" : step === 1 ? "第一步：挑选云朵！" : "第二步：努力挖掘！"}
         </h3>
         <p className="text-slate-600 font-medium mb-4 leading-relaxed">
            {step === 0 && "欢迎来到云端挖掘公司。我是工作向导“鱼缸头”！准备好开始你的挖掘之旅了吗？"}
            {step === 1 && "点击上方的【开始挖掘】按钮，进入云朵包商店，那里有 6 个为你准备的新手训练关卡！"}
            {step === 2 && "通关新手训练后，带上你的战利品去【集市】换点小钱，或者去【工坊】升级新工具吧！"}
         </p>
         <button 
           onClick={onComplete}
           className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-bold shadow-md transition-all active:scale-95"
         >
           {step === 2 ? "明白啦！" : "好的，下一步！"}
         </button>
      </div>
      <div className="w-24 h-24 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center shadow-lg border-4 border-white relative pointer-events-auto">
         <div className="absolute inset-2 bg-gradient-to-br from-cyan-300 to-blue-400 rounded-full flex items-center justify-center overflow-hidden">
             <div className="text-4xl">🐡</div>
         </div>
      </div>
    </motion.div>
  );
}

export type GameState = "menu" | "shop" | "digging" | "market" | "workshop" | "gallery" | "battleLobby" | "battleDigging";

export interface TargetCloudConfig {
  name: string;
  difficulty: number;
  rarity: "common" | "rare" | "legendary";
  /** Main cloud material used by tutorial levels. */
  tutorialType?: string;
  /** Legacy single-tool field kept for compatibility. */
  tutorialTool?: string;
  /** Tools allowed in a designed lesson. Fixes chain levels where one tool creates a new material for another tool. */
  tutorialTools?: string[];
  /** Short text shown in the digging HUD. */
  lessonGoal?: string;
  battleSeed?: string;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>("menu");
  const [targetCloud, setTargetCloud] = useState<TargetCloudConfig | null>(null);
  const [achievementsQueue, setAchievementsQueue] = useState<string[]>([]);
  const [battleRoomId, setBattleRoomId] = useState("");
  const [battlePlayerId, setBattlePlayerId] = useState("");
  const [battlePlayers, setBattlePlayers] = useState<BattlePlayer[]>([]);
  const [opponentProgress, setOpponentProgress] = useState(0);
  const [battleResult, setBattleResult] = useState<BattleResult | null>(null);
  const battleStartTimeRef = useRef<number>(0);
  const [guideStep, setGuideStep] = useState(() => {
    return localStorage.getItem("has_seen_menu_guide") === "true" ? 3 : 0;
  });
  
  const [stats, setStats] = useState<PlayerStats>({
    coins: 500,
    inventory: [],
    toolUpgrades: {
      duster: 1,
      brush: 1,
      blower: 1,
      vacuum: 1,
      cutter: 1,
      hammer: 1,
    },
    mapLevel: 1,
    totalCleared: 0,
    collection: [],
    exhibitedItems: [],
    achievements: [],
    totalCoinsEarned: 500,
  });

  useEffect(() => {
    const newUnlocks = checkAchievements(stats, stats.totalCoinsEarned);
    if (newUnlocks.length > 0) {
      setAchievementsQueue(prev => [...prev, ...newUnlocks]);
      setStats(prev => {
        let extraCoins = 0;
        newUnlocks.forEach(id => {
          const a = ACHIEVEMENTS.find(x => x.id === id);
          if (a) extraCoins += a.rewardCoins;
        });
        return {
          ...prev,
          achievements: [...(prev.achievements || []), ...newUnlocks],
          coins: prev.coins + extraCoins,
          totalCoinsEarned: (prev.totalCoinsEarned || 0) + extraCoins,
        };
      });
    }
  }, [stats]);

  const handleStartGame = () => {
    audioEngine.init();
    setGameState("shop");
  };

  const handleGoToMarket = () => {
    audioEngine.init();
    setGameState("market");
  };

  const handleGoToWorkshop = () => {
    audioEngine.init();
    setGameState("workshop");
  };

  const handleGoToGallery = () => {
    audioEngine.init();
    setGameState("gallery");
  };

  const handleGoToBattle = () => {
    audioEngine.init();
    setBattleResult(null);
    setOpponentProgress(0);
    setGameState("battleLobby");
  };

  const resetBattle = () => {
    if (battleRoomId) multiplayerClient.leaveRoom(battleRoomId);
    setBattleRoomId("");
    setBattlePlayerId("");
    setBattlePlayers([]);
    setOpponentProgress(0);
    setBattleResult(null);
    setGameState("menu");
  };

  return (
    <div
      className="w-full h-full bg-[#f4f2ef] overflow-hidden flex flex-col font-sans"
      style={{ fontFamily: "Inter, sans-serif" }}
    >
      <AchievementPopup 
        achievementsQueue={achievementsQueue} 
        onPopupDone={(id) => setAchievementsQueue(prev => prev.filter(x => x !== id))} 
      />
      {gameState === "menu" && (
        <>
          <GuideDialog 
            step={guideStep} 
            onComplete={() => {
              const next = guideStep + 1;
              setGuideStep(next);
              if (next > 2) {
                localStorage.setItem("has_seen_menu_guide", "true");
              }
            }} 
          />
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-700 relative overflow-hidden">
          {/* Background particles/decorations */}
          <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
            <div className="absolute top-10 left-10 w-32 h-32 bg-white rounded-full blur-3xl"></div>
            <div className="absolute bottom-20 right-20 w-48 h-48 bg-blue-100 rounded-full blur-3xl"></div>
          </div>

          <div className="mb-8 relative flex items-center justify-center h-48 w-48 z-10">
            <div className="absolute inset-0 bg-blue-100 rounded-full blur-3xl opacity-50 mix-blend-multiply"></div>
            <div className="absolute inset-4 bg-amber-50 rounded-full blur-2xl opacity-60 mix-blend-multiply flex items-center justify-center"></div>
            <Cloud size={80} className="text-slate-600 relative z-10" />
            <Pickaxe
              size={40}
              className="text-amber-500 absolute bottom-6 right-6 z-20"
            />
          </div>
          <h1 className="text-6xl font-medium tracking-tight mb-4 text-slate-800 z-10 drop-shadow-sm">
            云朵挖掘所
          </h1>
          <p className="text-2xl text-slate-500 mb-12 max-w-xl text-center font-light leading-relaxed z-10">
            在漂浮的云海遗迹中清理云层，挖掘随机惊喜，建设你的专属云端摊位。
          </p>

          <div className="flex flex-col sm:flex-row gap-6 z-10">
            <button
              onClick={handleStartGame}
              className="group relative px-8 py-4 bg-white/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all text-slate-700 flex items-center gap-3 overflow-hidden text-lg"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-50 to-amber-50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <Pickaxe
                size={24}
                className="relative z-10 text-amber-500 group-hover:rotate-12 transition-transform"
              />
              <span className="relative z-10 font-medium tracking-wide">
                深入云海 (Dig)
              </span>
            </button>

            <button
              onClick={handleGoToMarket}
              className="group relative px-8 py-4 bg-white/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all text-slate-700 flex items-center gap-3 overflow-hidden text-lg"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-green-50 to-emerald-50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <Store
                size={24}
                className="relative z-10 text-emerald-400 group-hover:scale-110 transition-transform"
              />
              <span className="relative z-10 font-medium tracking-wide">
                云端摊位 (Market)
              </span>
            </button>

            <button
              onClick={handleGoToWorkshop}
              className="group relative px-8 py-4 bg-white/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all text-slate-700 flex items-center gap-3 overflow-hidden text-lg"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-purple-50 to-pink-50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <Shield
                size={24}
                className="relative z-10 text-purple-400 group-hover:scale-110 transition-transform"
              />
              <span className="relative z-10 font-medium tracking-wide">
                工坊 (Workshop)
              </span>
            </button>

            <button
              onClick={handleGoToGallery}
              className="group relative px-8 py-4 bg-white/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all text-slate-700 flex items-center gap-3 overflow-hidden text-lg"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-50 to-blue-50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <BookImage
                size={24}
                className="relative z-10 text-indigo-400 group-hover:scale-110 transition-transform"
              />
              <span className="relative z-10 font-medium tracking-wide">
                大厅 (Gallery)
              </span>
            </button>

            <button
              onClick={handleGoToBattle}
              className="group relative px-8 py-4 bg-white/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all text-slate-700 flex items-center gap-3 overflow-hidden text-lg"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-rose-50 to-amber-50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <Swords
                size={24}
                className="relative z-10 text-rose-400 group-hover:scale-110 transition-transform"
              />
              <span className="relative z-10 font-medium tracking-wide">
                联机对战 (Battle)
              </span>
            </button>
          </div>

          {/* Test Loan Button */}
          <div className="mt-12 flex justify-center">
            <button
              onClick={() => setStats(prev => ({ ...prev, coins: prev.coins + 10000 }))}
              className="px-6 py-2 bg-rose-100 text-rose-600 rounded-xl font-bold border border-rose-200 hover:bg-rose-200 transition-colors shadow-sm text-sm"
            >
              测试：贷款 +10000 金币
            </button>
          </div>
        </div>
      </>
      )}

      {gameState === "shop" && (
        <CloudShopView
          onBack={() => setGameState("menu")}
          onPurchase={(target) => {
            setTargetCloud(target);
            setGameState("digging");
          }}
          stats={stats}
          setStats={setStats}
        />
      )}

      {gameState === "digging" && targetCloud && (
        <DiggingGame3D
          targetCloud={targetCloud}
          onEndGame={(action) => {
             if (action === "market") {
                 setGameState("market");
             } else if (action === "next") {
                 setGameState("shop");
             } else {
                 setGameState("menu");
             }
          }}
          stats={stats}
          setStats={setStats}
        />
      )}


      {gameState === "battleLobby" && (
        <BattleLobbyView
          onBack={resetBattle}
          onBattleStart={({ roomId, playerId, seed, players }) => {
            setBattleRoomId(roomId);
            setBattlePlayerId(playerId);
            setBattlePlayers(players);
            setOpponentProgress(0);
            setBattleResult(null);
            battleStartTimeRef.current = Date.now();
            setTargetCloud({
              name: `云端竞速战 · 房间 ${roomId}`,
              difficulty: 1,
              rarity: "rare",
              tutorialType: "full_chain",
              tutorialTools: ["blower", "duster", "hammer", "vacuum", "cutter", "brush"],
              lessonGoal: "双人竞速：正确切换工具，率先清空云朵获胜。",
              battleSeed: seed,
            });
            setGameState("battleDigging");
          }}
        />
      )}

      {gameState === "battleDigging" && targetCloud && (
        <DiggingGame3D
          targetCloud={targetCloud}
          mode="battle"
          battleRoomId={battleRoomId}
          battlePlayerId={battlePlayerId}
          battlePlayers={battlePlayers}
          opponentProgress={opponentProgress}
          battleResult={battleResult}
          onProgressChange={(progress) => {
            multiplayerClient.sendProgress(battleRoomId, progress);
          }}
          onBattleFinish={() => {
            multiplayerClient.finish(battleRoomId, Date.now() - battleStartTimeRef.current);
          }}
          onOpponentProgress={(progress) => setOpponentProgress(progress)}
          onBattleResult={(result) => setBattleResult(result)}
          onEndGame={() => resetBattle()}
          stats={stats}
          setStats={setStats}
        />
      )}

      {gameState === "market" && (
        <MarketView
          onBack={() => setGameState("menu")}
          stats={stats}
          setStats={setStats}
        />
      )}

      {gameState === "workshop" && (
        <WorkshopView
          onBack={() => setGameState("menu")}
          stats={stats}
          setStats={setStats}
        />
      )}

      {gameState === "gallery" && (
        <GalleryView
          onBack={() => setGameState("menu")}
          stats={stats}
          setStats={setStats}
        />
      )}
    </div>
  );
}
