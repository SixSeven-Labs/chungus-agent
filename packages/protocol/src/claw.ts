import { registerCollectibles, type Inventory } from "./catalog.js";
export const CLAW_LOCATION_ID = "retro-arcade";
export const CLAW_GRAB_PRICE = 25;
export type ClawRarity = "common" | "uncommon" | "rare" | "jackpot";
export const CLAW_ODDS: Readonly<Record<ClawRarity | "miss", number>> = {
    miss: 365,
    common: 490,
    uncommon: 100,
    rare: 40,
    jackpot: 5,
};
export interface ClawPrize {
    id: string;
    name: string;
    rarity: ClawRarity;
    radius: number;
    inPile: number;
    color: string;
}
export const CLAW_PRIZES: readonly ClawPrize[] = [
    { id: "star", name: "Star plush", rarity: "common", radius: 40, inPile: 3, color: "#f4c542" },
    { id: "ball-teal", name: "Striped ball (teal)", rarity: "common", radius: 36, inPile: 3, color: "#3fa796" },
    { id: "ball-coral", name: "Striped ball (coral)", rarity: "common", radius: 36, inPile: 3, color: "#e8735a" },
    { id: "duck", name: "Rubber duck", rarity: "common", radius: 36, inPile: 2, color: "#f7dc5c" },
    { id: "heart", name: "Heart plush", rarity: "common", radius: 36, inPile: 2, color: "#e2557a" },
    { id: "donut", name: "Donut plush", rarity: "common", radius: 36, inPile: 2, color: "#d99a5b" },
    { id: "dice", name: "Dice", rarity: "common", radius: 30, inPile: 2, color: "#f5e8ce" },
    { id: "frog", name: "Frog plush", rarity: "uncommon", radius: 40, inPile: 1, color: "#6fbf5f" },
    { id: "bear", name: "Bear plush", rarity: "uncommon", radius: 42, inPile: 1, color: "#a9764b" },
    { id: "bunny", name: "Bunny plush", rarity: "uncommon", radius: 42, inPile: 1, color: "#e7cfe0" },
    { id: "robot", name: "Robot toy", rarity: "rare", radius: 40, inPile: 1, color: "#8fa3b5" },
    { id: "rainbow-star", name: "Rainbow star", rarity: "rare", radius: 42, inPile: 1, color: "#b57be8" },
    { id: "golden-chungus", name: "Golden chungus plush", rarity: "jackpot", radius: 46, inPile: 1, color: "#ffc61a" },
];
export function clawPrizeItemId(prizeId: string): string {
    return `prize-${prizeId}`;
}
registerCollectibles(CLAW_PRIZES.map((prize) => ({ id: clawPrizeItemId(prize.id), name: prize.name, kind: "collectible" })));
export function clawPrize(prizeId: unknown): ClawPrize | undefined {
    return CLAW_PRIZES.find((prize) => prize.id === prizeId);
}
export function clawPrizeByItemId(itemId: unknown): ClawPrize | undefined {
    return CLAW_PRIZES.find((prize) => clawPrizeItemId(prize.id) === itemId);
}
export interface ClawGrabRequest {
    instanceId: string;
    grabId: string;
    aim?: number;
}
export interface ClawGrabResponse {
    changed?: import("./casino.js").ChungletChange;
    skill?: import("./clawPile.js").ClawSkillResult;
    prizeId: string | null;
    inventory: Inventory;
    replayed: boolean;
}
