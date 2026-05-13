import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Coins, TrendingUp, Store, X, Gavel } from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Float, Center } from "@react-three/drei";
import * as THREE from "three";
import { PlayerStats, InventoryItem } from "../types";
import { audioEngine } from "../engine/audio";

import { ItemModel } from "./ItemModel";

interface Props {
  onBack: () => void;
  stats: PlayerStats;
  setStats: React.Dispatch<React.SetStateAction<PlayerStats>>;
}

function ItemDisplay3D({ item }: { item: InventoryItem }) {
  const { name: itemName, rarity } = item;
  return (
    <Canvas
      shadows
      camera={{ position: [0, 1.5, 4], fov: 45 }}
      className="w-full h-full rounded-2xl pointer-events-none"
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 5, 5]} intensity={1} castShadow />
      <Float speed={2} rotationIntensity={1} floatIntensity={1}>
        <Center>
          <ItemModel itemName={itemName} opacity={1} active={true} />
        </Center>
      </Float>
      <OrbitControls
        autoRotate
        autoRotateSpeed={2.0}
        enableZoom={false}
        enablePan={false}
        enableRotate={false}
      />
    </Canvas>
  );
}

const BUYERS = [
  {
    id: "elf",
    name: "精灵收藏家",
    desc: "最爱晶莹剔透的神奇物品。",
    color: "text-emerald-500",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
  },
  {
    id: "scholar",
    name: "云端学者",
    desc: "对古代遗物和化石极度痴迷。",
    color: "text-blue-500",
    bg: "bg-blue-50",
    border: "border-blue-200",
  },
  {
    id: "adventurer",
    name: "探宝冒险家",
    desc: "总是在寻找高价值的罕见宝物！",
    color: "text-rose-500",
    bg: "bg-rose-50",
    border: "border-rose-200",
  },
];

