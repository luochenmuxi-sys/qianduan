import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Coins, Cloud, Pickaxe } from "lucide-react";
import { PlayerStats } from "../types";
import { audioEngine } from "../engine/audio";
import { TargetCloudConfig } from "../App";

interface Props {
  onBack: () => void;
  onPurchase: (cloud: TargetCloudConfig) => void;
  stats: PlayerStats;
  setStats: React.Dispatch<React.SetStateAction<PlayerStats>>;
}

const TUTORIAL_PACKAGES = [
  {
    id: "lesson_puffy_fluff",
    name: "第 1 关：吹散与清扫",
    desc: "先用鼓风机吹开蓬松云，蓬云会散成细小绒毛；再换掸子收尾。",
    cost: 0,
    difficulty: -1,
    rarity: "common" as const,
    bg: "from-sky-50 to-pink-50",
    border: "border-sky-100",
    shadow: "shadow-sky-100/50",
    reqTools: "鼓风机 → 掸子",
    canBuy: (stats: PlayerStats) => true,
    tutorialType: "puffy",
    tutorialTool: "blower",
    tutorialTools: ["blower", "duster"],
    lessonGoal: "先吹大块蓬云，再用掸子清理新出现的小绒毛。",
  },
  {
    id: "lesson_rock_dust",
    name: "第 2 关：破壳与吸尘",
    desc: "用巨锤敲碎方块岩壳，岩壳会变成碎尘；再换吸尘器吸走。",
    cost: 0,
    difficulty: -2,
    rarity: "common" as const,
    bg: "from-amber-50 to-rose-50",
    border: "border-amber-100",
    shadow: "shadow-amber-100/50",
    reqTools: "巨锤 → 吸尘器",
    canBuy: (stats: PlayerStats) => true,
    tutorialType: "hard_bar",
    tutorialTool: "hammer",
    tutorialTools: ["hammer", "vacuum"],
    lessonGoal: "先敲碎方块岩壳，再吸走产生的粉色碎尘。",
  },
  {
    id: "lesson_crystal_string",
    name: "第 3 关：切晶与梳理",
    desc: "用切割刀切开水晶，水晶会裂成缠绕云丝；再换云丝刷梳理。",
    cost: 0,
    difficulty: -3,
    rarity: "rare" as const,
    bg: "from-purple-50 to-emerald-50",
    border: "border-purple-100",
    shadow: "shadow-purple-100/50",
    reqTools: "切割刀 → 云丝刷",
    canBuy: (stats: PlayerStats) => true,
    tutorialType: "crystal",
    tutorialTool: "cutter",
    tutorialTools: ["cutter", "brush"],
    lessonGoal: "先切开水晶，再梳理新出现的环状云丝。",
  },
  {
    id: "lesson_combo_three",
    name: "第 4 关：三段清理",
    desc: "复合云核会连续产生新物质：先敲外壳，再吸碎尘，最后扫绒毛。",
    cost: 0,
    difficulty: -4,
    rarity: "rare" as const,
    bg: "from-rose-50 to-cyan-50",
    border: "border-rose-100",
    shadow: "shadow-rose-100/50",
    reqTools: "巨锤 → 吸尘器 → 掸子",
    canBuy: (stats: PlayerStats) => true,
    tutorialType: "combo_three",
    tutorialTool: "hammer",
    tutorialTools: ["hammer", "vacuum", "duster"],
    lessonGoal: "观察新物质的形状，按顺序换工具完成三段清理。",
  },
  {
    id: "lesson_full_chain",
    name: "第 5 关：完整工具链",
    desc: "正式练习所有工具：云、岩、晶体会逐步变成新物质，需要连续换工具。",
    cost: 0,
    difficulty: -5,
    rarity: "legendary" as const,
    bg: "from-indigo-50 to-fuchsia-50",
    border: "border-indigo-100",
    shadow: "shadow-indigo-100/50",
    reqTools: "六种工具综合",
    canBuy: (stats: PlayerStats) => true,
    tutorialType: "full_chain",
    tutorialTool: "blower",
    tutorialTools: ["blower", "duster", "hammer", "vacuum", "cutter", "brush"],
    lessonGoal: "综合使用全部工具，记住：一种物质被处理后可能会变成下一种物质。",
  },
];

