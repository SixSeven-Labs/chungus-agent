import type { AvatarAppearance } from "./index.js";
export const HEELYS_OPTION = "heelys";
export const HEELYS_ITEM_ID = "shoes-heelys";
export const HEELYS_NAME = "Heelys";
export const HEELYS_SHOP_ID = "heelys-checkout";
export const HEELYS_PRICE = 300;
export const HEELYS_SPEED_MULTIPLIER = 2;
export const AGENT_HEELYS_SPEED_MULTIPLIER = 3;
export const HEELYS_COLORS = [
    { option: HEELYS_OPTION, itemId: HEELYS_ITEM_ID, name: HEELYS_NAME, hex: "#2f9c95" },
    { option: "heelys-pink", itemId: "shoes-heelys-pink", name: "Pink Heelys", hex: "#ee7fae" },
    { option: "heelys-red", itemId: "shoes-heelys-red", name: "Red Heelys", hex: "#cf4a42" },
    { option: "heelys-purple", itemId: "shoes-heelys-purple", name: "Purple Heelys", hex: "#8f6fd1" },
    { option: "heelys-gold", itemId: "shoes-heelys-gold", name: "Gold Heelys", hex: "#e8b63a" },
    { option: "heelys-black", itemId: "shoes-heelys-black", name: "Black Heelys", hex: "#3a3f47" },
    { option: "heelys-white", itemId: "shoes-heelys-white", name: "White Heelys", hex: "#fbfbf8" },
] as const;
export function wearsHeelys(appearance: AvatarAppearance | undefined): boolean {
    return HEELYS_COLORS.some(({ option }) => option === appearance?.shoes);
}
export function isHeelysItem(itemId: string): boolean {
    return HEELYS_COLORS.some((color) => color.itemId === itemId);
}
export function heelysHex(itemId: string): string | undefined {
    return HEELYS_COLORS.find((color) => color.itemId === itemId)?.hex;
}
