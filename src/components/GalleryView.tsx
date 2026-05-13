import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, BookImage, Crown, Lock, Sparkles, X, Trophy } from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Float, Center, Sparkles as ThreeSparkles, ContactShadows, Text } from "@react-three/drei";
import { PlayerStats } from "../types";
import { ITEMS_DB } from "../engine/diggingLogic3D";
import { ItemModel } from "./ItemModel";
import { audioEngine } from "../engine/audio";
import { ACHIEVEMENTS } from "../engine/achievements";

interface Props {
  onBack: () => void;
  stats: PlayerStats;
  setStats: React.Dispatch<React.SetStateAction<PlayerStats>>;
}

const LEGENDARY_ITEMS = ["音乐八音盒", "传说云兽蛋", "天空城钥匙", "星尘沙漏", "风之竖琴", "机械飞鸟", "天使之羽"];

function ExhibitionItem3D({ itemName, legendary = false }: { itemName: string; legendary?: boolean }) {
  return (
    <Canvas shadows camera={{ position: [0, 1.45, 4.2], fov: legendary ? 38 : 45 }} style={{ background: "transparent", pointerEvents: "none" }}>
      <ambientLight intensity={legendary ? 0.75 : 0.55} />
      <directionalLight position={[5, 6, 4]} intensity={legendary ? 1.75 : 1.1} castShadow />
      {legendary && <pointLight position={[0, 1.1, 1.2]} intensity={1.4} distance={4} color="#fbbf24" />}
      <Float speed={legendary ? 1.6 : 2} rotationIntensity={legendary ? 0.45 : 0.8} floatIntensity={legendary ? 0.42 : 0.7}>
        <Center>
          <ItemModel itemName={itemName} opacity={1} active={true} />
        </Center>
      </Float>
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={legendary ? 1.2 : 1} />
    </Canvas>
  );
}

function LegendaryPedestal({ itemName, index, total }: { itemName: string; index: number; total: number }) {
  const angle = total === 1 ? Math.PI / 2 : (index / total) * Math.PI * 2;
  const radius = total === 1 ? 0 : total <= 3 ? 2.25 : 2.85;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const scale = total >= 6 ? 0.78 : total >= 4 ? 0.88 : 1;

  return (
    <group position={[x, -0.55, z]} rotation={[0, -angle + Math.PI / 2, 0]} scale={scale}>
      <spotLight position={[0, 5.2, 0]} angle={0.45} penumbra={0.72} intensity={2.6} distance={8} color="#fde68a" castShadow />

      <mesh position={[0, 0.16, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.78, 0.94, 0.32, 48]} />
        <meshStandardMaterial color="#111827" metalness={0.72} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.78, 0.04, 12, 72]} />
        <meshStandardMaterial color="#fbbf24" metalness={1} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.58, 0.72, 0.42, 48]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.03, 12, 64]} />
        <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={0.45} />
      </mesh>

      <group position={[0, 1.9, 0]}>
        <Float speed={1.55} rotationIntensity={0.45} floatIntensity={0.48}>
          <ItemModel itemName={itemName} opacity={1} active={true} />
        </Float>
        <pointLight position={[0, 0.25, 0]} intensity={1.7} distance={3.5} color="#fef3c7" />
      </group>

      <Text position={[0, 0.06, 0.86]} rotation={[-0.22, 0, 0]} fontSize={0.13} anchorX="center" anchorY="middle" color="#fde68a" maxWidth={1.6}>
        {itemName}
      </Text>
    </group>
  );
}