const CLOUD_PACKAGES = [
  ...TUTORIAL_PACKAGES,
  {
    id: "basic",
    name: "初级小云团",
    desc: "轻薄的初级云朵，适合新手尝试。可能包含普通物品。",
    cost: 50,
    difficulty: 1,
    rarity: "common" as const,
    bg: "from-blue-50 to-indigo-50",
    border: "border-blue-100",
    shadow: "shadow-blue-100/50",
    reqTools: "无特殊要求",
    canBuy: (stats: PlayerStats) => true,
  },
  {
    id: "medium",
    name: "中厚积雨云",
    desc: "较厚的云层，内部蕴含了稀有的宝物。需要一定的工具配合。",
    cost: 150,
    difficulty: 3,
    rarity: "rare" as const,
    bg: "from-purple-50 to-fuchsia-50",
    border: "border-purple-100",
    shadow: "shadow-purple-100/50",
    reqTools: "需要拥有强力切割刀 (Lv.1+)",
    canBuy: (stats: PlayerStats) => stats.toolUpgrades.cutter > 0,
  },
  {
    id: "hard",
    name: "远古风暴云",
    desc: "极度坚硬的古老云块，藏有传说级的遗物。非常难缠。",
    cost: 500,
    difficulty: 6,
    rarity: "legendary" as const,
    bg: "from-amber-50 to-rose-50",
    border: "border-amber-200",
    shadow: "shadow-amber-200/50",
    reqTools: "需拥有云爆锤、切割刀、吸尘器",
    canBuy: (stats: PlayerStats) => 
      stats.toolUpgrades.hammer > 0 && 
      stats.toolUpgrades.cutter > 0 && 
      stats.toolUpgrades.vacuum > 0,
  },
  {
    id: "campaign",
    name: "无尽挑战模式",
    desc: "难度根据你的工具等级自适应！层数越高，宝物越稀有。来测试你的挖掘极限吧！",
    cost: 0,
    difficulty: "dynamic",
    rarity: "dynamic" as const,
    bg: "from-emerald-50 to-teal-50",
    border: "border-emerald-200",
    shadow: "shadow-emerald-200/50",
    reqTools: "无",
    canBuy: (stats: PlayerStats) => true,
  },
];

