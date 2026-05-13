import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function GoldMaterial({ opacity = 1 }: { opacity?: number }) {
  return <meshPhysicalMaterial color="#fbbf24" metalness={0.92} roughness={0.16} clearcoat={1} transparent opacity={opacity} />;
}

function GlowMaterial({ color, opacity = 1, intensity = 1.2 }: { color: string; opacity?: number; intensity?: number }) {
  return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} transparent opacity={opacity} />;
}

function GemMaterial({ color, opacity = 1 }: { color: string; opacity?: number }) {
  return <meshPhysicalMaterial color={color} metalness={0.18} roughness={0.04} transmission={0.55} thickness={0.5} clearcoat={1} transparent opacity={opacity} />;
}

function CloudRing({ opacity = 1, color = "#fef3c7" }: { opacity?: number; color?: string }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.2, 0.025, 12, 72]} />
        <GlowMaterial color={color} opacity={opacity * 0.55} intensity={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, Math.PI / 5, 0]}>
        <torusGeometry args={[1.38, 0.018, 12, 72]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={opacity * 0.28} />
      </mesh>
    </group>
  );
}

function MusicBox({ opacity, innerRef, outerRef }: { opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group scale={0.95}>
      <mesh position={[0, -0.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.75, 0.72, 1.35]} />
        <meshPhysicalMaterial color="#7c2d12" metalness={0.35} roughness={0.34} clearcoat={0.7} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0, -0.22, 0]} castShadow>
        <boxGeometry args={[1.95, 0.16, 1.5]} />
        <GoldMaterial opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <sphereGeometry args={[0.92, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#fde68a" metalness={0.25} roughness={0.05} transmission={0.65} thickness={0.2} clearcoat={1} transparent opacity={opacity * 0.72} />
      </mesh>
      <group ref={innerRef} position={[0, -0.05, 0]}>
        <mesh position={[0, 0.44, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.8, 16]} />
          <GoldMaterial opacity={opacity} />
        </mesh>
        <mesh position={[-0.22, 0.8, 0]} rotation={[0, 0, -0.22]} castShadow>
          <torusGeometry args={[0.18, 0.035, 12, 32]} />
          <GlowMaterial color="#f9a8d4" opacity={opacity} intensity={1.6} />
        </mesh>
        <mesh position={[0.18, 0.96, 0.02]} rotation={[0, 0, 0.25]} castShadow>
          <torusGeometry args={[0.12, 0.03, 12, 32]} />
          <GlowMaterial color="#93c5fd" opacity={opacity} intensity={1.4} />
        </mesh>
      </group>
      <group ref={outerRef} position={[0, 0.2, 0]}>
        <CloudRing opacity={opacity} color="#fef08a" />
      </group>
      <pointLight position={[0, 0.6, 0]} distance={3.2} intensity={1.2} color="#fef08a" />
    </group>
  );
}

function CloudBeastEgg({ opacity, innerRef, outerRef }: { opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group scale={1.05}>
      <mesh position={[0, -0.08, 0]} scale={[0.86, 1.18, 0.86]} castShadow receiveShadow>
        <sphereGeometry args={[0.86, 40, 32]} />
        <meshPhysicalMaterial color="#fde68a" metalness={0.08} roughness={0.08} transmission={0.45} thickness={0.7} clearcoat={1} transparent opacity={opacity * 0.88} />
      </mesh>
      <group ref={innerRef}>
        <mesh position={[0, -0.1, 0]} castShadow>
          <icosahedronGeometry args={[0.46, 0]} />
          <GlowMaterial color="#fb7185" opacity={opacity} intensity={2.1} />
        </mesh>
        <mesh position={[0, 0.48, 0]} rotation={[0.3, 0.1, -0.4]}>
          <torusGeometry args={[0.32, 0.035, 12, 40]} />
          <GlowMaterial color="#c084fc" opacity={opacity * 0.85} intensity={1.4} />
        </mesh>
      </group>
      <group ref={outerRef}>
        <CloudRing opacity={opacity} color="#f9a8d4" />
      </group>
      <pointLight position={[0, 0.1, 0]} distance={4} intensity={1.8} color="#fb7185" />
    </group>
  );
}

