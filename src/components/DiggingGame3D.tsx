import { useState, useEffect, useRef, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Instances,
  Instance,
  Center,
  ContactShadows,
  Text,
} from "@react-three/drei";
import * as THREE from "three";
import {
  DiggingEngine3D,
  CloudNode,
  ToolType,
  Item,
  CloudType,
} from "../engine/diggingLogic3D";
import { PlayerStats, InventoryItem } from "../types";
import { audioEngine } from "../engine/audio";
import { Home, Pickaxe, MousePointer, Wrench, Sparkles, HelpCircle, BookOpen } from "lucide-react";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "motion/react";

import { TargetCloudConfig } from "../App";
import { BattlePlayer, BattleResult, multiplayerClient } from "../engine/multiplayerClient";

interface Props {
  targetCloud: TargetCloudConfig;
  onEndGame: (action?: "menu" | "market" | "next") => void;
  stats: PlayerStats;
  setStats: React.Dispatch<React.SetStateAction<PlayerStats>>;
  mode?: "single" | "battle";
  battleRoomId?: string;
  battlePlayerId?: string;
  battlePlayers?: BattlePlayer[];
  opponentProgress?: number;
  battleResult?: BattleResult | null;
  onProgressChange?: (progress: number) => void;
  onBattleFinish?: () => void;
  onOpponentProgress?: (progress: number) => void;
  onBattleResult?: (result: BattleResult) => void;
}

// Pastel cloud palettes: softer, brighter, and less grey than the default slate colors.
const colorMap = {
  1: new THREE.Color("#fff7ed"), // warm milk
  2: new THREE.Color("#ffe4f0"), // soft pink
  3: new THREE.Color("#fbcfe8"), // cotton candy
  4: new THREE.Color("#f5c2e7"), // pink lavender
  5: new THREE.Color("#e9d5ff"), // gentle purple
};

const fluffyColorMap = {
  1: new THREE.Color("#fffafa"),
  2: new THREE.Color("#ffeef8"),
  3: new THREE.Color("#ffd6e8"),
  4: new THREE.Color("#ffc4dd"),
  5: new THREE.Color("#f9a8d4"),
};

const TOOL_NAME_MAP: Record<ToolType, string> = {
  blower: "鼓风机",
  duster: "掸子",
  hammer: "巨锤",
  vacuum: "吸尘器",
  cutter: "切割刀",
  brush: "云丝刷"
};

const hardColorMap = {
  1: new THREE.Color("#fdf2f8"), // blush white
  2: new THREE.Color("#fae8ff"), // pale orchid
  3: new THREE.Color("#e9d5ff"), // soft violet
  4: new THREE.Color("#ddd6fe"), // powder purple
  5: new THREE.Color("#c4b5fd"), // pastel violet
};

import { ItemModel } from "./ItemModel";

function ObjectModel({ clearedPercentage, itemName }: { clearedPercentage: number; itemName: string | undefined }) {
  const isVisible = clearedPercentage > 10;
  const opacity = Math.min(1, Math.max(0, (clearedPercentage - 20) / 60));
  
  if (!isVisible || !itemName) return null;

  return (
    <group>
      <ItemModel itemName={itemName} opacity={opacity} active={true} />
    </group>
  );
}

function CloudInstance({
  cloud,
  pointerDown,
  activeTool,
  upgrades,
  onHit,
  setOrbitEnabled,
}: {
  cloud: CloudNode;
  pointerDown: boolean;
  activeTool: ToolType;
  upgrades: Record<ToolType, number>;
  onHit: (c: CloudNode) => void;
  setOrbitEnabled: (enabled: boolean) => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const [hovered, setHover] = useState(false);

  // Animate scale/wobble
  useFrame((state) => {
    if (!ref.current) return;
    const time = state.clock.getElapsedTime();
    const wobble = Math.sin(time * 2 + cloud.position.x) * 0.05;
    const targetScale = cloud.level <= 0 ? 0 : cloud.baseScale + wobble;

    ref.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      0.1,
    );
    ref.current.position.copy(cloud.position);
    
    // Slight idle rotation for stringy and dust
    if (cloud.type === "stringy" || cloud.type === "dust") {
       ref.current.rotation.x = cloud.rotation.x + time * 0.2;
       ref.current.rotation.y = cloud.rotation.y + time * 0.3;
    } else {
       ref.current.rotation.copy(cloud.rotation);
    }
  });

  const handlePointerOver = (e: any) => {
    e.stopPropagation();
    setHover(true);
    // 鼠标/触控碰到云朵时，锁定视角，避免挖掘时镜头跟着晃动。
    setOrbitEnabled(false);
    if (pointerDown && cloud.level > 0) {
      onHit(cloud);
    }
  };

  const handlePointerOut = (e: any) => {
    e.stopPropagation();
    setHover(false);
    if (!pointerDown) setOrbitEnabled(true);
  };

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    setOrbitEnabled(false);
    if ((e.button === 0 || e.pointerType === "touch") && cloud.level > 0) {
      onHit(cloud);
    }
  };

  const handlePointerUp = (e: any) => {
    e.stopPropagation();
    setOrbitEnabled(true);
  };

  if (cloud.level <= 0) return null;

  const renderLevel = Math.min(5, Math.max(1, Math.ceil(cloud.level)));
  let cColor: THREE.Color = colorMap[1];
  let opacity = 0.98;
  let roughness = 0.85;
  let metalness = 0.02;
  let emissiveIntensity = 0.055;

  if (cloud.type === "puffy") {
      cColor = colorMap[renderLevel as keyof typeof colorMap] || colorMap[1];
      opacity = 0.95;
  } else if (cloud.type === "crystal") {
      cColor = hardColorMap[renderLevel as keyof typeof hardColorMap] || hardColorMap[1];
      opacity = 0.92;
      roughness = 0.24;
      metalness = 0.18;
      emissiveIntensity = 0.12;
  } else if (cloud.type === "hard_bar") {
      cColor = hardColorMap[renderLevel as keyof typeof hardColorMap] || hardColorMap[1];
      opacity = 0.98;
      roughness = 0.62;
      metalness = 0.04;
      emissiveIntensity = 0.08;
  } else if (cloud.type === "stringy") {
      cColor = fluffyColorMap[renderLevel as keyof typeof fluffyColorMap] || fluffyColorMap[1];
      opacity = 0.95;
      roughness = 0.58;
      emissiveIntensity = 0.07;
  } else if (cloud.type === "dust") {
      cColor = new THREE.Color("#fde2f3"); // soft pink dust
      opacity = 0.88;
      roughness = 0.7;
      emissiveIntensity = 0.06;
  } else if (cloud.type === "fluff") {
      cColor = fluffyColorMap[renderLevel as keyof typeof fluffyColorMap] || fluffyColorMap[1];
      opacity = 0.92;
  }

  return (
    <mesh
      ref={ref}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {cloud.type === "puffy" && <sphereGeometry args={[1.05, 18, 14]} />}
      {cloud.type === "crystal" && <octahedronGeometry args={[0.9, 0]} />}
      {cloud.type === "hard_bar" && <boxGeometry args={[1.25, 1.25, 1.25]} />}
      {cloud.type === "stringy" && <torusKnotGeometry args={[0.58, 0.12, 96, 12]} />}
      {cloud.type === "dust" && <icosahedronGeometry args={[0.28, 0]} />}
      {cloud.type === "fluff" && <sphereGeometry args={[0.42, 14, 10]} />}
      <meshStandardMaterial
        color={hovered ? "#fff7ad" : cColor}
        emissive={hovered ? "#fff7ad" : cColor}
        emissiveIntensity={hovered ? 0.18 : emissiveIntensity}
        roughness={roughness}
        metalness={metalness}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
}