export default function MarketView({ onBack, stats, setStats }: Props) {
  const [sellingItem, setSellingItem] = useState<InventoryItem | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [refreshEffect, setRefreshEffect] = useState<{
    type: "up" | "down" | "jackpot";
    amount: number;
  } | null>(null);

  // Auction Panel States
  const [showAuctionPanel, setShowAuctionPanel] = useState(false);
  const [auctionRound, setAuctionRound] = useState(1);
  const [currentOffer, setCurrentOffer] = useState<{
    buyer: typeof BUYERS[0];
    amount: number;
  } | null>(null);

  const generateOffer = (round: number, itemValue: number) => {
    const buyer = BUYERS[Math.floor(Math.random() * BUYERS.length)];
    let multiplier = 0.5 + Math.random() * 2.0; // 0.5 ~ 2.5
    
    if (round === 3 && Math.random() > 0.5) {
      multiplier = 0.3 + Math.random() * 0.8; // Bad luck on last round
    } else if (Math.random() > 0.8) {
      multiplier = 2.0 + Math.random() * 1.0; // Lucky spike
    }

    let amount = Math.floor(itemValue * multiplier);
    if (amount > itemValue * 3.0) amount = Math.floor(itemValue * 3.0);
    
    setCurrentOffer({ buyer, amount });
    audioEngine.playPop(1);
  };

  const handleSelectItem = (item: InventoryItem) => {
    if (showAuctionPanel) return; // cannot switch during auction
    setSellingItem(item);
    setShowAuctionPanel(false);
    audioEngine.playItemSound(item.name);
  };

  const startAuction = () => {
    if (!sellingItem) return;
    setAuctionRound(1);
    generateOffer(1, sellingItem.value);
    setShowAuctionPanel(true);
    audioEngine.playBuild();
  };

  const handleNextOffer = () => {
    if (!sellingItem) return;
    if (auctionRound < 3) {
      const nextRound = auctionRound + 1;
      setAuctionRound(nextRound);
      generateOffer(nextRound, sellingItem.value);
    } else {
      // Pass
      setShowAuctionPanel(false);
      setSellingItem(null);
      audioEngine.playPop(1);
    }
  };

  const handleRefreshValue = () => {
    if (!sellingItem || stats.coins < 5 || showAuctionPanel) return;

    const rand = Math.random();
    let multiplier = 1;
    let effectType: "up" | "down" | "jackpot" = "up";

    if (rand < 0.55) {
      // 55% 亏本 (0.5 ~ 0.9)
      multiplier = 0.5 + Math.random() * 0.4;
      effectType = "down";
    } else if (rand < 0.9) {
      // 35% 小涨 (1.1 ~ 1.5)
      multiplier = 1.1 + Math.random() * 0.4;
      effectType = "up";
    } else {
      // 10% 大涨 (1.8 ~ 2.5)
      multiplier = 1.8 + Math.random() * 0.7;
      effectType = "jackpot";
    }

    const newValue = Math.max(1, Math.floor(sellingItem.value * multiplier));

    setRefreshEffect({
      type: effectType,
      amount: newValue - sellingItem.value,
    });
    setTimeout(() => setRefreshEffect(null), 2000);

    setStats((prev) => ({
      ...prev,
      coins: prev.coins - 5,
      inventory: prev.inventory.map((item) =>
        item.id === sellingItem.id ? { ...item, value: newValue } : item,
      ),
    }));

    setSellingItem((prev) => (prev ? { ...prev, value: newValue } : null));

    if (effectType === "jackpot") {
      audioEngine.playBuild();
    } else if (effectType === "up") {
      audioEngine.playSwoosh();
    } else {
      audioEngine.playPop(1);
    }
  };

  const handleCollectAuction = () => {
    if (!sellingItem || !currentOffer) return;

    setStats((prev) => ({
      ...prev,
      coins: prev.coins + currentOffer.amount,
      totalCoinsEarned: (prev.totalCoinsEarned || 0) + currentOffer.amount,
      inventory: prev.inventory.filter((i) => i.id !== sellingItem.id),
    }));
    audioEngine.playBuild(); // ka-ching sound

    // trigger confetti
    import("canvas-confetti").then((module) => {
      const confetti = module.default;
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
        disableForReducedMotion: true,
      });
    });

    setSellingItem(null);
    setShowAuctionPanel(false);
  };

  const handleDecline = () => {
    setSellingItem(null);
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
          <h1 className="text-2xl font-black text-slate-700 ml-2">
            云端摊位 (Market)
          </h1>
        </div>

        <div className="flex items-center gap-3 px-6 py-3 bg-amber-50 rounded-xl border border-amber-100">
          <Coins size={24} className="text-amber-500" />
          <span className="text-2xl font-black text-amber-600">
            {stats.coins}
          </span>
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        {/* Inventory panel */}
        <div className="flex-[2] bg-white/60 backdrop-blur-md rounded-2xl shadow-sm border border-white/80 p-6 flex flex-col">
          <h2 className="text-xl font-bold text-slate-700 mb-6 flex items-center gap-2">
            <span>你的背包</span>
            <span className="text-sm font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
              {stats.inventory.length} 件物品
            </span>
          </h2>

          <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {stats.inventory.length === 0 ? (
              <div className="col-span-full h-32 flex items-center justify-center text-slate-400">
                背包空空如也，快去挖掘吧！
              </div>
            ) : (
              stats.inventory.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  className={`cursor-pointer group flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all bg-white hover:scale-105 ${sellingItem?.id === item.id ? "border-amber-400 ring-4 ring-amber-100" : "border-slate-100 hover:border-slate-300 shadow-sm"}`}
                >
                  <div className="w-16 h-16 rounded-full flex items-center justify-center mb-3 bg-slate-50 relative overflow-hidden group-hover:bg-amber-50 shadow-inner">
                    {item.rarity === "legendary" && (
                      <div className="absolute inset-0 bg-gradient-to-tr from-amber-200/50 to-pink-200/50 animate-pulse"></div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-80">
                      {item.rarity === "legendary" ? (
                        <div className="w-8 h-8 rotate-45 bg-amber-400"></div>
                      ) : item.rarity === "rare" ? (
                        <div className="w-8 h-8 rounded-full bg-purple-400"></div>
                      ) : (
                        <div className="w-8 h-8 bg-slate-400"></div>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-700 text-center truncate w-full">
                    {item.name}
                  </span>
                  <div className="flex items-center gap-1 mt-1 text-slate-400">
                    <Coins size={12} className="text-amber-400" />
                    <span className="text-xs font-medium">{item.value}+</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Negotiation Panel */}
        <div className="flex-1 bg-gradient-to-b from-amber-50 to-white rounded-2xl shadow-sm border border-amber-100/50 p-6 flex flex-col items-center justify-start text-center relative overflow-hidden">
          <div className="absolute top-0 w-full h-32 bg-gradient-to-b from-amber-100/30 to-transparent pointer-events-none"></div>

          {sellingItem ? (
            <AnimatePresence mode="popLayout">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center w-full relative z-10 mt-8"
              >
                <div className="w-32 h-32 bg-white rounded-2xl shadow-md border border-slate-100 flex items-center justify-center mb-6 relative overflow-hidden">
                  <ItemDisplay3D item={sellingItem} />
                  <AnimatePresence>
                    {refreshEffect && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.8 }}
                        animate={{ opacity: 1, y: -20, scale: 1.1 }}
                        exit={{ opacity: 0, y: -40 }}
                        className={`absolute font-black text-lg drop-shadow-md z-20 ${
                          refreshEffect.type === "jackpot"
                            ? "text-rose-500 text-2xl"
                            : refreshEffect.type === "up"
                              ? "text-amber-500"
                              : "text-slate-500"
                        }`}
                      >
                        {refreshEffect.amount > 0 ? "+" : ""}
                        {refreshEffect.amount}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <h3 className="text-2xl font-black text-slate-800 mb-2">
                  {sellingItem.name}
                </h3>
                <span
                  className={`text-sm px-3 py-1 rounded-full font-bold mb-4 ${sellingItem.rarity === "legendary" ? "bg-amber-100 text-amber-700" : sellingItem.rarity === "rare" ? "bg-purple-100 text-purple-700" : "bg-slate-100 text-slate-600"}`}
                >
                  {sellingItem.rarity === "legendary"
                    ? "传说"
                    : sellingItem.rarity === "rare"
                      ? "稀有"
                      : "普通"}
                </span>
                <p className="text-slate-500 text-sm mb-6 h-12">
                  {sellingItem.desc}
                </p>

                <div className="w-full rounded-2xl p-4 shadow-sm border mb-4 text-left bg-slate-50 border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-700">基础估值</span>
                    <div className="flex items-center font-black text-slate-800">
                      <Coins size={16} className="text-amber-500 mr-1" />
                      {sellingItem.value}
                    </div>
                  </div>

                  <button
                    onClick={handleRefreshValue}
                    disabled={stats.coins < 5 || showAuctionPanel}
                    className={`w-full py-2 rounded-xl font-bold transition-colors flex justify-center items-center gap-2 mb-2 ${
                      stats.coins >= 5
                        ? "bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-200"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    刷新价值 (-5
                    <Coins size={14} className="inline" />)
                  </button>
                </div>

                <div className="w-full flex-col gap-3 flex pb-6 mt-4">
                  <button
                    onClick={startAuction}
                    className="py-4 bg-amber-400 hover:bg-amber-500 text-white rounded-xl font-bold transition-colors w-full text-lg shadow-sm flex justify-center items-center gap-2"
                  >
                    <Gavel size={24} />
                    开始拍卖 (Start)
                  </button>
                  <button
                    onClick={handleDecline}
                    className="py-3 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-xl font-bold transition-colors w-full border border-slate-200"
                  >
                    取消选择
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4 mt-20">
              <Store size={64} className="text-slate-200" />
              <p className="font-medium text-lg">在左侧选择要出售的物品</p>
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Auction Panel Overlay */}
      <AnimatePresence>
        {showAuctionPanel && sellingItem && currentOffer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/90 backdrop-blur-md flex flex-col items-center pt-16 px-4"
          >
            <button 
              onClick={() => { setShowAuctionPanel(false); setSellingItem(null); }}
              className="absolute top-6 right-6 text-white/50 hover:text-white"
            >
              <X size={32} />
            </button>

            <h2 className="text-4xl font-black text-amber-400 mb-8 tracking-wider flex items-center gap-3 drop-shadow-lg">
              <Gavel size={40} /> 拍卖进行中
            </h2>

            {/* Stage: The Item */}
            <div className="relative w-64 h-64 rounded-full bg-gradient-to-br from-amber-500/20 to-purple-500/20 border-4 border-amber-400/50 shadow-[0_0_50px_rgba(251,191,36,0.3)] flex items-center justify-center mb-12">
               <div className="absolute inset-4 rounded-full bg-slate-900 shadow-inner overflow-hidden">
                  <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
                    <ambientLight intensity={1} />
                    <directionalLight position={[10, 10, 10]} intensity={2} />
                    <Float speed={2} rotationIntensity={1} floatIntensity={1}>
                       <Center>
                         <ItemModel itemName={sellingItem.name} active={true} opacity={1} />
                       </Center>
                    </Float>
                    <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={2} />
                  </Canvas>
               </div>
            </div>

            {/* The Crowd / Bid */}
            <motion.div 
               key={`bid-${auctionRound}`}
               initial={{ y: 50, opacity: 0, scale: 0.9 }}
               animate={{ y: 0, opacity: 1, scale: 1 }}
               className={`w-full max-w-sm rounded-3xl p-6 border-4 shadow-2xl bg-white ${currentOffer.buyer.border}`}
            >
               <div className="text-center mb-4">
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold bg-slate-100 ${currentOffer.buyer.color} mb-2`}>
                    {currentOffer.buyer.name}
                  </span>
                  <p className="text-slate-500 text-sm italic">"{currentOffer.buyer.desc}"</p>
               </div>

               <div className="flex items-center justify-center gap-2 mb-6">
                  <Coins size={48} className="text-amber-500" />
                  <span className="text-6xl font-black text-slate-800 tracking-tighter">
                    {currentOffer.amount}
                  </span>
               </div>

               <div className="flex flex-col gap-3">
                  <button 
                    onClick={handleCollectAuction}
                    className="w-full py-4 text-xl bg-amber-500 hover:bg-amber-600 text-white font-black rounded-2xl shadow-lg transition-transform hover:scale-105 active:scale-95"
                  >
                    成交！(Sell)
                  </button>
                  <button 
                    onClick={handleNextOffer}
                    className="w-full py-3 text-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-colors flex items-center justify-center gap-2"
                  >
                    {auctionRound < 3 ? `看下一位 (${3 - auctionRound}次机会)` : "拒绝并流拍 (Pass)"}
                  </button>
               </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