function SkyKey({ opacity, innerRef, outerRef }: { opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group scale={1.08} rotation={[0, 0, -0.08]}>
      <mesh position={[0, -0.18, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 1.65, 18]} />
        <GoldMaterial opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.42, 0.075, 18, 56]} />
        <GoldMaterial opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.035, 16, 48]} />
        <GlowMaterial color="#fef08a" opacity={opacity} intensity={2.3} />
      </mesh>
      <mesh position={[0.26, -0.48, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <boxGeometry args={[0.45, 0.12, 0.14]} />
        <GoldMaterial opacity={opacity} />
      </mesh>
      <mesh position={[0.2, -0.76, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <boxGeometry args={[0.32, 0.11, 0.14]} />
        <GoldMaterial opacity={opacity} />
      </mesh>
      <group ref={innerRef} position={[0, 0.72, 0]}>
        <mesh>
          <octahedronGeometry args={[0.12, 0]} />
          <GlowMaterial color="#38bdf8" opacity={opacity} intensity={2.5} />
        </mesh>
      </group>
      <group ref={outerRef} position={[0, 0.14, 0]} scale={0.8}>
        <CloudRing opacity={opacity} color="#bfdbfe" />
      </group>
      <pointLight position={[0, 0.8, 0]} distance={4} intensity={1.5} color="#fcd34d" />
    </group>
  );
}

function StardustHourglass({ opacity, innerRef, outerRef }: { opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group scale={1.05}>
      <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.68, 0.06, 16, 56]} /><GoldMaterial opacity={opacity} /></mesh>
      <mesh position={[0, -0.78, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.68, 0.06, 16, 56]} /><GoldMaterial opacity={opacity} /></mesh>
      {[[-0.48, 0, -0.28], [0.48, 0, -0.28], [-0.48, 0, 0.28], [0.48, 0, 0.28]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow><cylinderGeometry args={[0.035, 0.035, 1.45, 12]} /><GoldMaterial opacity={opacity} /></mesh>
      ))}
      <mesh position={[0, 0, 0]} scale={[0.72, 1.02, 0.72]} castShadow>
        <sphereGeometry args={[0.64, 32, 24]} />
        <meshPhysicalMaterial color="#c4b5fd" metalness={0.08} roughness={0.03} transmission={0.68} thickness={0.36} transparent opacity={opacity * 0.54} clearcoat={1} />
      </mesh>
      <group ref={innerRef}>
        <mesh position={[0, -0.28, 0]}><coneGeometry args={[0.36, 0.72, 32]} /><GlowMaterial color="#facc15" opacity={opacity} intensity={1.8} /></mesh>
        <mesh position={[0, 0.16, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.26, 0.48, 32]} /><GlowMaterial color="#fde68a" opacity={opacity * 0.9} intensity={1.2} /></mesh>
      </group>
      <group ref={outerRef}><CloudRing opacity={opacity} color="#a78bfa" /></group>
      <pointLight position={[0, 0, 0]} distance={4} intensity={1.5} color="#facc15" />
    </group>
  );
}

function WindHarp({ opacity, innerRef, outerRef }: { opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group scale={1.08}>
      <group ref={innerRef}>
        <mesh position={[-0.5, 0, 0]} rotation={[0, 0, -0.17]} castShadow><cylinderGeometry args={[0.06, 0.06, 1.65, 16]} /><GoldMaterial opacity={opacity} /></mesh>
        <mesh position={[0.48, 0.02, 0]} rotation={[0, 0, 0.22]} castShadow><cylinderGeometry args={[0.06, 0.06, 1.72, 16]} /><GoldMaterial opacity={opacity} /></mesh>
        <mesh position={[0, 0.76, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.055, 0.055, 0.94, 16]} /><GoldMaterial opacity={opacity} /></mesh>
        <mesh position={[0, -0.76, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.065, 0.065, 1.22, 16]} /><GoldMaterial opacity={opacity} /></mesh>
        {[...Array(7)].map((_, i) => (
          <mesh key={i} position={[-0.34 + i * 0.11, 0, 0]} castShadow><cylinderGeometry args={[0.009, 0.009, 1.34 - i * 0.05, 8]} /><GlowMaterial color="#bae6fd" opacity={opacity} intensity={1.1} /></mesh>
        ))}
      </group>
      <group ref={outerRef} scale={0.75}><CloudRing opacity={opacity} color="#7dd3fc" /></group>
      <pointLight position={[0, 0.2, 0]} distance={3.8} intensity={1.2} color="#7dd3fc" />
    </group>
  );
}