function LegendaryHall({ items }: { items: string[] }) {
  return (
    <div className="w-full h-[520px] md:h-[600px] bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950 rounded-3xl overflow-hidden shadow-2xl relative border-4 border-amber-300/25">
      <Canvas shadows camera={{ position: [0, 4.4, 11.5], fov: 43 }}>
        <color attach="background" args={["#070b18"]} />
        <fog attach="fog" args={["#070b18", 11, 22]} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[8, 12, 8]} intensity={1.8} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 4.8, 0]} intensity={2.4} distance={11} color="#fbbf24" />
        <pointLight position={[-4, 2, -4]} intensity={1.2} distance={8} color="#818cf8" />
        <pointLight position={[4, 2, 4]} intensity={1.0} distance={8} color="#f9a8d4" />

        <OrbitControls enablePan={false} minDistance={7} maxDistance={16} maxPolarAngle={Math.PI / 2 + 0.12} autoRotate autoRotateSpeed={0.45} />

        <mesh receiveShadow position={[0, -0.82, 0]}>
          <cylinderGeometry args={[5.15, 5.75, 0.72, 96]} />
          <meshStandardMaterial color="#0f172a" metalness={0.84} roughness={0.17} />
        </mesh>
        <mesh position={[0, -0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.92, 0.08, 16, 128]} />
          <meshStandardMaterial color="#fbbf24" metalness={1} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.42, 0.035, 12, 128]} />
          <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={0.25} transparent opacity={0.8} />
        </mesh>

        <mesh position={[0, 2.4, 0]}>
          <cylinderGeometry args={[4.72, 4.72, 5.8, 96, 1, true]} />
          <meshPhysicalMaterial color="#dbeafe" metalness={0.05} roughness={0.02} transmission={0.42} thickness={0.12} transparent opacity={0.18} depthWrite={false} />
        </mesh>
        <mesh position={[0, 5.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.72, 0.09, 16, 128]} />
          <meshStandardMaterial color="#fbbf24" metalness={1} roughness={0.16} />
        </mesh>

        <ThreeSparkles count={220} scale={[8, 6, 8]} position={[0, 2.3, 0]} size={2.1} speed={0.32} color="#fde68a" />
        <ThreeSparkles count={80} scale={[7, 5, 7]} position={[0, 1.4, 0]} size={1.2} speed={0.18} color="#bfdbfe" />
        <ContactShadows position={[0, -0.44, 0]} opacity={0.56} scale={11} blur={2.4} far={4} />

        {items.map((itemName, index) => (
          <LegendaryPedestal key={`${itemName}-${index}`} itemName={itemName} index={index} total={items.length} />
        ))}
      </Canvas>

      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none gap-3">
        <div className="bg-black/35 text-amber-100 px-4 py-2 rounded-2xl backdrop-blur-md border border-amber-200/20">
          <div className="text-xs font-bold tracking-[0.25em] text-amber-300">LEGENDARY HALL</div>
          <div className="text-sm font-black">每个传说道具拥有独立展位与专属造型</div>
        </div>
        <div className="hidden sm:block bg-black/35 text-amber-100 px-4 py-2 rounded-2xl backdrop-blur-md border border-amber-200/20 text-sm font-bold">
          拖动旋转 • {items.length} 件珍宝
        </div>
      </div>
    </div>
  );
}

