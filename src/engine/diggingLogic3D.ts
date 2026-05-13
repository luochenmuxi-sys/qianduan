import * as THREE from "three";

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed: string): () => number {
  let t = hashSeed(seed) || 1;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export type ToolType =
  | "duster"
  | "brush"
  | "blower"
  | "vacuum"
  | "cutter"
  | "hammer";

export type CloudType = "puffy" | "crystal" | "hard_bar" | "stringy" | "dust" | "fluff";

export interface Item {
  id: string;
  name: string;
  rarity: "common" | "rare" | "legendary";
  value: number;
  desc: string;
}

export interface CloudNode {
  id: string;
  position: THREE.Vector3;
  rotation: THREE.Euler;
  level: number; // 0 = clear, 1-5 = thickness
  type: CloudType;
  item?: Item | null;
  baseScale: number;
}

export const ITEMS_DB: Omit<Item, "id">[] = [
  {
    name: "云绒小兔",
    rarity: "common",
    value: 40,
    desc: "软乎乎的，睡觉抱着很舒服。",
  },
  {
    name: "破旧的风筝",
    rarity: "common",
    value: 30,
    desc: "曾经在天空中自由飞翔。",
  },
  {
    name: "漂浮风信子",
    rarity: "common",
    value: 60,
    desc: "永远不会落地的神奇花朵。",
  },
  {
    name: "阳光结晶",
    rarity: "common",
    value: 70,
    desc: "暖暖的，像是一块融化的金子。",
  },
  {
    name: "彩虹糖碎片",
    rarity: "common",
    value: 80,
    desc: "含在嘴里会变色的甜甜糖果。",
  },
  {
    name: "云海化石",
    rarity: "rare",
    value: 120,
    desc: "记录了一场古老云海舞会的晶石。",
  },
  {
    name: "天空海螺",
    rarity: "rare",
    value: 150,
    desc: "放在耳边能听到风的声音。",
  },
  {
    name: "梦境发光瓶",
    rarity: "rare",
    value: 180,
    desc: "里面装着别人的好梦。",
  },
  {
    name: "雷霆珍珠",
    rarity: "rare",
    value: 200,
    desc: "雷阵雨云层中孕育的能量结晶。",
  },
  {
    name: "流星残片",
    rarity: "rare",
    value: 240,
    desc: "带着宇宙边缘的神秘光芒。",
  },
  {
    name: "音乐八音盒",
    rarity: "legendary",
    value: 500,
    desc: "一打开就会飘出真实的音符精灵。",
  },
  {
    name: "传说云兽蛋",
    rarity: "legendary",
    value: 650,
    desc: "微微发热，似乎随时会孵化出奇妙生物。",
  },
  {
    name: "天空城钥匙",
    rarity: "legendary",
    value: 800,
    desc: "传说中可以打开天空之城的秘钥。",
  },
  {
    name: "星尘沙漏",
    rarity: "legendary",
    value: 750,
    desc: "流淌着星尘，可以短暂倒流时间。",
  },
  {
    name: "天使之羽",
    rarity: "rare",
    value: 280,
    desc: "洁白无瑕，散发着圣洁的微光。",
  },
  {
    name: "风之竖琴",
    rarity: "legendary",
    value: 900,
    desc: "无需弹奏，微风拂过便能奏响天籁。",
  },
  {
    name: "透明雨滴灵",
    rarity: "common",
    value: 90,
    desc: "像水珠一样活蹦乱跳的小精灵。",
  },
  {
    name: "彩云织锦",
    rarity: "rare",
    value: 220,
    desc: "用晚霞和晨曦交织而成的绝妙布料。",
  },
  {
    name: "机械飞鸟",
    rarity: "legendary",
    value: 850,
    desc: "失落的维多利亚时代机械造物，依然能够飞翔。",
  },
  {
    name: "雷暴精华",
    rarity: "rare",
    value: 260,
    desc: "极其危险但也极其美丽的雷暴核心。",
  }
];

export class DiggingEngine3D {
  clouds: CloudNode[] = [];
  centerObject: string = "bear";

  targetItemInstance: Item | null = null;

  generateMap(difficulty: number, rarity: "common" | "rare" | "legendary", tutorialType?: CloudType | "combo_three" | "full_chain", seed?: string) {
    const originalRandom = Math.random;
    if (seed) {
      Math.random = seededRandom(seed);
    }
    this.clouds = [];
    
    const generateLayer = (count: number, type: CloudType, minR: number, maxR: number, sizeBase: number, sizeVar: number, maxEnvSettings: number, shape: 'sphere' | 'box' = 'sphere') => {
      for (let i = 0; i < count; i++) {
        let x = 0, y = 0, z = 0;
        const level = Math.floor(Math.random() * maxEnvSettings) + 1;
        const rotation = new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

        if (shape === 'box') {
            const face = Math.floor(Math.random() * 6);
            // Distance from center to face slightly varies
            const d = minR + Math.random() * (maxR - minR); 
            // Spread across the face
            const u = (Math.random() - 0.5) * 2 * maxR; 
            const v = (Math.random() - 0.5) * 2 * maxR;

            if (face === 0) { x = d; y = u; z = v; rotation.set(0, Math.PI/2, Math.random() * Math.PI); }
            else if (face === 1) { x = -d; y = u; z = v; rotation.set(0, Math.PI/2, Math.random() * Math.PI); }
            else if (face === 2) { x = u; y = d; z = v; rotation.set(Math.PI/2, 0, Math.random() * Math.PI); }
            else if (face === 3) { x = u; y = -d; z = v; rotation.set(Math.PI/2, 0, Math.random() * Math.PI); }
            else if (face === 4) { x = u; y = v; z = d; rotation.set(0, 0, Math.random() * Math.PI); }
            else { x = u; y = v; z = -d; rotation.set(0, 0, Math.random() * Math.PI); }
        } else {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            let r = minR + Math.random() * (maxR - minR);
            
            // Add some irregularity to the radius based on angles to create clumps
            const distortion = Math.sin(theta * 3) * Math.cos(phi * 2) * 0.5 + Math.sin(theta * 5 + phi * 4) * 0.3;
            r += distortion;
            
            // Slightly squash the sphere to make it more like an irregular cloud bed
            x = r * Math.sin(phi) * Math.cos(theta) * 1.2;
            y = r * Math.sin(phi) * Math.sin(theta) * 0.8;
            z = r * Math.cos(phi) * 1.1;
            
            // Add some random scatter
            x += (Math.random() - 0.5) * 0.5;
            y += (Math.random() - 0.5) * 0.5;
            z += (Math.random() - 0.5) * 0.5;
        }

        const baseScale = sizeBase + Math.random() * sizeVar;
        const maxEnv = maxEnvSettings;

        this.clouds.push({
            id: `cloud_${type}_${i}_${Math.floor(Math.random() * 100000000)}`,
            position: new THREE.Vector3(x, y, z),
            rotation,
            level: (type === 'crystal' || type === 'hard_bar') ? Math.max(2, level) : level,
            type,
            baseScale
        });
      }
    };

    if (tutorialType) {
        const tutorialKey = tutorialType as string;
        // Designed lesson maps: fewer nodes, clearer shapes, and built-in material chains.
        // The chain is handled in applyDamage: puffy -> fluff, hard_bar -> dust, crystal -> stringy.
        const addLessonLayer = (count: number, type: CloudType, minR: number, maxR: number, sizeBase: number, sizeVar: number, levelMax = 2, shape: 'sphere' | 'box' = 'sphere') => {
          generateLayer(count, type, minR, maxR, sizeBase, sizeVar, levelMax, shape);
        };

        if (tutorialKey === 'puffy') {
          addLessonLayer(18, 'puffy', 0.65, 2.0, 0.82, 0.22, 1, 'sphere');
        } else if (tutorialKey === 'hard_bar') {
          addLessonLayer(16, 'hard_bar', 0.75, 2.1, 0.68, 0.18, 1, 'box');
        } else if (tutorialKey === 'crystal') {
          addLessonLayer(16, 'crystal', 0.75, 2.0, 0.62, 0.18, 1, 'sphere');
        } else if (tutorialKey === 'combo_three') {
          addLessonLayer(12, 'hard_bar', 1.0, 2.1, 0.66, 0.14, 1, 'box');
          addLessonLayer(12, 'fluff', 0.65, 1.6, 0.45, 0.14, 1, 'sphere');
        } else if (tutorialKey === 'full_chain') {
          addLessonLayer(12, 'puffy', 1.8, 2.8, 0.78, 0.18, 1, 'sphere');
          addLessonLayer(10, 'hard_bar', 1.2, 2.1, 0.62, 0.15, 1, 'box');
          addLessonLayer(10, 'crystal', 0.7, 1.5, 0.56, 0.16, 1, 'sphere');
        } else {
          addLessonLayer(18, tutorialType as CloudType, 0.65, 2.0, 0.78, 0.2, 1, tutorialKey === 'hard_bar' ? 'box' : 'sphere');
        }

        const desiredRarity = tutorialKey === 'full_chain' ? 'legendary' : (tutorialKey === 'crystal' || tutorialKey === 'combo_three' ? 'rare' : 'common');
        const candidates = ITEMS_DB.filter(i => i.rarity === desiredRarity);
        const refItem = candidates[Math.floor(Math.random() * candidates.length)] || ITEMS_DB[0];
        this.targetItemInstance = {
            ...refItem,
            id: `item_${seed || Date.now()}`
        };
        Math.random = originalRandom;
        return;
    }

    const countMult = Math.min(10, Math.max(1, difficulty)); // Cap the visual density
    const numPuffy = 40 + countMult * 10;
    const numCrystal = 30 + countMult * 10;
    const numHardBar = 40 + countMult * 10;
    const numStringy = 50 + countMult * 10;
    const numDust = 60 + countMult * 10;
    const numFluff = 80 + countMult * 20;

    const layoutType = Math.floor(Math.random() * 5); // 0 to 4
    
    // Level calculation logic based on difficulty
    const hLvl = 3 + Math.floor(difficulty / 2);
    const m1Lvl = 2 + Math.floor(difficulty / 2);
    const m2Lvl = 1 + Math.floor(difficulty / 2);
    const eLvl = 1 + difficulty;
    const fLvl = Math.floor(difficulty / 2) || 1;

    switch(layoutType) {
        case 0: // Standard Outside-In
            generateLayer(numPuffy, 'puffy', 3.5, 4.8, 1.2, 0.6, eLvl, 'sphere');
            generateLayer(numHardBar, 'hard_bar', 2.0, 2.5, 0.8, 0.4, hLvl, 'box');
            generateLayer(numCrystal, 'crystal', 1.3, 1.8, 0.6, 0.4, m1Lvl, 'sphere');
            generateLayer(numStringy, 'stringy', 0.9, 1.3, 0.5, 0.2, m2Lvl, 'sphere');
            generateLayer(numDust, 'dust', 0.5, 0.9, 0.3, 0.2, m2Lvl, 'sphere');
            generateLayer(numFluff, 'fluff', 0.2, 0.6, 0.4, 0.2, fLvl, 'sphere');
            break;
        case 1: // Geode (Hard shell, soft inside)
            generateLayer(numHardBar, 'hard_bar', 3.5, 4.5, 1.0, 0.4, hLvl, 'sphere');
            generateLayer(numCrystal, 'crystal', 2.5, 3.5, 0.8, 0.4, m1Lvl, 'sphere');
            generateLayer(numPuffy, 'puffy', 1.8, 2.5, 1.2, 0.6, eLvl, 'sphere');
            generateLayer(numStringy, 'stringy', 1.0, 1.8, 0.6, 0.2, m2Lvl, 'sphere');
            generateLayer(numDust, 'dust', 0.5, 1.0, 0.4, 0.2, m2Lvl, 'sphere');
            generateLayer(numFluff, 'fluff', 0.2, 0.6, 0.4, 0.2, fLvl, 'sphere');
            break;
        case 2: // Stringy Box (Box outside, crystals inside)
            generateLayer(numStringy, 'stringy', 3.0, 4.0, 1.0, 0.3, eLvl, 'box');
            generateLayer(numDust, 'dust', 2.5, 3.2, 0.5, 0.3, m1Lvl, 'box');
            generateLayer(numHardBar, 'hard_bar', 1.8, 2.5, 0.8, 0.4, hLvl, 'box');
            generateLayer(numPuffy, 'puffy', 1.2, 1.8, 1.0, 0.4, eLvl, 'sphere');
            generateLayer(numCrystal, 'crystal', 0.7, 1.2, 0.6, 0.4, m2Lvl, 'sphere');
            generateLayer(numFluff, 'fluff', 0.2, 0.7, 0.4, 0.2, fLvl, 'sphere');
            break;
        case 3: // Mixed Chaos (Everything mixed in the mid range)
            generateLayer(numPuffy, 'puffy', 1.0, 4.0, 1.2, 0.6, eLvl, 'sphere');
            generateLayer(numHardBar, 'hard_bar', 1.0, 3.5, 0.8, 0.4, hLvl, 'sphere');
            generateLayer(numCrystal, 'crystal', 0.8, 3.2, 0.6, 0.4, m1Lvl, 'sphere');
            generateLayer(numStringy, 'stringy', 0.8, 3.8, 0.5, 0.2, m2Lvl, 'sphere');
            generateLayer(numDust, 'dust', 0.5, 2.5, 0.3, 0.2, m2Lvl, 'sphere');
            generateLayer(numFluff, 'fluff', 0.2, 2.0, 0.4, 0.2, fLvl, 'sphere');
            break;
        case 4: // Crystal Core (Soft outside, extreme crystals inside)
            generateLayer(numDust, 'dust', 3.5, 4.5, 0.8, 0.3, m2Lvl, 'sphere');
            generateLayer(numPuffy, 'puffy', 2.5, 3.5, 1.2, 0.6, eLvl, 'sphere');
            generateLayer(numFluff, 'fluff', 1.8, 2.5, 0.6, 0.3, fLvl, 'sphere');
            generateLayer(numStringy, 'stringy', 1.2, 1.8, 0.5, 0.2, m2Lvl, 'sphere');
            generateLayer(numHardBar, 'hard_bar', 0.8, 1.2, 0.6, 0.3, hLvl, 'box');
            generateLayer(numCrystal, 'crystal', 0.2, 0.8, 0.8, 0.4, hLvl, 'box'); // Core crystals
            break;
    }
    
    // Pick 1 single item based on shop rarity
    const filtered = ITEMS_DB.filter((i) => i.rarity === rarity);
    const refItem = filtered[Math.floor(Math.random() * filtered.length)];
    this.targetItemInstance = {
        ...refItem,
        id: `item_${seed || Date.now()}_${Math.random()}`,
    };
    Math.random = originalRandom;
  }

  applyDamage(
    hitPos: THREE.Vector3,
    tool: ToolType,
    upgrades: Record<ToolType, number>,
  ): { destroyedClouds: CloudNode[], targetsHit: number } {
    const level = upgrades[tool] || 1;
    const destroyedClouds: CloudNode[] = [];
    
    // Base parameters per tool
    let radius = 1.0;
    let maxTargets = 1;
    let destroyThreshold = 0; // If cloud level <= this, destroy it immediately

    switch (tool) {
      case "duster":
        radius = 0.8 + level * 0.2;
        maxTargets = 10 + level * 3;
        break;
      case "brush":
        radius = 0.5 + level * 0.15;
        maxTargets = 5 + level * 1;
        destroyThreshold = 1 + Math.floor(level / 3);
        break;
      case "blower":
        radius = 1.2 + level * 0.3;
        maxTargets = 999; 
        destroyThreshold = 1 + Math.floor(level / 2);
        break;
      case "cutter":
        radius = 0.4 + level * 0.1;
        maxTargets = 2 + Math.floor(level / 2);
        break;
      case "hammer":
        radius = 0.8 + level * 0.2;
        maxTargets = 4 + level * 1;
        break;
      case "vacuum":
        radius = 1.5 + level * 0.4;
        maxTargets = 8 + level * 3;
        break;
    }

    const cloudsInRange = [];
    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i];
      if (cloud.level > 0) {
        const dist = hitPos.distanceTo(cloud.position);
        if (dist <= radius) {
          cloudsInRange.push({ cloud, dist });
        }
      }
    }

    // Sort by distance (closest first)
    cloudsInRange.sort((a, b) => a.dist - b.dist);

    let targetsHit = 0;
    for (const { cloud, dist } of cloudsInRange) {
      if (targetsHit >= maxTargets) break;
      
      let dmg = 0;
      if (cloud.type === "fluff" && tool === "duster") dmg = 2 + level;
      else if (cloud.type === "stringy" && tool === "brush") dmg = 2 + level;
      else if (cloud.type === "puffy" && tool === "blower") dmg = 2 + level;
      else if (cloud.type === "crystal" && tool === "cutter") dmg = 2 + level;
      else if (cloud.type === "hard_bar" && tool === "hammer") dmg = 3 + level;
      else if (cloud.type === "dust" && tool === "vacuum") dmg = 2 + level;
      else dmg = 0; // ZERO damage for incorrect tool

      // Apply destroy threshold ONLY if the tool is somewhat effective (removes instant destruction for wrong tool)
      if (dmg > 0) {
        const preLevel = cloud.level;
        const preType = cloud.type;
        
        if (cloud.level <= destroyThreshold) {
            cloud.level = 0;
        } else {
            cloud.level = Math.max(0, cloud.level - dmg);
        }

        if (preLevel > 0 && cloud.level === 0) {
            // Sequence mechanic: Breaking hard objects reveals softer remnants
            if (cloud.type === "hard_bar") {
                cloud.type = "dust";
                cloud.level = 1; // Hammering rock leaves soft dust, requires vacuum
                cloud.baseScale = Math.max(0.32, cloud.baseScale * 0.55);
                cloud.id = cloud.id + "_remnant_dust"; // Force React to remount for geometry change
            } else if (cloud.type === "crystal") {
                cloud.type = "stringy";
                cloud.level = 1; // Cutting crystal leaves cloud silk, requires brush
                cloud.baseScale = Math.max(0.42, cloud.baseScale * 0.75);
                cloud.id = cloud.id + "_remnant_stringy";
            } else if (cloud.type === "puffy") {
                cloud.type = "fluff";
                cloud.level = 1; // Blowing a puffy cloud scatters fluff, requires duster
                cloud.baseScale = Math.max(0.36, cloud.baseScale * 0.5);
                cloud.id = cloud.id + "_remnant_fluff";
            } else {
                destroyedClouds.push(cloud);
            }
        }
        
        // Count as hit only if we actually reduced its level or changed its type
        if (preLevel > cloud.level || preType !== cloud.type) {
            targetsHit++;
        }
      }
    }

    return { destroyedClouds, targetsHit };
  }

  isFullyCleared(): boolean {
    return this.clouds.every((c) => c.level === 0);
  }
}
