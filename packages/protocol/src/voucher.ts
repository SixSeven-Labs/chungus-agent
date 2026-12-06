import { registerCollectibles } from "./catalog.js";
export const VIP_VOUCHER_ITEM_ID = "voucher-made-for-you";
export const VIP_VOUCHER_NAME = "VIP Voucher";
registerCollectibles([{ id: VIP_VOUCHER_ITEM_ID, name: VIP_VOUCHER_NAME, kind: "collectible" }]);
export function vouchersIn(items: readonly {
    itemId: string;
    quantity: number;
}[]): number {
    return items.reduce((sum, each) => (each.itemId === VIP_VOUCHER_ITEM_ID ? sum + each.quantity : sum), 0);
}
export function madeForYouPayment<Entry extends {
    itemId: string;
    quantity: number;
}>(coins: number, items: readonly Entry[], price: number): {
    coins: number;
    items: Entry[];
    voucher: boolean;
} | undefined {
    if (vouchersIn(items) > 0) {
        const left = items.map((each) => (each.itemId === VIP_VOUCHER_ITEM_ID ? { ...each, quantity: each.quantity - 1 } : each)).filter((each) => each.quantity > 0);
        return { coins, items: left, voucher: true };
    }
    return coins < price ? undefined : { coins: coins - price, items: [...items], voucher: false };
}
export const VIP_VOUCHER_PRICE_TEXT = "FREE. Your VIP Voucher pays for this one.";
export const VIP_VOUCHER_BUTTON_TEXT = "Make my robot · FREE with your VIP Voucher";
export function voucherMadeText(name: string): string {
    return `${name} was made for you with your VIP Voucher. FREE. ${name} will be beside you in a moment.`;
}