export default function CloudShopView({ onBack, onPurchase, stats, setStats }: Props) {
  const avgToolLevel = Math.max(1, Math.floor(Object.values(stats.toolUpgrades).reduce((a: any, b: any) => a + b, 0) / 6));
  
  const [selectedCloud, setSelectedCloud] = useState(CLOUD_PACKAGES[0]);

  const handlePurchase = () => {
    let finalCost = selectedCloud.cost;
    let finalDifficulty = selectedCloud.difficulty === "dynamic" ? stats.totalCleared + 1 : selectedCloud.difficulty;
    let finalRarity = selectedCloud.rarity;

    if (selectedCloud.rarity === "dynamic") {
       const r = Math.random();
       if (r > 0.90) finalRarity = "legendary";
       else if (r > 0.6) finalRarity = "rare";
       else finalRarity = "common";
    }

    if (stats.coins >= finalCost) {
      audioEngine.playBuild(); // ka-ching
      setStats((prev) => ({
        ...prev,
        coins: prev.coins - finalCost,
      }));
      onPurchase({
        name: selectedCloud.id === "campaign" ? `无尽挑战 (第 ${stats.totalCleared + 1} 关)` : selectedCloud.name,
        difficulty: finalDifficulty as number,
        rarity: finalRarity as "common"| "rare" | "legendary",
        // @ts-ignore
        tutorialType: selectedCloud.tutorialType,
        // @ts-ignore
        tutorialTool: selectedCloud.tutorialTool,
        // @ts-ignore
        tutorialTools: selectedCloud.tutorialTools,
        // @ts-ignore
        lessonGoal: selectedCloud.lessonGoal,
      });
    } else {
      audioEngine.playPop(1); // error sound
    }
  };

  return (
    <div className="w-full h-full bg-slate-50 relative flex flex-col items-center">
      <div className="w-full max-w-5xl mx-auto p-8 relative h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => {
              audioEngine.createNoiseBuffer();
              onBack();
            }}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors bg-white px-4 py-2 rounded-full shadow-sm hover:shadow-md border border-slate-100"
          >
            <ArrowLeft size={20} />
            <span className="font-bold">返回大厅</span>
          </button>
          <div className="flex items-center gap-2 bg-gradient-to-tr from-amber-100 to-amber-50 px-5 py-2 rounded-full shadow-sm border border-amber-200">
            <Coins className="text-amber-500" size={20} />
            <span className="font-bold text-amber-700 text-lg">
              {stats.coins}
            </span>
          </div>
        </div>

        <div className="mb-8 text-center max-w-2xl mx-auto">
          <h2 className="text-4xl font-black text-slate-800 tracking-tight flex items-center justify-center gap-3 mb-4">
            <Cloud className="text-slate-400" size={40} />
            云朵交易所
          </h2>
          <p className="text-slate-500 text-lg leading-relaxed">
            先完成教学关：每一关都会出现“工具 A 清理后生成新物质，再换工具 B”的连锁规则。后面的普通云包会混合这些规则。
          </p>
        </div>

        {/* Shop Items */}
        <div className="flex-1 overflow-y-auto pb-24">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {CLOUD_PACKAGES.map((pkg) => (
              <button
                key={pkg.id}
                onClick={() => setSelectedCloud(pkg)}
                className={`relative overflow-hidden flex flex-col items-start p-6 rounded-3xl transition-all duration-300 border-2 text-left bg-gradient-to-br ${pkg.bg} ${
                  selectedCloud.id === pkg.id
                    ? `border-amber-400 shadow-xl ${pkg.shadow} -translate-y-2`
                    : `${pkg.border} hover:shadow-lg hover:-translate-y-1 opacity-70 hover:opacity-100 grayscale-[0.3] hover:grayscale-0`
                }`}
              >
                {selectedCloud.id === pkg.id && (
                  <div className="absolute top-0 right-0 p-4">
                    <div className="w-3 h-3 bg-amber-400 rounded-full animate-ping"></div>
                  </div>
                )}
                
                  <h3 className="text-2xl font-black text-slate-800 mb-2 mt-4">
                    {pkg.id === "campaign" ? `无尽挑战 (第 ${stats.totalCleared + 1} 关)` : pkg.name}
                  </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6 flex-1 min-h-[4rem]">
                  {pkg.desc}
                </p>

                <div className="w-full bg-white/60 p-4 rounded-xl backdrop-blur-sm border border-white/80 mb-4">
                  <div className="flex items-center gap-2 mb-2 text-sm text-slate-700">
                    <Pickaxe size={16} className="text-slate-400" />
                    <span className="font-bold">工具需求:</span>
                  </div>
                  <p className="text-xs text-slate-500">{pkg.reqTools}</p>
                </div>

                <div className="flex items-center justify-between w-full pt-4 border-t border-slate-200/50 mt-auto">
                  <span className="text-slate-500 font-bold text-sm">价格</span>
                  <div className="flex items-center gap-1 font-black text-xl text-amber-600">
                    <Coins size={20} />
                    {pkg.cost}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-white border-t border-slate-100 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] z-20">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <div>
              <p className="text-slate-500 font-medium mb-1">即将购买</p>
              <h3 className="text-2xl font-black text-slate-800">
                {selectedCloud.id === "campaign" ? `无尽挑战 (第 ${stats.totalCleared + 1} 关)` : selectedCloud.name}
              </h3>
            </div>
            <button
              onClick={handlePurchase}
              disabled={stats.coins < selectedCloud.cost || !selectedCloud.canBuy(stats)}
              className={`px-12 py-4 rounded-2xl font-black text-xl tracking-wide transition-all shadow-xl flex items-center gap-3 ${
                stats.coins >= selectedCloud.cost && selectedCloud.canBuy(stats)
                  ? "bg-amber-400 hover:bg-amber-300 text-amber-900 border-b-4 border-amber-500 hover:translate-y-1 hover:border-b-0 active:border-b-0"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed border-b-4 border-slate-300"
              }`}
            >
              <Cloud size={24} />
              {!selectedCloud.canBuy(stats) 
                 ? "工具等级不足" 
                 : stats.coins >= selectedCloud.cost ? "购买并开始挖掘" : "金币不足"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
