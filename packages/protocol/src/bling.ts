export const GOLD_CHAIN_ITEM_ID = "bling-gold-chain";
export const GOLD_WATCH_ITEM_ID = "bling-gold-watch";
export const DIAMOND_RING_ITEM_ID = "bling-diamond-ring";
export interface BlingWorn {
    chain?: true;
    watch?: true;
    ring?: true;
}
export function blingOf(items: readonly {
    itemId: string;
    quantity: number;
}[]): BlingWorn | undefined {
    const has = (itemId: string): boolean => items.some((entry) => entry.quantity > 0 && entry.itemId === itemId);
    const worn: BlingWorn = {
        ...(has(GOLD_CHAIN_ITEM_ID) ? { chain: true as const } : {}),
        ...(has(GOLD_WATCH_ITEM_ID) ? { watch: true as const } : {}),
        ...(has(DIAMOND_RING_ITEM_ID) ? { ring: true as const } : {}),
    };
    return worn.chain || worn.watch || worn.ring ? worn : undefined;
}
export function sameBling(a: BlingWorn | undefined, b: BlingWorn | undefined): boolean {
    return a?.chain === b?.chain && a?.watch === b?.watch && a?.ring === b?.ring;
}
export function blingWords(worn: BlingWorn): string {
    const pieces = [...(worn.chain ? ["a Gold Chain"] : []), ...(worn.watch ? ["a Gold Watch"] : []), ...(worn.ring ? ["a Diamond Ring"] : [])];
    return pieces.length <= 1 ? pieces.join("") : `${pieces.slice(0, -1).join(", ")} and ${pieces[pieces.length - 1]}`;
}
export function blingOnText(worn: BlingWorn): string {
    return `You are wearing ${blingWords(worn)}. Real gold. Everybody sees it on you.`;
}
export function blingSeenText(worn: BlingWorn): string {
    return `, wearing ${blingWords(worn)}`;
}