function ToolHitEffect({ position, toolType, onComplete }: { position: THREE.Vector3, toolType: ToolType, onComplete: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshesRef = useRef<THREE.Mesh[]>([]);
  const age = useRef(0);
  const duration = 0.4;

  const config = useMemo(() => {
    // Generate initial setup for meshes
    const meshes = [];
    if (toolType === "cutter") {
      // Cross slashes
      meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(0,0,Math.PI/4), scale: new THREE.Vector3(0,0.1,0.1), color: "#fef08a" });
      meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(0,0,-Math.PI/4), scale: new THREE.Vector3(0,0.1,0.1), color: "#fcd34d" });
    } else if (toolType === "hammer") {
      // Impact wave
      meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(0,0,0), scale: new THREE.Vector3(0.5,0.5,0.5), color: "#ffedd5" });
      // Sparks
      for(let i=0; i<4; i++) {
        meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(0,0,0), scale: new THREE.Vector3(0.2,0.2,0.2), color: "#fb923c", vel: new THREE.Vector3((Math.random()-0.5)*10, Math.random()*5, (Math.random()-0.5)*10) });
      }
    } else if (toolType === "vacuum") {
      // Swirling rings
      meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(0,0,0), scale: new THREE.Vector3(2,2,2), color: "#a5b4fc" });
    } else if (toolType === "blower") {
      // Wind cone/waves
      meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(Math.PI/2,0,0), scale: new THREE.Vector3(0.5,0.5,0.5), color: "#e0f2fe" });
    } else if (toolType === "brush") {
      // Curved sweeps
      meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(0,0,0), scale: new THREE.Vector3(1,1,1), color: "#fed7aa" });
    } else if (toolType === "duster") {
      // Fluffy feathers
      for(let i=0; i<6; i++) {
         meshes.push({ pos: new THREE.Vector3(0,0,0), rot: new THREE.Euler(Math.random()*Math.PI,Math.random()*Math.PI,0), scale: new THREE.Vector3(0.1,0.4,0.1), color: "#fdf8f6", vel: new THREE.Vector3((Math.random()-0.5)*2, Math.random()*2, (Math.random()-0.5)*2) });
      }
    }
    return meshes;
  }, [toolType]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    age.current += delta;
    if (age.current > duration) {
       onComplete();
       return;
    }

    const t = age.current / duration; // 0 to 1
    const easeOut = 1 - Math.pow(1 - t, 3);
    const easeIn = t * t;

    groupRef.current.children.forEach((child: any, i) => {
       const initial = config[i];
       if (!initial) return;

       if (toolType === "cutter") {
          // Slash length grows then fades
          child.scale.set(5 * easeOut, 0.1 * (1-t), 0.1 * (1-t));
          child.material.opacity = 1 - t;
       } else if (toolType === "hammer") {
          if (i === 0) {
            // main impact sphere scales up
            const s = 1 + easeOut * 4;
            child.scale.set(s,s,s);
            child.material.opacity = 0.5 * (1-t);
          } else {
            // sparks fly
            if (initial.vel) {
               child.position.addScaledVector(initial.vel, delta);
            }
            child.scale.multiplyScalar(0.9);
            child.material.opacity = 1 - t;
          }
       } else if (toolType === "vacuum") {
          const s = 3 - easeOut * 3; // shrink
          child.scale.set(s,s,s);
          child.rotation.y += delta * 15;
          child.material.opacity = 0.8 * (1-t);
       } else if (toolType === "blower") {
          const s = 0.5 + easeOut * 3;
          child.scale.set(s, s, s);
          child.position.z += delta * 5;
          child.material.opacity = 0.4 * (1-t);
       } else if (toolType === "brush") {
          const s = 1 + easeOut;
          child.scale.set(s,s,s);
          child.rotation.z += delta * 5;
          child.material.opacity = 0.6 * (1-t);
       } else if (toolType === "duster") {
          if (initial.vel) {
            child.position.addScaledVector(initial.vel, delta);
            initial.vel.y -= delta * 5; // gravity
          }
          child.rotation.x += delta * 2;
          child.rotation.y += delta * 2;
          child.material.opacity = 1 - t;
       }
    });
  });

  return (
    <group position={position} ref={groupRef}>
      {config.map((c, i) => (
        <mesh key={i} position={c.pos} rotation={c.rot} scale={c.scale}>
          {toolType === "cutter" && <boxGeometry args={[1, 1, 1]} />}
          {toolType === "hammer" && (i === 0 ? <sphereGeometry args={[1, 16, 16]} /> : <boxGeometry args={[1, 1, 1]} />)}
          {toolType === "vacuum" && <torusGeometry args={[1, 0.1, 16, 32]} />}
          {toolType === "blower" && <torusGeometry args={[1, 0.2, 16, 32]} />}
          {toolType === "brush" && <torusGeometry args={[1, 0.1, 16, 32, Math.PI]} />}
          {toolType === "duster" && <cylinderGeometry args={[0.5, 0.5, 1, 8]} />}
          
          <meshBasicMaterial color={c.color} transparent opacity={1} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  );
}

function CloudExplosion({ 
  position, 
  cloudType, 
  toolType,
  onComplete 
}: { 
  position: THREE.Vector3, 
  cloudType: CloudType,
  toolType: ToolType,
  onComplete: () => void 
}) {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  
  const config = useMemo(() => {
    let count = 8;
    let baseVelY = 2;
    let spread = 4;
    let gravity = 8;
    let deceleration = 0.95;
    let color = "#ffffff";
    let isHard = cloudType === "crystal" || cloudType === "hard_bar";

    if (cloudType === "fluff") color = "#ffffff";
    if (cloudType === "stringy") color = "#fed7aa"; 
    if (cloudType === "puffy") color = "#e0f2fe"; 
    if (cloudType === "dust") color = "#9ca3af";
    if (cloudType === "crystal") color = "#93c5fd"; 
    if (cloudType === "hard_bar") color = "#60a5fa"; 

    if (toolType === "hammer") {
      count = 12;
      spread = 8;
      baseVelY = 4;
    } else if (toolType === "blower") {
      count = 10;
      spread = 6;
      baseVelY = 0;
      gravity = -2; // fly away
      deceleration = 0.99;
    } else if (toolType === "vacuum") {
      count = 6;
      spread = 2;
      gravity = 0;
      deceleration = 0.8;
      // vacuum sucks towards camera (we'll just pull them to z+ later)
    }

    const pts = Array.from({ length: count }).map(() => {
      const vx = (Math.random()-0.5)*spread;
      const vy = (Math.random()-0.5)*spread + baseVelY;
      let vz = (Math.random()-0.5)*spread;
      if (toolType === "vacuum") {
         vz += 5; // pull forward towards camera
      }

      return {
        position: new THREE.Vector3((Math.random()-0.5)*0.5, (Math.random()-0.5)*0.5, (Math.random()-0.5)*0.5),
        velocity: new THREE.Vector3(vx, vy, vz),
        scale: Math.random() * (isHard ? 0.3 : 0.4) + 0.2
      }
    });

    return { pts, gravity, deceleration, color, isHard };
  }, [cloudType, toolType]);

  useFrame((state, delta) => {
    if (!groupRef.current || !materialRef.current) return;
    let anyActive = false;
    
    groupRef.current.children.forEach((child, i) => {
      const p = config.pts[i];
      p.velocity.y -= config.gravity * delta;
      child.position.addScaledVector(p.velocity, delta);
      child.scale.multiplyScalar(config.deceleration - delta);
      if (child.scale.x > 0.01) anyActive = true;
    });

    materialRef.current.opacity -= delta * 1.5;
    if (materialRef.current.opacity <= 0) {
      onComplete();
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {config.pts.map((p, i) => (
        <mesh key={i} position={p.position} scale={p.scale}>
          {config.isHard ? <dodecahedronGeometry args={[1, 0]} /> : <sphereGeometry args={[1, 8, 8]} />}
          <meshStandardMaterial ref={i === 0 ? materialRef : undefined} color={config.color} transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function GameScene({
  engine,
  activeTool,
  upgrades,
  stats,
  setStats,
  setIsWin,
  setDiscoveredItems,
  discoveredItems,
  setHintMessage,
  isTutorial,
  isBattle = false,
  onProgressChange,
  onBattleFinish,
}: {
  engine: DiggingEngine3D;
  activeTool: ToolType;
  upgrades: Record<ToolType, number>;
  stats: PlayerStats;
  setStats: React.Dispatch<React.SetStateAction<PlayerStats>>;
  setIsWin: (v: boolean) => void;
  setDiscoveredItems: React.Dispatch<React.SetStateAction<InventoryItem[]>>;
  discoveredItems: InventoryItem[];
  setHintMessage: (v: string) => void;
  isTutorial: boolean;
  isBattle?: boolean;
  onProgressChange?: (progress: number) => void;
  onBattleFinish?: () => void;
}) {
  const { camera } = useThree();
  const [pointerDown, setPointerDown] = useState(false);
  const [orbitEnabled, setOrbitEnabled] = useState(true);
  const shakeIntensity = useRef<number>(0);
  const sceneGroupRef = useRef<THREE.Group>(null);
  const lastHitEffectTime = useRef<number>(0);
  // force update
  const [tick, setTick] = useState(0);
  const [explosions, setExplosions] = useState<{ id: string, position: THREE.Vector3, cloudType: CloudType, toolType: ToolType }[]>([]);
  const [toolHitEffects, setToolHitEffects] = useState<{ id: string, position: THREE.Vector3, toolType: ToolType }[]>([]);
  const finishReportedRef = useRef(false);
  const lastProgressSentRef = useRef(-1);

  useEffect(() => {
    const handleDown = (e: PointerEvent) => {
      // track left click being held down
      if (e.button === 0 || e.pointerType === "touch") {
        setPointerDown(true);
      }
    };
    const handleUp = (e: PointerEvent) => {
      if (e.button === 0 || e.pointerType === "touch") {
        setPointerDown(false);
        setOrbitEnabled(true);
      }
    };
    window.addEventListener("pointerdown", handleDown);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
    };
  }, []);

  useFrame((state, delta) => {
    if (shakeIntensity.current > 0 && sceneGroupRef.current) {
        sceneGroupRef.current.position.x = (Math.random() - 0.5) * shakeIntensity.current;
        sceneGroupRef.current.position.y = (Math.random() - 0.5) * shakeIntensity.current;
        shakeIntensity.current -= delta * 2;
        if (shakeIntensity.current < 0) {
            shakeIntensity.current = 0;
            sceneGroupRef.current.position.set(0, 0, 0);
        }
    }
  });

  const handleHit = (targetCloudParam: CloudNode) => {
    const { destroyedClouds, targetsHit } = engine.applyDamage(targetCloudParam.position, activeTool, upgrades);

    if (targetsHit === 0) {
        audioEngine.playPop(1);
        shakeIntensity.current = 0.1; // small shake

        const type = targetCloudParam.type;
        let recommendedTool: ToolType | undefined;
        if (type === "puffy") recommendedTool = "blower";
        else if (type === "crystal") recommendedTool = "cutter";
        else if (type === "hard_bar") recommendedTool = "hammer";
        else if (type === "stringy") recommendedTool = "brush";
        else if (type === "dust") recommendedTool = "vacuum";
        else if (type === "fluff") recommendedTool = "duster";
        
        if (recommendedTool && activeTool !== recommendedTool) {
             setHintMessage(`这个工具划水了...试试使用【${TOOL_NAME_MAP[recommendedTool]}】吧！`);
             setTimeout(() => setHintMessage(""), 3000);
        }

        return; // Early return, invalid tool or nothing hit
    }

    const now = Date.now();
    if (now - lastHitEffectTime.current > 150) {
       lastHitEffectTime.current = now;
       setToolHitEffects(prev => [...prev, { id: `${now}_${Math.random()}`, position: targetCloudParam.position.clone(), toolType: activeTool }]);
    }

    const toolLevel = stats.toolUpgrades[activeTool] || 1;
    switch (activeTool) {
      case "duster": audioEngine.playDuster(toolLevel); break;
      case "brush": audioEngine.playBrush(toolLevel); break;
      case "blower": audioEngine.playBlower(toolLevel); break;
      case "cutter": audioEngine.playCutter(toolLevel); break;
      case "hammer": 
        audioEngine.playHammer(toolLevel); 
        shakeIntensity.current = Math.min(0.8, 0.2 + toolLevel * 0.1);
        break;
      case "vacuum": audioEngine.playVacuum(toolLevel); break;
      default: audioEngine.playPop(1);
    }

    if (destroyedClouds.length > 0) {
      setExplosions(prev => [
        ...prev,
        ...destroyedClouds.map(c => ({
          id: `${c.id}_${Date.now()}_${Math.random()}`,
          position: c.position.clone(),
          cloudType: c.type,
          toolType: activeTool
        }))
      ]);
    }

    let anyNew = false;
    const newDiscovered: InventoryItem[] = [];
    setTick((t) => t + 1);

    if (engine.isFullyCleared()) {
      if (!finishReportedRef.current) {
        finishReportedRef.current = true;
        onBattleFinish?.();
      }
      setIsWin(true);
      audioEngine.playSwoosh();
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        disableForReducedMotion: true,
      });
      
      const target = engine.targetItemInstance;
      if (target) {
        const item = {
          id: target.id,
          itemRefId: target.name,
          name: target.name,
          desc: target.desc,
          value: target.value,
          rarity: target.rarity,
        };
        setDiscoveredItems([item]);
        if (!isBattle) {
          setStats((prev) => {
            const isNew = !prev.collection.includes(item.name);
            const newCollection = isNew 
              ? [...prev.collection, item.name]
              : prev.collection;
              
            const coinReward = isTutorial ? 50 : 0;
              
            return {
              ...prev,
              coins: prev.coins + coinReward,
              inventory: [...prev.inventory, item],
              totalCleared: prev.totalCleared + 1,
              collection: newCollection
            };
          });
          const event = new CustomEvent("itemPickedUp", { detail: [item] });
          window.dispatchEvent(event);
        }
      } else if (!isBattle) {
        setStats((prev) => ({ ...prev, totalCleared: prev.totalCleared + 1 }));
      }
    }
  };

  const totalClouds = engine.clouds.length;
  const clearedClouds = engine.clouds.filter((c) => c.level <= 0).length;
  const percent = Math.floor((clearedClouds / totalClouds) * 100);

  useEffect(() => {
    if (!onProgressChange) return;
    if (percent === lastProgressSentRef.current) return;
    lastProgressSentRef.current = percent;
    onProgressChange(percent);
  }, [percent, onProgressChange]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight
        position={[-10, 10, -5]}
        intensity={0.5}
        color="#e0e7ff"
      />

    <group ref={sceneGroupRef}>
      <Center>
        <group scale={0.82}>
          <ObjectModel clearedPercentage={percent} itemName={engine.targetItemInstance?.name} />
          {engine.clouds.map((c) => (
            <CloudInstance
              key={c.id}
              cloud={c}
              pointerDown={pointerDown}
              activeTool={activeTool}
              upgrades={upgrades}
              onHit={handleHit}
              setOrbitEnabled={setOrbitEnabled}
            />
          ))}
          {explosions.map(e => (
            <CloudExplosion 
              key={e.id} 
              position={e.position}
              cloudType={e.cloudType}
              toolType={e.toolType}
              onComplete={() => setExplosions(prev => prev.filter(x => x.id !== e.id))}
            />
          ))}
          {toolHitEffects.map(e => (
            <ToolHitEffect
              key={e.id}
              position={e.position}
              toolType={e.toolType}
              onComplete={() => setToolHitEffects(prev => prev.filter(x => x.id !== e.id))}
            />
          ))}
        </group>
      </Center>
    </group>

      <ContactShadows
        position={[0, -4, 0]}
        opacity={0.6}
        scale={20}
        blur={2}
        far={10}
      />
      <OrbitControls
        enabled={orbitEnabled}
        enablePan={false}
        enableDamping={true}
        dampingFactor={0.06}
        minDistance={3.5}
        maxDistance={15}
        rotateSpeed={0.85}
        enableZoom={true}
        autoRotate={orbitEnabled && !pointerDown && percent < 100}
        autoRotateSpeed={0.35}
        mouseButtons={{
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        }}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        }}
      />

      {/* Float text for percentage */}
      <Text
        position={[0, 4, 0]}
        fontSize={0.5}
        color="#64748b"
        anchorX="center"
        anchorY="middle"
      >
        {percent}%
      </Text>
    </>
  );
}

const TOOL_HINTS: Record<ToolType, string> = {
  duster: "小圆球/绒毛云 → 用掸子扫掉",
  brush: "圆环纽结/丝线云 → 用云丝刷梳理",
  blower: "大块蓬松云 → 用鼓风机吹散",
  cutter: "八面体水晶 → 用切割刀斩断",
  hammer: "方块岩石 → 用云爆锤敲碎",
  vacuum: "细小灰尘/碎石 → 用吸尘器吸走",
};

const TOOL_LESSONS: Record<ToolType, {
  emoji: string;
  target: string;
  shape: string;
  action: string;
  tip: string;
  color: string;
}> = {
  blower: {
    emoji: "💨",
    target: "大块蓬松云",
    shape: "像圆润的大云块 / 多面球",
    action: "选中鼓风机后，按住云朵连续吹散。",
    tip: "先清理外层大云块，露出里面的小绒毛。",
    color: "from-blue-500 to-cyan-400",
  },
  duster: {
    emoji: "🧹",
    target: "细小绒毛云",
    shape: "像小圆球、贴在宝物周围",
    action: "选中羽毛掸，在小绒毛上轻点或拖动。",
    tip: "适合收尾清理，别拿它敲方块。",
    color: "from-pink-500 to-rose-400",
  },
  hammer: {
    emoji: "🔨",
    target: "坚硬方块岩石",
    shape: "明显的方块/立方体",
    action: "选中云爆锤，对准方块连续敲击。",
    tip: "敲碎后会留下灰尘，再换吸尘器处理。",
    color: "from-amber-500 to-orange-400",
  },
  vacuum: {
    emoji: "🌪️",
    target: "灰尘和碎石",
    shape: "小颗粒、零散碎片",
    action: "选中吸尘器，在碎片区域按住吸除。",
    tip: "当画面只剩小颗粒时，用它最快。",
    color: "from-slate-500 to-slate-400",
  },
  cutter: {
    emoji: "⚔️",
    target: "致密水晶",
    shape: "八面体 / 像钻石一样的尖晶体",
    action: "选中切割刀，对准水晶点击切开。",
    tip: "水晶碎掉后可能变成丝线，需要云丝刷。",
    color: "from-purple-500 to-fuchsia-400",
  },
  brush: {
    emoji: "🪮",
    target: "缠绕丝线云",
    shape: "圆环、纽结、打结的云丝",
    action: "选中云丝刷，沿着丝线云拖动梳理。",
    tip: "看见打结的环状物，就换这把刷子。",
    color: "from-emerald-500 to-teal-400",
  },
};

const TOOL_BY_CLOUD_TYPE: Record<CloudType, ToolType> = {
  puffy: "blower",
  fluff: "duster",
  hard_bar: "hammer",
  dust: "vacuum",
  crystal: "cutter",
  stringy: "brush",
};

const CLOUD_PRIORITY: CloudType[] = [
  "hard_bar",
  "dust",
  "puffy",
  "fluff",
  "crystal",
  "stringy",
];

function getRecommendedTool(engine: DiggingEngine3D, allowedTools?: string[], fallback: ToolType = "blower"): ToolType {
  const allowed = allowedTools && allowedTools.length > 0 ? new Set(allowedTools) : null;
  for (const type of CLOUD_PRIORITY) {
    const tool = TOOL_BY_CLOUD_TYPE[type];
    if (allowed && !allowed.has(tool)) continue;
    if (engine.clouds.some((c) => c.level > 0 && c.type === type)) return tool;
  }
  const firstCloud = engine.clouds.find((c) => c.level > 0);
  if (firstCloud) {
    const tool = TOOL_BY_CLOUD_TYPE[firstCloud.type];
    if (!allowed || allowed.has(tool)) return tool;
  }
  return fallback;
}

function getRemainingCloudSummary(engine: DiggingEngine3D) {
  return CLOUD_PRIORITY
    .map((type) => ({ type, count: engine.clouds.filter((c) => c.level > 0 && c.type === type).length }))
    .filter((x) => x.count > 0);
}

export default function DiggingGame3D({
  targetCloud,
  onEndGame,
  stats,
  setStats,
  mode = "single",
  battleRoomId = "",
  battlePlayerId = "",
  battlePlayers = [],
  opponentProgress = 0,
  battleResult = null,
  onProgressChange,
  onBattleFinish,
  onOpponentProgress,
  onBattleResult,
}: Props) {
  const [engine] = useState(() => {
     const initEngine = new DiggingEngine3D();
     initEngine.generateMap(targetCloud.difficulty, targetCloud.rarity, targetCloud.tutorialType as any, targetCloud.battleSeed);
     return initEngine;
  });
  const lessonTools = (targetCloud.tutorialTools?.length ? targetCloud.tutorialTools : (targetCloud.tutorialTool ? [targetCloud.tutorialTool] : [])) as ToolType[];
  const [activeTool, setActiveTool] = useState<ToolType>(lessonTools[0] || "blower");
  const [discoveredItems, setDiscoveredItems] = useState<InventoryItem[]>([]);
  const [isWin, setIsWin] = useState(false);
  const [totalInitialItems, setTotalInitialItems] = useState(1);
  const [hintMessage, setHintMessage] = useState("");

  const [tutorialStep, setTutorialStep] = useState(-1);
  const [showMissionCard, setShowMissionCard] = useState(true);

  const [clickedTools, setClickedTools] = useState<Set<ToolType>>(() => {
    try {
      const stored = localStorage.getItem("clicked_tools");
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  const handleToolClick = (type: ToolType) => {
    audioEngine.playClick();
    setActiveTool(type);
    if (!clickedTools.has(type)) {
      setClickedTools((prev) => {
        const next = new Set(prev).add(type);
        localStorage.setItem("clicked_tools", JSON.stringify(Array.from(next)));
        return next;
      });
    }
  };

  const [latestItems, setLatestItems] = useState<InventoryItem[]>([]);

  useEffect(() => {
      const handleItem = (e: any) => {
          setLatestItems(e.detail);
          setTimeout(() => setLatestItems([]), 3500);
      };
      window.addEventListener("itemPickedUp", handleItem);
      return () => window.removeEventListener("itemPickedUp", handleItem);
  }, []);

  useEffect(() => {
    if (mode !== "battle") return;
    const socket = multiplayerClient.connect();
    const handleOpponentProgress = ({ progress }: { progress: number }) => {
      onOpponentProgress?.(progress);
    };
    const handleBattleResult = (result: BattleResult) => {
      onBattleResult?.(result);
    };
    socket.on("opponent_progress", handleOpponentProgress);
    socket.on("battle_result", handleBattleResult);
    return () => {
      socket.off("opponent_progress", handleOpponentProgress);
      socket.off("battle_result", handleBattleResult);
    };
  }, [mode, onOpponentProgress, onBattleResult]);

  useEffect(() => {
    const hasSeenFullTutorial = localStorage.getItem("has_seen_full_tutorial") === "true";
    // 新玩家第一次进入挖掘场景时，自动弹出教程；训练关卡也会强制给一次说明，避免玩家不知道先做什么。
    if (!hasSeenFullTutorial || lessonTools.length > 0) {
      const timer = window.setTimeout(() => setTutorialStep(0), 450);
      return () => window.clearTimeout(timer);
    }
  }, [lessonTools.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isWin) return;
      let selected: ToolType | null = null;
      if (e.key === "1") selected = "duster";
      if (e.key === "2") selected = "brush";
      if (e.key === "3") selected = "blower";
      if (e.key === "4" && stats.toolUpgrades.vacuum > 0) selected = "vacuum";
      if (e.key === "5" && stats.toolUpgrades.cutter > 0) selected = "cutter";
      if (e.key === "6" && stats.toolUpgrades.hammer > 0) selected = "hammer";
      
      if (selected && selected !== activeTool) {
        audioEngine.playClick();
        setActiveTool(selected);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isWin, stats.toolUpgrades, activeTool]);

  let currentAvailableTools: {
    type: ToolType;
    name: string;
    level: number;
    highlight?: boolean;
    disabled?: boolean;
  }[] = [
    { type: "duster", name: "羽毛掸 (1)", level: Math.max(1, stats.toolUpgrades.duster) },
    { type: "brush", name: "云丝刷 (2)", level: Math.max(1, stats.toolUpgrades.brush) },
    { type: "blower", name: "鼓风机 (3)", level: Math.max(1, stats.toolUpgrades.blower) },
    { type: "vacuum", name: "吸尘器 (4)", level: Math.max(1, stats.toolUpgrades.vacuum) },
    { type: "cutter", name: "切割刀 (5)", level: Math.max(1, stats.toolUpgrades.cutter) },
    { type: "hammer", name: "云爆锤 (6)", level: Math.max(1, stats.toolUpgrades.hammer) },
  ];

  const currentRecommendedTool = getRecommendedTool(engine, lessonTools, activeTool);
  const remainingCloudSummary = getRemainingCloudSummary(engine);

  if (lessonTools.length > 0) {
    // 训练关卡显示本关需要的工具链，而不是只显示一个工具，避免“产生新物质后无法继续”的卡关。
    currentAvailableTools = currentAvailableTools
      .filter(t => lessonTools.includes(t.type))
      .map(t => ({ ...t, highlight: t.type === currentRecommendedTool }));
  } else {
    currentAvailableTools = currentAvailableTools.filter(t => stats.toolUpgrades[t.type as ToolType] > 0 || ["duster", "brush", "blower"].includes(t.type));
  }

  const currentLesson = TOOL_LESSONS[currentRecommendedTool] || TOOL_LESSONS[activeTool] || TOOL_LESSONS.blower;
  const isTrainingLevel = lessonTools.length > 0;
  const isBattleMode = mode === "battle";
  const me = battlePlayers.find((p) => p.id === battlePlayerId);
  const opponent = battlePlayers.find((p) => p.id !== battlePlayerId);
  const didWin = battleResult?.winnerId === battlePlayerId;

  return (
    <div className="w-full h-[100dvh] sm:h-full flex flex-col items-center relative overflow-hidden bg-gradient-to-b from-blue-50 to-pink-50 touch-none">
      {/* HUD Header */}
      <div className="absolute top-[calc(env(safe-area-inset-top)+0.75rem)] sm:top-6 left-3 sm:left-6 right-3 sm:right-6 z-10 flex flex-wrap justify-between items-start gap-2 pointer-events-none">
        <div className="flex items-center gap-2 sm:gap-4 pointer-events-auto flex-wrap max-w-[calc(100vw-1.5rem)]">
          <button
            onClick={() => onEndGame("menu")}
            className="p-2.5 sm:p-3 bg-white/85 backdrop-blur-md text-slate-500 rounded-xl hover:bg-slate-50 transition-all shadow-sm border border-slate-200"
          >
            <Home size={24} />
          </button>
          <div className="flex flex-col bg-white/85 backdrop-blur-md px-3 sm:px-4 py-2 rounded-xl shadow-sm border border-slate-200 min-w-[86px] sm:min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-400">遗迹等级</span>
            <span className="text-base sm:text-lg font-black text-slate-700">
              Level {stats.mapLevel}
            </span>
          </div>
          <div className="flex flex-col bg-white/85 backdrop-blur-md px-3 sm:px-4 py-2 rounded-xl shadow-sm border border-slate-200 min-w-[86px] sm:min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-400">已发现珍宝</span>
            <span className="text-base sm:text-lg font-black text-rose-500">
              {discoveredItems.length} / {totalInitialItems}
            </span>
          </div>
        </div>

        <div className="flex items-center pointer-events-auto">
          <button
            onClick={() => setTutorialStep(0)}
            className="px-3 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-2 bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-xl font-bold transition-colors shadow-sm border border-blue-200"
          >
            <HelpCircle size={20} />
            <span className="hidden xs:inline sm:inline">帮助</span>
          </button>
        </div>
      </div>

      {isBattleMode && (
        <div className="absolute top-[calc(env(safe-area-inset-top)+4.9rem)] sm:top-24 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 pointer-events-none">
          <div className="mx-auto max-w-xl bg-white/90 backdrop-blur-xl border border-white shadow-xl rounded-3xl p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <p className="text-[10px] sm:text-xs font-black text-rose-500 tracking-widest">云端竞速战</p>
                <h3 className="text-sm sm:text-lg font-black text-slate-800">房间 {battleRoomId || "----"}</h3>
              </div>
              <div className="text-right">
                <p className="text-[10px] sm:text-xs font-black text-slate-400">对手</p>
                <p className="text-sm sm:text-base font-black text-violet-500">{opponent?.name || "等待中"}</p>
              </div>
            </div>
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-[11px] sm:text-xs font-black text-slate-500 mb-1">
                  <span>你 {me?.name ? `· ${me.name}` : ""}</span><span>{engine.clouds.length ? Math.floor((engine.clouds.filter((c) => c.level <= 0).length / engine.clouds.length) * 100) : 0}%</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full transition-all duration-300" style={{ width: `${Math.max(0, Math.min(100, engine.clouds.length ? Math.floor((engine.clouds.filter((c) => c.level <= 0).length / engine.clouds.length) * 100) : 0))}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] sm:text-xs font-black text-slate-500 mb-1">
                  <span>对手</span><span>{Math.round(opponentProgress)}%</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-rose-400 to-amber-400 rounded-full transition-all duration-300" style={{ width: `${Math.max(0, Math.min(100, opponentProgress))}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New player mission card */}
      <AnimatePresence>
        {showMissionCard && !isWin && !isBattleMode && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            className="absolute top-[calc(env(safe-area-inset-top)+6.25rem)] sm:top-24 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 pointer-events-auto"
          >
            <div className="mx-auto max-w-md bg-white/92 backdrop-blur-xl border border-white shadow-xl rounded-3xl overflow-hidden">
              <div className={`h-1.5 bg-gradient-to-r ${currentLesson.color}`} />
              <div className="p-3.5 sm:p-4 flex gap-3 items-start">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${currentLesson.color} text-white flex items-center justify-center text-2xl shadow-md flex-shrink-0`}>
                  {currentLesson.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-black text-slate-400 tracking-widest uppercase">
                        {isTrainingLevel ? "训练目标" : "当前建议"}
                      </p>
                      <h3 className="text-base sm:text-lg font-black text-slate-800 leading-tight">
                        建议用【{TOOL_NAME_MAP[currentRecommendedTool]}】清理：{currentLesson.target}
                      </h3>
                    </div>
                    <button
                      onClick={() => setShowMissionCard(false)}
                      className="text-slate-300 hover:text-slate-500 text-xl leading-none px-1"
                      aria-label="关闭提示"
                    >
                      ×
                    </button>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-relaxed">
                    <strong className="text-slate-700">看形状：</strong>{currentLesson.shape}。{currentLesson.action}
                  </p>
                  {targetCloud.lessonGoal && (
                    <p className="mt-1 text-xs sm:text-sm text-blue-600 font-bold leading-relaxed">
                      {targetCloud.lessonGoal}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] sm:text-xs">
                    <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-600 font-bold">空白处拖动 = 转视角</span>
                    <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-600 font-bold">按住云朵 = 挖掘</span>
                    <span className="px-2 py-1 rounded-full bg-rose-50 text-rose-600 font-bold">剩余 {remainingCloudSummary.reduce((sum, x) => sum + x.count, 0)} 块</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Float Notifications */}
      <AnimatePresence>
          {hintMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute top-24 sm:top-24 left-1/2 -translate-x-1/2 z-40 bg-rose-50 border border-rose-200 text-rose-600 px-4 sm:px-6 py-2 sm:py-3 rounded-2xl sm:rounded-full shadow-lg pointer-events-none font-bold text-sm sm:text-base max-w-[calc(100vw-2rem)] text-center"
            >
              {hintMessage}
            </motion.div>
          )}

          {latestItems.length > 0 && (
              <motion.div 
                 initial={{ opacity: 0, y: 50, scale: 0.9 }}
                 animate={{ opacity: 1, y: 0, scale: 1 }}
                 exit={{ opacity: 0, y: -20 }}
                 className="absolute top-24 left-1/2 -translate-x-1/2 z-40 flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]"
              >
                  {latestItems.map(item => (
                      <div key={item.id} className="bg-white/90 backdrop-blur-md px-6 py-4 rounded-2xl shadow-xl border border-amber-200 flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                             item.rarity === 'legendary' ? 'bg-amber-100 text-amber-500' :
                             item.rarity === 'rare' ? 'bg-purple-100 text-purple-500' : 'bg-slate-100 text-slate-500'
                          }`}>
                              <Pickaxe size={24} />
                          </div>
                          <div>
                              <p className="text-sm font-bold text-slate-400">发现珍宝</p>
                              <p className="text-xl font-black text-slate-800">{item.name}</p>
                          </div>
                      </div>
                  ))}
              </motion.div>
          )}
      </AnimatePresence>

      {/* Tutorial Overlay */}
      <AnimatePresence>
        {tutorialStep >= 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-slate-900/20 backdrop-blur-[2px] pointer-events-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              className="absolute bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] sm:bottom-32 left-1/2 -translate-x-1/2 bg-white/96 backdrop-blur-xl p-4 sm:p-6 rounded-3xl shadow-2xl border-2 border-blue-100 max-w-md w-[calc(100vw-1.5rem)] sm:w-full max-h-[72dvh] overflow-y-auto"
            >
              <div className="flex flex-col items-center text-center gap-4">
                {tutorialStep === 0 && (
                  <>
                    <div className={`w-16 h-16 bg-gradient-to-br ${currentLesson.color} text-white rounded-2xl flex items-center justify-center mb-1 text-3xl shadow-lg`}>
                      {currentLesson.emoji}
                    </div>
                    <p className="text-xs font-black text-blue-500 tracking-widest">现在要做什么？</p>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-800">先清理【{currentLesson.target}】</h3>
                    <div className="text-slate-500 text-left space-y-2 w-full bg-blue-50/70 border border-blue-100 rounded-2xl p-3">
                      <p><strong className="text-slate-700">目标：</strong>把云朵清完，露出里面的珍宝。</p>
                      <p><strong className="text-slate-700">建议工具：</strong>{TOOL_NAME_MAP[currentRecommendedTool]}。如果处理后出现新物质，就在底部切换到高亮工具。</p>
                      <p><strong className="text-slate-700">判断方法：</strong>{currentLesson.shape}。</p>
                    </div>
                  </>
                )}
                {tutorialStep === 1 && (
                  <>
                    <div className="w-16 h-16 bg-amber-100 text-amber-500 rounded-2xl flex items-center justify-center mb-1"><MousePointer size={32} /></div>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-800">手机操作方式</h3>
                    <div className="grid grid-cols-1 gap-2 w-full text-left">
                      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                        <p className="font-black text-slate-700">① 转动视角</p>
                        <p className="text-sm text-slate-500">手指按住<strong>没有云朵的空白区域</strong>拖动，就能环绕观察。</p>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                        <p className="font-black text-slate-700">② 开始挖掘</p>
                        <p className="text-sm text-slate-500">手指按住<strong>云朵本体</strong>点击或拖动，视角会锁住，只会清理云朵。</p>
                      </div>
                    </div>
                  </>
                )}
                {tutorialStep === 2 && (
                  <>
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-500 rounded-2xl flex items-center justify-center mb-1"><Wrench size={32} /></div>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-800">看形状，换工具</h3>
                    <p className="text-slate-500 leading-relaxed">每种云层只能被对应工具高效清理。用错工具时，顶部会提示你应该换哪一个。</p>
                    <ul className="text-slate-600 text-sm text-left grid grid-cols-2 gap-2 w-full">
                      <li className="bg-blue-50 p-2 rounded-xl border border-blue-100"><b>💨 鼓风机</b><br/><span className="text-xs">大块蓬云</span></li>
                      <li className="bg-pink-50 p-2 rounded-xl border border-pink-100"><b>🧹 掸子</b><br/><span className="text-xs">小圆绒毛</span></li>
                      <li className="bg-amber-50 p-2 rounded-xl border border-amber-100"><b>🔨 云爆锤</b><br/><span className="text-xs">方块岩石</span></li>
                      <li className="bg-slate-50 p-2 rounded-xl border border-slate-100"><b>🌪️ 吸尘器</b><br/><span className="text-xs">灰尘碎片</span></li>
                      <li className="bg-purple-50 p-2 rounded-xl border border-purple-100"><b>⚔️ 切割刀</b><br/><span className="text-xs">八面体水晶</span></li>
                      <li className="bg-emerald-50 p-2 rounded-xl border border-emerald-100"><b>🪮 云丝刷</b><br/><span className="text-xs">圆环云丝</span></li>
                    </ul>
                  </>
                )}
                {tutorialStep === 3 && (
                  <>
                    <div className="w-16 h-16 bg-purple-100 text-purple-500 rounded-2xl flex items-center justify-center mb-1"><Sparkles size={32} /></div>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-800">你的第一步</h3>
                    <div className="text-left w-full bg-amber-50/80 border border-amber-100 rounded-2xl p-3 space-y-2 text-slate-600">
                      <p><strong>1.</strong> 看底部工具栏，训练关卡只会显示当前要学的工具。</p>
                      <p><strong>2.</strong> 看中间云朵形状，对准它按住清理。</p>
                      <p><strong>3.</strong> 如果看不到目标，就拖动空白区域转一下视角。</p>
                    </div>
                    <p className="text-xs text-rose-500">清理完成后会自动弹出结算；回商店继续下一关，工具链会逐步升级。</p>
                  </>
                )}

                <div className="flex gap-2 mt-2 w-full">
                  <button
                    onClick={() => {
                      setTutorialStep(-1);
                      localStorage.setItem("has_seen_full_tutorial", "true");
                    }}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold transition-colors"
                  >
                    我知道了
                  </button>
                  <button
                    onClick={() => {
                      if (tutorialStep < 3) {
                        setTutorialStep(s => s + 1);
                      } else {
                        setTutorialStep(-1);
                        setShowMissionCard(true);
                        localStorage.setItem("has_seen_full_tutorial", "true");
                      }
                    }}
                    className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-bold transition-colors shadow-lg"
                  >
                    {tutorialStep < 3 ? "下一步" : "开始挖掘"}
                  </button>
                </div>
                <div className="flex gap-2 mt-1">
                  {[0,1,2,3].map(i => (
                    <div key={i} className={`w-2 h-2 rounded-full ${i === tutorialStep ? 'bg-blue-500' : 'bg-slate-200'}`} />
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tools Footer */}
      <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:bottom-6 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-10 flex gap-2 pointer-events-auto bg-white/70 backdrop-blur-md p-2 rounded-2xl shadow-lg border border-white/80 overflow-x-auto overflow-y-visible justify-start sm:justify-center max-w-[calc(100vw-1.5rem)] sm:max-w-[95vw] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {currentAvailableTools.map((t) => (
          <div key={t.type} className="relative">
              {!clickedTools.has(t.type) && (
                 <div className="absolute bottom-[110%] w-max max-w-[160px] left-1/2 -translate-x-1/2 mb-2 bg-blue-600 text-white text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl shadow-lg animate-bounce pointer-events-none z-50 text-center">
                    {TOOL_HINTS[t.type]}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-x-8 border-x-transparent border-t-8 border-t-blue-600"></div>
                 </div>
              )}
              <button
                title={`${t.name} - 快捷键 ${t.type}`}
                onClick={() => handleToolClick(t.type)}
                className={`px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl transition-all font-bold shadow-sm border flex flex-col items-center gap-1 min-w-[86px] sm:min-w-[100px] relative overflow-hidden flex-shrink-0 ${
                  activeTool === t.type
                    ? (t.highlight ? "bg-amber-100 text-amber-700 border-amber-300 ring-4 ring-amber-400 animate-pulse ring-offset-2" : "bg-amber-100 text-amber-700 border-amber-300 ring-2 ring-amber-400")
                    : t.highlight
                      ? "bg-blue-50 text-blue-700 border-blue-400 ring-2 ring-blue-300 animate-pulse ring-offset-2"
                      : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:-translate-y-1"
                }`}
              >
                {t.highlight && (
                    <div className="absolute inset-0 bg-blue-300/30 w-full h-full animate-[ping_2s_ease-in-out_infinite]"></div>
                )}
                <span className="text-xs sm:text-sm z-10 whitespace-nowrap">{t.name}</span>
                <span className="text-[10px] sm:text-xs opacity-60 z-10">Lv.{t.level}</span>
              </button>
          </div>
        ))}
      </div>

      {/* 3D Canvas */}
      <div className="w-full h-full flex-1 cursor-crosshair pt-28 sm:pt-0 pb-24 sm:pb-0">
        <Canvas shadows camera={{ position: [0, 2, 8], fov: 45 }}>
          <GameScene
            engine={engine}
            activeTool={activeTool}
            upgrades={stats.toolUpgrades}
            stats={stats}
            setStats={setStats}
            setIsWin={setIsWin}
            setDiscoveredItems={setDiscoveredItems}
            discoveredItems={discoveredItems}
            setHintMessage={setHintMessage}
            isTutorial={lessonTools.length > 0}
            isBattle={mode === "battle"}
            onProgressChange={onProgressChange}
            onBattleFinish={onBattleFinish}
          />
        </Canvas>
      </div>

      {/* Battle Result Modal */}
      <AnimatePresence>
        {isBattleMode && battleResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 text-center"
          >
            <div className="bg-white rounded-[2rem] p-6 sm:p-8 max-w-md w-full shadow-2xl border border-white">
              <p className="text-xs font-black tracking-[0.3em] text-slate-400 mb-3">BATTLE RESULT</p>
              <h2 className={`text-4xl sm:text-5xl font-black mb-4 ${didWin ? "text-amber-500" : "text-rose-500"}`}>
                {didWin ? "你赢了！" : "对手获胜"}
              </h2>
              <p className="text-slate-500 font-bold mb-6">
                胜者：{battleResult.winnerName}
              </p>
              <div className="space-y-3 mb-6">
                {battleResult.players.map((p) => (
                  <div key={p.id} className={`rounded-2xl p-3 border ${p.id === battleResult.winnerId ? "bg-amber-50 border-amber-200" : "bg-slate-50 border-slate-100"}`}>
                    <div className="flex justify-between items-center font-black text-slate-700">
                      <span>{p.name}{p.id === battlePlayerId ? "（你）" : ""}</span>
                      <span>{p.id === battleResult.winnerId ? "🏆" : `${Math.round(p.progress)}%`}</span>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => onEndGame("menu")}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-500 to-violet-500 text-white font-black shadow-lg active:scale-[0.98] transition-all"
              >
                返回大厅
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Win Modal */}
      <AnimatePresence>
        {isWin && !isBattleMode && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm p-4 text-center"
          >
            <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-amber-400 to-pink-500 mb-4 tracking-tight drop-shadow-sm">
              完美揭秘！
            </h2>
            <p className="text-2xl text-slate-600 mb-8 font-light">
              你成功清理了整件物品，找到了 {discoveredItems.length} 个神秘珍宝。
            </p>

            <div className="flex flex-wrap justify-center gap-4 mb-10 max-w-3xl max-h-[40vh] overflow-y-auto p-4 bg-slate-50/50 rounded-3xl border border-slate-100">
              {discoveredItems.map((item) => (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  key={item.id}
                  className={`p-6 rounded-2xl border-2 flex flex-col items-center justify-center w-40 bg-white shadow-sm hover:scale-105 transition-transform ${
                    item.rarity === "legendary"
                      ? "border-amber-400 bg-amber-50"
                      : item.rarity === "rare"
                        ? "border-purple-300 bg-purple-50"
                        : "border-slate-200"
                  }`}
                >
                  <span className="font-bold text-slate-800 text-center mb-2">
                    {item.name}
                  </span>
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-black ${
                      item.rarity === "legendary"
                        ? "bg-amber-200 text-amber-800"
                        : item.rarity === "rare"
                          ? "bg-purple-200 text-purple-800"
                          : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {item.rarity === "legendary"
                      ? "传说"
                      : item.rarity === "rare"
                        ? "稀有"
                        : "普通"}
                  </span>
                </motion.div>
              ))}
            </div>

            <div className="flex gap-4">
              {targetCloud.tutorialTool ? (
                <button
                  onClick={() => onEndGame("next")}
                  className="px-10 py-5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all text-xl"
                >
                  返回商店
                </button>
              ) : (
                <>
                  <button
                    onClick={() => onEndGame("menu")}
                    className="px-10 py-5 bg-white text-slate-600 border border-slate-200 rounded-2xl font-bold shadow-sm hover:bg-slate-50 transition-all text-xl"
                  >
                    返回基地
                  </button>
                  <button
                    onClick={() => onEndGame("market")}
                    className="px-10 py-5 bg-gradient-to-r from-amber-400 to-pink-400 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all text-xl"
                  >
                    去市场出售
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