export default function GalleryView({ onBack, stats, setStats }: Props) {
  const [selectedItem, setSelectedItem] = useState<(typeof ITEMS_DB)[0] | null>(null);

  const handleExhibitToggle = (itemName: string) => {
    setStats((prev) => {
      const isExhibited = prev.exhibitedItems.includes(itemName);
      return {
        ...prev,
        exhibitedItems: isExhibited ? prev.exhibitedItems.filter((i) => i !== itemName) : [...prev.exhibitedItems, itemName],
      };
    });
    audioEngine.playSwoosh();
  };

  const totalCollected = stats.collection.length;
  const totalItems = ITEMS_DB.length;
  const progress = Math.round((totalCollected / totalItems) * 100);
  const exhibitedLegendaryItems = stats.exhibitedItems.filter((name) => LEGENDARY_ITEMS.includes(name));

  return (
    <div className="w-full h-full relative overflow-y-auto bg-slate-50">
      <div className="max-w-6xl mx-auto p-4 md:p-8 flex flex-col gap-8 pb-32">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-3 bg-white hover:bg-slate-50 text-slate-500 rounded-2xl shadow-sm border border-slate-200 transition-colors">
              <ArrowLeft size={24} />
            </button>
            <div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                <BookImage className="text-indigo-500" />
                大厅 (Gallery)
              </h2>
              <p className="text-slate-500 font-medium">收集度: {totalCollected}/{totalItems} ({progress}%)</p>
            </div>
          </div>
        </header>

        <section>
          <div className="flex items-center justify-between mb-4 gap-3">
            <h3 className="text-xl font-bold text-slate-700 flex items-center gap-2">
              <Crown size={20} className="text-amber-500" />
              皇家展示大厅
            </h3>
            <span className="text-xs md:text-sm font-bold text-amber-600 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-full">
              只展示传说道具
            </span>
          </div>

          {exhibitedLegendaryItems.length > 0 ? (
            <LegendaryHall items={exhibitedLegendaryItems} />
          ) : (
            <div className="w-full min-h-[260px] rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950 border-4 border-amber-300/20 flex flex-col items-center justify-center text-center p-8 shadow-xl">
              <Crown className="text-amber-300 mb-4" size={42} />
              <h4 className="text-2xl font-black text-white mb-2">还没有展出的传说道具</h4>
              <p className="text-slate-300 max-w-md leading-relaxed">收集到传说级物品后，点开图鉴卡片，选择“放入大厅展示”，这里就会出现独立展柜和专属模型。</p>
            </div>
          )}
        </section>

        <section>
          <h3 className="text-xl font-bold text-slate-700 mb-4 flex items-center gap-2">图鉴收集</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {ITEMS_DB.map((item) => {
              const isCollected = stats.collection.includes(item.name);
              const isLegendary = item.rarity === "legendary";
              return (
                <motion.div
                  key={item.name}
                  whileHover={{ y: -5 }}
                  onClick={() => isCollected && setSelectedItem(item)}
                  className={`relative p-4 rounded-2xl border transition-all cursor-pointer aspect-square flex flex-col items-center justify-center gap-3 ${
                    isCollected
                      ? isLegendary
                        ? "bg-gradient-to-br from-white to-amber-50 border-amber-200 shadow-md hover:shadow-lg"
                        : "bg-white border-slate-200 shadow-sm hover:shadow-md"
                      : "bg-slate-100 border-dashed border-slate-300 opacity-60"
                  }`}
                >
                  {isCollected ? (
                    <>
                      {isLegendary && <Sparkles size={16} className="absolute left-2 top-2 text-amber-400" />}
                      <div className={`${isLegendary ? "w-20 h-20" : "w-16 h-16"} pointer-events-none`}>
                        <ExhibitionItem3D itemName={item.name} legendary={isLegendary} />
                      </div>
                      <span className="font-bold text-slate-700 text-sm text-center leading-tight">{item.name}</span>
                      {isLegendary && (
                        <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center border border-amber-200">
                          <Crown size={15} className="text-amber-500" />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <Lock size={24} />
                      <span className="text-xs font-medium">未发现</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="text-xl font-bold text-slate-700 mb-4 flex items-center gap-2">我的成就 (Achievements)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ACHIEVEMENTS.map((ach) => {
              const isUnlocked = (stats.achievements || []).includes(ach.id);
              return (
                <div key={ach.id} className={`p-4 rounded-2xl border flex items-start gap-4 transition-all ${isUnlocked ? "bg-white border-amber-200 shadow-sm" : "bg-slate-100 border-dashed border-slate-300 opacity-60 grayscale"}`}>
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${isUnlocked ? "bg-amber-100" : "bg-slate-200"}`}>
                    <Trophy className={isUnlocked ? "text-amber-500" : "text-slate-400"} size={24} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1 gap-2">
                      <h4 className={`font-bold ${isUnlocked ? "text-slate-800" : "text-slate-500"}`}>{ach.name}</h4>
                      <span className="text-xs font-bold text-amber-500 bg-amber-50 px-2 py-1 rounded-full">+{ach.rewardCoins}</span>
                    </div>
                    <p className="text-sm text-slate-500 leading-tight">{ach.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <AnimatePresence>
        {selectedItem && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedItem(null)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative">
              <button onClick={() => setSelectedItem(null)} className="absolute top-4 right-4 z-10 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                <X size={20} />
              </button>

              <div className={`h-72 w-full rounded-2xl border mb-6 relative overflow-hidden ${selectedItem.rarity === "legendary" ? "bg-gradient-to-b from-slate-950 to-indigo-950 border-amber-200" : "bg-slate-50 border-slate-100"}`}>
                {selectedItem.rarity === "legendary" && (
                  <div className="absolute left-4 top-4 z-10 bg-amber-300/15 text-amber-200 border border-amber-200/20 px-3 py-1 rounded-full text-xs font-black backdrop-blur-md">专属传说道具模型</div>
                )}
                <ExhibitionItem3D itemName={selectedItem.name} legendary={selectedItem.rarity === "legendary"} />
              </div>

              <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-2">
                {selectedItem.name}
                {selectedItem.rarity === "legendary" && <Crown size={20} className="text-amber-500" />}
              </h2>

              <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-4 ${selectedItem.rarity === "legendary" ? "bg-amber-100 text-amber-700" : selectedItem.rarity === "rare" ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-500"}`}>
                稀有度: {selectedItem.rarity === "common" ? "普通" : selectedItem.rarity === "rare" ? "稀有" : "传说"}
              </div>

              <p className="text-slate-600 leading-relaxed mb-8">{selectedItem.desc}</p>

              {selectedItem.rarity === "legendary" && (
                <button onClick={() => handleExhibitToggle(selectedItem.name)} className={`w-full py-4 rounded-xl font-bold transition-all shadow-sm ${stats.exhibitedItems.includes(selectedItem.name) ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>
                  {stats.exhibitedItems.includes(selectedItem.name) ? "从大厅移除 (Remove)" : "放入大厅展示 (Exhibit)"}
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
