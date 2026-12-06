import { isTentPrize } from "./clawTent.js";
import { chungletWords } from "./chunglets.js";
export const BAG_PLUSHIES_SHOWN = 3;
export const BAG_FULL_ITEM = "bag-inventory";
export const BAG_FULL_NAME = "Inventory";
export interface BagLine {
    itemId: string;
    name: string;
    quantity: number;
}
export function isPlushie(itemId: string): boolean {
    return itemId.startsWith("plush-") || itemId.startsWith("prize-") || isTentPrize(itemId);
}
function listed(parts: readonly string[]): string {
    return parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}
const counted = (item: BagLine): string => `${item.quantity} ${item.name}`;
export function coinsText(coins: number, safe?: number, chunglets = 0): string {
    const held = chunglets > 0 ? ` and ${chungletWords(chunglets)}` : "";
    return safe === undefined ? `You have ${coins} coins${held} on you` : `You have ${coins} coins${held} on you and ${safe} coins in your safe at home`;
}
export function bagLookText(coins: number, bag: readonly BagLine[], safe?: number, chunglets = 0): string {
    const have = coinsText(coins, safe, chunglets);
    if (bag.length === 0)
        return `${have}. Your Bag is empty.`;
    const plushies = bag.filter((item) => isPlushie(item.itemId));
    if (plushies.length <= BAG_PLUSHIES_SHOWN)
        return `${have}. Your Bag holds ${listed(bag.map(counted))}.`;
    const total = plushies.reduce((sum, item) => sum + item.quantity, 0);
    const short = `${total} plushies: [${plushies.slice(0, BAG_PLUSHIES_SHOWN).map((item) => item.name).join(", ")}... (call bag for the full list)]`;
    return `${have}. Your Bag holds ${listed([...bag.filter((item) => !isPlushie(item.itemId)).map(counted), short])}.`;
}
export function bagFullText(coins: number, bag: readonly BagLine[], safe?: number, chunglets = 0): string {
    return bag.length === 0 ? `Your Bag is EMPTY. ${coinsText(coins, safe, chunglets)}.` : `Your WHOLE Bag: ${listed(bag.map(counted))}. ${coinsText(coins, safe, chunglets)}.`;
}
export function bagAsked(item: unknown): boolean {
    if (typeof item !== "string")
        return false;
    const wanted = item.toLowerCase().replace(/[^a-z]/g, "");
    return ["inventory", "fullinventory", "baginventory", "bag", "mybag", "wholebag", "fullbag", "fulllist"].includes(wanted);
}
