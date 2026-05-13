import { useState, useRef } from "react";
import { ArrowLeft, Coins, ArrowUpCircle } from "lucide-react";
import { PlayerStats, DiggingTool } from "../types";
import { audioEngine } from "../engine/audio";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "motion/react";

interface Props {
  onBack: () => void;
  stats: PlayerStats;
  setStats: React.Dispatch<React.SetStateAction<PlayerStats>>;
}

interface ToolDef {
  id: DiggingTool;
  name: string;
  desc: string;
  baseCost: number;
  unlockedAt: number; // what map level you need to be to buy it
}

const TOOLS: ToolDef[] = [
  {
    id: "duster",
    name: "大扫除掸子",
    desc: "大范围扫除贴身保护宝物的细小绒毛(绒毛)。吹风机吹散大块蓬云后常用此工具清理。",
    baseCost: 100,
    unlockedAt: 1,
  },
  {
    id: "brush",
    name: "云丝梳理刷",
    desc: "专治缠绕在宝物周围的丝线云，能够有效清理水晶碎裂后残留的尖锐碎片(丝线)。",
    baseCost: 150,
    unlockedAt: 1,
  },
  {
    id: "blower",
    name: "强力鼓风机",
    desc: "吹飞大块的蓬松浮云(蓬云)。风力会将蓬云吹散成较弱的细碎绒毛。",
    baseCost: 200,
    unlockedAt: 1,
  },
  {
    id: "vacuum",
    name: "星尘吸尘器",
    desc: "用来吸除大片零星残余的灰尘(灰尘)，特别适合清理岩石被击碎后留下的满地碎石块。",
    baseCost: 500,
    unlockedAt: 1,
  },
  {
    id: "cutter",
    name: "虹光切割刀",
    desc: "极致锋利，唯一能精准斩断高密度紫水晶(水晶)的工具，将其切碎成纤细的丝线碎片。",
    baseCost: 800,
    unlockedAt: 1,
  },
  {
    id: "hammer",
    name: "终极结壳巨锤",
    desc: "不要怂，就是砸！专门敲碎最前方极其坚硬的岩石外壳(岩石)，击碎后岩石会变成灰尘。",
    baseCost: 1500,
    unlockedAt: 1,
  },
];