function MechanicalBird({ opacity, innerRef, outerRef }: { opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group scale={1.03}>
      <group ref={innerRef}>
        <mesh castShadow receiveShadow><sphereGeometry args={[0.36, 28, 18]} /><meshPhysicalMaterial color="#93c5fd" metalness={0.75} roughness={0.2} clearcoat={0.6} transparent opacity={opacity} /></mesh>
        <mesh position={[0, 0.02, 0.54]} rotation={[Math.PI / 2, 0, 0]} castShadow><coneGeometry args={[0.16, 0.46, 24]} /><GoldMaterial opacity={opacity} /></mesh>
        <mesh position={[0, -0.02, -0.42]} rotation={[-Math.PI / 2, 0, 0]} castShadow><coneGeometry args={[0.12, 0.36, 20]} /><meshPhysicalMaterial color="#c4b5fd" metalness={0.65} roughness={0.18} transparent opacity={opacity} /></mesh>
        <mesh position={[-0.72, 0.08, 0]} rotation={[0.1, 0.05, 0.28]} castShadow><boxGeometry args={[0.88, 0.06, 0.34]} /><meshPhysicalMaterial color="#c4b5fd" metalness={0.58} roughness={0.2} transparent opacity={opacity} /></mesh>
        <mesh position={[-1.18, 0.15, 0]} rotation={[0.1, 0.05, 0.5]} castShadow><boxGeometry args={[0.46, 0.05, 0.26]} /><meshPhysicalMaterial color="#ddd6fe" metalness={0.5} roughness={0.22} transparent opacity={opacity} /></mesh>
        <mesh position={[0.72, 0.08, 0]} rotation={[0.1, -0.05, -0.28]} castShadow><boxGeometry args={[0.88, 0.06, 0.34]} /><meshPhysicalMaterial color="#c4b5fd" metalness={0.58} roughness={0.2} transparent opacity={opacity} /></mesh>
        <mesh position={[1.18, 0.15, 0]} rotation={[0.1, -0.05, -0.5]} castShadow><boxGeometry args={[0.46, 0.05, 0.26]} /><meshPhysicalMaterial color="#ddd6fe" metalness={0.5} roughness={0.22} transparent opacity={opacity} /></mesh>
        <mesh position={[0, 0.18, 0.22]}><sphereGeometry args={[0.055, 16, 10]} /><GlowMaterial color="#fef08a" opacity={opacity} intensity={2} /></mesh>
      </group>
      <group ref={outerRef} scale={0.76}><CloudRing opacity={opacity} color="#bfdbfe" /></group>
      <pointLight position={[0, 0.1, 0.2]} distance={3.2} intensity={1.0} color="#93c5fd" />
    </group>
  );
}

function AngelFeather({ opacity, innerRef, outerRef }: { opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group scale={1.08}>
      <group ref={innerRef} rotation={[0, 0, -0.18]}>
        <mesh position={[-0.05, 0, 0]} rotation={[0, 0, -0.24]} castShadow><cylinderGeometry args={[0.032, 0.032, 1.55, 12]} /><GlowMaterial color="#ffffff" opacity={opacity} intensity={0.75} /></mesh>
        {[...Array(9)].map((_, i) => (
          <mesh key={`r-${i}`} position={[0.12 + i * 0.045, 0.48 - i * 0.12, 0]} rotation={[0, 0, -0.82 + i * 0.08]} scale={[1, 0.38, 0.16]} castShadow>
            <sphereGeometry args={[0.24 - i * 0.012, 18, 10]} />
            <meshStandardMaterial color="#f8fafc" emissive="#dbeafe" emissiveIntensity={0.55} transparent opacity={opacity * 0.94} />
          </mesh>
        ))}
        {[...Array(5)].map((_, i) => (
          <mesh key={`l-${i}`} position={[-0.12 - i * 0.035, 0.32 - i * 0.14, 0]} rotation={[0, 0, 0.72 - i * 0.08]} scale={[1, 0.32, 0.14]} castShadow>
            <sphereGeometry args={[0.18 - i * 0.01, 18, 10]} />
            <meshStandardMaterial color="#ffffff" emissive="#bae6fd" emissiveIntensity={0.45} transparent opacity={opacity * 0.84} />
          </mesh>
        ))}
      </group>
      <group ref={outerRef} scale={0.72}><CloudRing opacity={opacity} color="#e0f2fe" /></group>
      <pointLight position={[0, 0.2, 0]} distance={3.4} intensity={1.1} color="#e0f2fe" />
    </group>
  );
}

