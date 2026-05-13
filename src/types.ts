export interface InventoryItem {
  id: string;
  itemRefId: string;
  name: string;
  desc: string;
  value: number;
  rarity: "common" | "rare" | "legendary";
}

export type DiggingTool =
  | "duster"
  | "brush"
  | "blower"
  | "vacuum"
  | "cutter"
  | "hammer";

export interface PlayerStats {
  coins: number;
  inventory: InventoryItem[];
  toolUpgrades: Record<DiggingTool, number>;
  mapLevel: number;
  totalCleared: number;
  collection: string[]; // List of unique item names discovered
  exhibitedItems: string[]; // List of legendary item names in exhibition
  achievements: string[];
  totalCoinsEarned: number;
}