export default function WorkshopView({ onBack, stats, setStats }: Props) {
  const [upgradingTool, setUpgradingTool] = useState<DiggingTool | null>(null);

  const handleUpgrade = (tool: ToolDef, e: React.MouseEvent) => {
    const currentLevel = stats.toolUpgrades[tool.id];
    const cost =
      tool.baseCost * (currentLevel === 0 ? 1 : Math.pow(1.5, currentLevel));
    const finalCost = Math.floor(cost);

    if (stats.coins >= finalCost) {
      setStats((prev) => ({
        ...prev,
        coins: prev.coins - finalCost,
        toolUpgrades: {
          ...prev.toolUpgrades,
          [tool.id]: prev.toolUpgrades[tool.id] + 1,
        },
      }));
      audioEngine.playBuild(); // Play a ka-ching!
      setUpgradingTool(tool.id);
      setTimeout(() => setUpgradingTool(null), 500);

      // Trigger confetti from button position
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { x, y },
        colors: ['#f59e0b', '#fbbf24', '#fcd34d', '#ffffff'] // amber/gold
      });
    } else {
      audioEngine.playPop(3); // error sound
    }
  };

  const handleLevelUpMap = (e: React.MouseEvent) => {
    const cost = stats.mapLevel * 1000;
    if (stats.coins >= cost && stats.mapLevel < 5) {
      setStats((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        mapLevel: prev.mapLevel + 1,
      }));
      audioEngine.playBuild();

      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      confetti({
        particleCount: 80,
        spread: 90,
        origin: { x, y },
        colors: ['#3b82f6', '#60a5fa', '#93c5fd', '#ffffff'] // blue
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between bg-white/60 backdrop-blur-md px-6 py-4 rounded-2xl shadow-sm border border-white/80 mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-3 bg-white text-slate-500 rounded-xl hover:bg-slate-50 transition-all shadow-sm border border-slate-200"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="flex flex-col">
            <h1 className="text-2xl font-black text-slate-700">
              云海工坊 (Workshop)
            </h1>
            <span className="text-sm font-bold text-slate-400">
              升级你的工具和地图
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 px-6 py-3 bg-amber-50 rounded-xl border border-amber-100">
          <Coins size={24} className="text-amber-500" />
          <span className="text-2xl font-black text-amber-600">
            {stats.coins}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto pb-10">
        {/* Map Upgrade Card */}
        <div className="col-span-full md:col-span-2 lg:col-span-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 shadow-sm border border-blue-100/50 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-800 mb-2">
              探索更深区域 (Map Level {stats.mapLevel})
            </h2>
            <p className="text-slate-500 text-sm max-w-md">
              前往更浓密的云层！虽然更难清理，但会隐藏高价值的传说物品，还会解锁高级工具。
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-amber-600 font-bold bg-white/60 px-4 py-2 rounded-xl">
              <Coins size={18} />
              {stats.mapLevel < 5 ? stats.mapLevel * 1000 : "MAX"}
            </div>
            <button
              onClick={handleLevelUpMap}
              disabled={
                stats.mapLevel >= 5 || stats.coins < stats.mapLevel * 1000
              }
              className={`px-8 py-4 rounded-xl font-bold transition-all shadow-sm ${stats.mapLevel >= 5 || stats.coins < stats.mapLevel * 1000 ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600 text-white hover:scale-105"}`}
            >
              升级地图
            </button>
          </div>
        </div>

        {TOOLS.map((tool) => {
          const currentLevel = stats.toolUpgrades[tool.id];
          const isUnlocked = stats.mapLevel >= tool.unlockedAt;
          const cost = Math.floor(
            tool.baseCost *
              (currentLevel === 0 ? 1 : Math.pow(1.5, currentLevel)),
          );
          const canAfford = stats.coins >= cost;

          return (
            <motion.div
              key={tool.id}
              animate={
                upgradingTool === tool.id
                  ? {
                      scale: [1, 1.05, 1],
                      boxShadow: [
                        "0px 0px 0px rgba(251,191,36,0)",
                        "0px 0px 20px rgba(251,191,36,0.6)",
                        "0px 0px 0px rgba(251,191,36,0)",
                      ],
                      borderColor: ["#f1f5f9", "#fcd34d", "#f1f5f9"],
                    }
                  : {}
              }
              transition={{ duration: 0.5 }}
              className="group bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col relative"
            >
              {/* Tooltip */}
              <div className="absolute z-50 left-1/2 -translate-x-1/2 bottom-full mb-4 w-64 bg-slate-800 text-white text-sm rounded-xl p-4 opacity-0 group-hover:opacity-100 pointer-events-none transition-all translate-y-2 group-hover:translate-y-0 shadow-xl invisible group-hover:visible">
                <p className="font-bold text-base mb-1">{tool.name}</p>
                <p className="text-slate-300 text-xs mb-3 leading-relaxed">
                  {tool.desc}
                </p>
                <div className="flex items-center gap-1 text-amber-300 font-bold text-sm bg-slate-900/50 py-1.5 px-3 rounded-lg border border-slate-700 w-fit">
                  升级花费: <Coins size={14} className="ml-1" /> {cost}
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-3 h-3 bg-slate-800 rotate-45 border-r border-b border-slate-700"></div>
              </div>

              {/* Lock overlay */}
              {!isUnlocked && (
                <div className="absolute inset-0 bg-slate-100/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-2xl">
                  <span className="font-bold text-slate-500 bg-white px-4 py-2 rounded-xl shadow-sm">
                    需要地图等级 {tool.unlockedAt}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-slate-800">
                  {tool.name}
                </h3>
                <span className="bg-slate-100 text-slate-500 font-black px-3 py-1 rounded-full text-sm">
                  Lv.{currentLevel}
                </span>
              </div>
              <p className="text-sm text-slate-500 mb-6 flex-1">{tool.desc}</p>

              <button
                onClick={(e) => handleUpgrade(tool, e)}
                disabled={!isUnlocked || !canAfford}
                className={`w-full py-3 rounded-xl font-bold transition-all flex justify-between px-6 items-center ${!canAfford ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-amber-100 text-amber-700 hover:bg-amber-200 border border-amber-200 shadow-sm"}`}
              >
                <span>
                  {currentLevel === 0 ? "解锁 (Unlock)" : "升级 (Upgrade)"}
                </span>
                <div className="flex items-center gap-1 font-black">
                  <Coins size={16} />
                  {cost}
                </div>
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
