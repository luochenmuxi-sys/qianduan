import { PlayerStats } from "../types";

export interface Achievement {
  id: string;
  name: string;
  description: string;
  rewardCoins: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first_dig",
    name: "新手挖洞人",
    description: "清理第一个云团",
    rewardCoins: 500,
  },
  {
    id: "cleared_5",
    name: "熟练技工",
    description: "累计清理5个云团",
    rewardCoins: 1000,
  },
  {
    id: "cleared_10",
    name: "挖掘大师",
    description: "累计清理10个云团",
    rewardCoins: 3000,
  },
  {
    id: "collector_5",
    name: "初级收藏家",
    description: "收集5种不同的珍宝",
    rewardCoins: 1500,
  },
  {
    id: "collector_15",
    name: "博学鉴赏家",
    description: "收集15种不同的珍宝",
    rewardCoins: 5000,
  },
  {
    id: "rich_10000",
    name: "小有积蓄",
    description: "累计赚取10000金币",
    rewardCoins: 2000,
  },
  {
    id: "rich_50000",
    name: "腰缠万贯",
    description: "累计赚取50000金币",
    rewardCoins: 10000,
  },
  {
    id: "upgrade_max",
    name: "神兵利器",
    description: "将任意一个工具升到5级",
    rewardCoins: 2000,
  },
];

export function checkAchievements(stats: PlayerStats, totalCoinsEarned: number): string[] {
  const newUnlocks: string[] = [];
  const currentUnlocks = new Set(stats.achievements || []);

  const check = (id: string, condition: boolean) => {
    if (condition && !currentUnlocks.has(id)) {
      newUnlocks.push(id);
    }
  };

  check("first_dig", stats.totalCleared >= 1);
  check("cleared_5", stats.totalCleared >= 5);
  check("cleared_10", stats.totalCleared >= 10);
  check("collector_5", (stats.collection?.length || 0) >= 5);
  check("collector_15", (stats.collection?.length || 0) >= 15);
  check("rich_10000", totalCoinsEarned >= 10000);
  check("rich_50000", totalCoinsEarned >= 50000);

  const hasMaxTool = Object.values(stats.toolUpgrades).some((lvl) => lvl >= 5);
  check("upgrade_max", hasMaxTool);

  return newUnlocks;
}
