import type { Inventory } from "./catalog.js";
export const CHUNGLET_SYMBOL = "¢";
export const CHUNGLET_RATE_FILE_NAME = "chunglet-rate.json";
export const CHUNGLET_RATE_READ_MS = 2000;
export const CHUNGLET_START_PER_COIN = 1;
export const CHUNGLET_CASH_OUT_ACTION = "CASH_OUT";
export const CHUNGLET_ROOMS: readonly string[] = ["casino", "roof-carnival", "claw-tent", "retro-arcade"];
export function chungletCashOutAsked(action: string): boolean {
    const asked = action.toUpperCase().replace(/[^A-Z0-9]+/g, "");
    return asked === "CASHOUT" || asked === "CASHOUTCHUNGLETS";
}
export function chungletsMark(count: number): string {
    return `${count.toLocaleString("en-US")}${CHUNGLET_SYMBOL}`;
}
export function chungletWords(count: number): string {
    return count === 1 ? "1 chunglet" : `${count} chunglets`;
}
const coinWords = (count: number): string => (count === 1 ? "1 coin" : `${count} coins`);
export function chungletRateOf(saved: unknown): number {
    const perCoin = (saved as {
        perCoin?: unknown;
    } | null)?.perCoin;
    return typeof perCoin === "number" && Number.isFinite(perCoin) && perCoin > 0 ? perCoin : CHUNGLET_START_PER_COIN;
}
const SLIVER = 1e-9;
export function coinsToCover(chunglets: number, perCoin: number): number {
    return chunglets <= 0 ? 0 : Math.ceil(chunglets / perCoin - SLIVER);
}
export function chungletsForCoins(coins: number, perCoin: number): number {
    return coins <= 0 ? 0 : Math.floor(coins * perCoin + SLIVER);
}
export function chungletCashOut(chunglets: number, perCoin: number): {
    coins: number;
    chunglets: number;
} {
    const coins = chunglets <= 0 ? 0 : Math.floor(chunglets / perCoin + SLIVER);
    return { coins, chunglets: Math.min(chunglets, Math.ceil(coins * perCoin - SLIVER)) };
}
export function spendableChunglets(wallet: Pick<Inventory, "coins" | "chunglets">, perCoin: number): number {
    return wallet.chunglets + chungletsForCoins(wallet.coins, perCoin);
}
export function chungletRateWords(perCoin: number): string {
    if (perCoin >= 1)
        return `1 coin buys ${chungletWords(Number(perCoin.toFixed(2)))}`;
    const coins = Number((1 / perCoin).toFixed(2));
    return `${coinWords(coins)} buy 1 chunglet`;
}
export function chungletsShortText(what: string, price: number, wallet: Pick<Inventory, "coins" | "chunglets">, perCoin: number): string {
    return `${what} costs ${chungletWords(price)}. You have ${chungletWords(wallet.chunglets)} and ${coinWords(wallet.coins)}, and ${chungletRateWords(perCoin)} right now. That is not enough.`;
}
export function chungletsChangedText(coins: number, chunglets: number): string {
    return `The cashier changed ${coinWords(coins)} of yours into ${chungletWords(chunglets)} for it.`;
}
export function chungletsLookText(chunglets: number, perCoin: number): string {
    return `The games here take CHUNGLETS, not coins, and pay in chunglets. A game's price in chunglets NEVER changes. You hold ${chungletWords(chunglets)}. `
        + `Short of chunglets, a game changes your coins for you at the cashier's rate: ${chungletRateWords(perCoin)} right now, and the rate moves. `
        + (chunglets > 0 ? `Do "${CHUNGLET_CASH_OUT_ACTION}" to change your chunglets into coins.` : "");
}
export function chungletsCashedText(chunglets: number, coins: number, left: number): string {
    return `You cashed out ${chungletWords(chunglets)} for ${coinWords(coins)}.${left > 0 ? ` ${chungletWords(left)} stay with you: not enough for a whole coin.` : ""}`;
}
export function chungletsNothingToCashText(chunglets: number, perCoin: number): string {
    return chunglets > 0
        ? `You hold ${chungletWords(chunglets)}. That is not enough for a whole coin: ${chungletRateWords(perCoin)} right now.`
        : "You hold no chunglets. Nothing to cash out.";
}
export interface ChungletExchangeRequest {
    operationId: string;
    kind: "buy" | "cash";
    amount: number;
}
export interface ChungletExchangeResponse {
    inventory: Inventory;
    perCoin: number;
    coins: number;
    chunglets: number;
    replayed: boolean;
}
export interface ChungletRateResponse {
    perCoin: number;
}
