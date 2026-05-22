// types.ts

export interface GroceryItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  unit: string;
  bought: boolean;
  image?: string; // base64 or high-tech placeholder asset name
  category: string;
  store: string;
  dateAdded: string;
  calories?: string;
  aiNote?: string;
  favorite?: boolean;
}

export interface StoreCompareResult {
  store: string;
  item: string;
  price: number;
  discount: string;
  available: boolean;
  tag: "Cheapest" | "Organic" | "Standard" | "Match";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  isOffline?: boolean;
}

export interface AvatarConfig {
  id: string;
  name: string;
  gender: "female" | "male" | "cyber";
  voice: string; // prebuilt voiceName e.g. "Kore", "Zephyr"
  imageType: "3d-hologram" | "cyberpunk-ai" | "custom";
  customImage?: string; // base64 custom uploaded avatar
  neonColor: string; // e.g., "#00f0ff" (neon blue), "#d600ff" (neon purple)
  accentGlow: string; // Tailwind class like shadow-[0_0_20px_#00f0ff]
  greeting: string;
}

export interface ScanResult {
  name: string;
  brand: string;
  price: number;
  calories: string;
  confidence: string;
  aiAnalysis: string;
}

export interface UserProfile {
  name: string;
  rank: string;
  score2035: number; // Eco-smart points
  carbonSavedKg: number;
  streakDays: number;
  budgetLimit: number;
  preferredStore: string;
}