function RareCrystal({ itemName, opacity, innerRef, outerRef }: { itemName: string; opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  const colorMap: Record<string, string> = {
    雷霆珍珠: "#60a5fa",
    云海化石: "#a8a29e",
    梦境发光瓶: "#e879f9",
    流星残片: "#fb923c",
    天空海螺: "#bae6fd",
    彩云织锦: "#f9a8d4",
    雷暴精华: "#818cf8",
  };
  const color = colorMap[itemName] || "#a5b4fc";
  return (
    <group scale={1.0}>
      <group ref={outerRef}><mesh castShadow><octahedronGeometry args={[0.72, 0]} /><GemMaterial color={color} opacity={opacity} /></mesh></group>
      <group ref={innerRef}><mesh><icosahedronGeometry args={[0.3, 0]} /><GlowMaterial color={color} opacity={opacity} intensity={1.8} /></mesh></group>
      <CloudRing opacity={opacity * 0.7} color={color} />
      <pointLight position={[0, 0, 0]} distance={3.2} intensity={0.8} color={color} />
    </group>
  );
}

function CommonTreasure({ itemName, opacity, innerRef, outerRef }: { itemName: string; opacity: number; innerRef: React.RefObject<THREE.Group | null>; outerRef: React.RefObject<THREE.Group | null> }) {
  const color = itemName === "阳光结晶" ? "#fde047" : itemName === "漂浮风信子" ? "#818cf8" : itemName === "彩虹糖碎片" ? "#34d399" : itemName === "透明雨滴灵" ? "#67e8f9" : "#fecdd3";
  return (
    <group scale={0.92}>
      <group ref={innerRef}>
        {itemName === "破旧的风筝" ? (
          <>
            <mesh rotation={[0, 0, Math.PI / 4]} castShadow><boxGeometry args={[0.9, 0.9, 0.04]} /><meshStandardMaterial color="#fca5a5" roughness={0.6} transparent opacity={opacity} /></mesh>
            <mesh position={[0, -0.72, 0]}><cylinderGeometry args={[0.01, 0.01, 0.9, 6]} /><meshStandardMaterial color="#a8a29e" transparent opacity={opacity} /></mesh>
          </>
        ) : (
          <mesh castShadow receiveShadow><dodecahedronGeometry args={[0.82, 1]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={itemName === "阳光结晶" ? 0.8 : 0.18} roughness={0.44} transparent opacity={opacity} /></mesh>
        )}
      </group>
      <group ref={outerRef} scale={0.7}><CloudRing opacity={opacity * 0.55} color={color} /></group>
    </group>
  );
}

export function ItemModel({
  itemName,
  opacity = 1,
  active = false,
}: {
  itemName: string | undefined;
  opacity?: number;
  active?: boolean;
}) {
  const isVisible = opacity > 0;
  const innerRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!active) return;
    const t = state.clock.getElapsedTime();
    if (innerRef.current) {
      innerRef.current.rotation.y += delta * 0.62;
      innerRef.current.rotation.x = Math.sin(t * 0.8) * 0.08;
    }
    if (outerRef.current) {
      outerRef.current.rotation.z -= delta * 0.35;
      outerRef.current.rotation.y += delta * 0.18;
    }
  });

  if (!isVisible || !itemName) return null;

  if (itemName === "音乐八音盒") return <MusicBox opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  if (itemName === "传说云兽蛋") return <CloudBeastEgg opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  if (itemName === "天空城钥匙") return <SkyKey opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  if (itemName === "星尘沙漏") return <StardustHourglass opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  if (itemName === "风之竖琴") return <WindHarp opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  if (itemName === "机械飞鸟") return <MechanicalBird opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  if (itemName === "天使之羽") return <AngelFeather opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  if (["雷霆珍珠", "云海化石", "梦境发光瓶", "流星残片", "天空海螺", "彩云织锦", "雷暴精华"].includes(itemName)) {
    return <RareCrystal itemName={itemName} opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
  }
  return <CommonTreasure itemName={itemName} opacity={opacity} innerRef={innerRef} outerRef={outerRef} />;
}
