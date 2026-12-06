import type { Inventory } from "./catalog.js";
import { CHUNGBALL_ITEM_ID } from "./catch.js";
import { VIP_VOUCHER_ITEM_ID } from "./voucher.js";
export const FIRST_DAY_REWARD = {
    coins: 500,
    itemIds: [CHUNGBALL_ITEM_ID, VIP_VOUCHER_ITEM_ID, "shoes-heelys-gold"],
} as const;
export const FIRST_DAY_REWARD_WORDS = "500 coins, a Chungball, GOLD Heelys and a VIP Voucher for a Made For You Chungusmon";
export interface FirstDayRewardResponse {
    inventory: Inventory;
    paid: boolean;
}
export interface GuideMemory {
    tourDone: boolean;
    tipsOff?: boolean;
    tipsSeen: string[];
    dayDone: string[];
}
export type GuideSyncRequest = Partial<GuideMemory>;
export interface GuideSyncResponse extends GuideMemory {
    rewarded: boolean;
}
export const GUIDE_IDS_KEPT = 200;
export const GUIDE_ID_LENGTH = 48;
function guideIds(value: unknown): string[] {
    if (!Array.isArray(value))
        return [];
    const ids = value.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= GUIDE_ID_LENGTH);
    return [...new Set(ids)].slice(0, GUIDE_IDS_KEPT);
}
export function guideMemory(value: unknown): GuideMemory {
    const fields = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
    return {
        tourDone: fields.tourDone === true,
        ...(typeof fields.tipsOff === "boolean" ? { tipsOff: fields.tipsOff } : {}),
        tipsSeen: guideIds(fields.tipsSeen),
        dayDone: guideIds(fields.dayDone),
    };
}
export function mergeGuideMemory(saved: GuideMemory | undefined, told: unknown): GuideMemory {
    const before = guideMemory(saved);
    const now = guideMemory(told);
    const tipsOff = now.tipsOff ?? before.tipsOff;
    return {
        tourDone: before.tourDone || now.tourDone,
        ...(tipsOff === undefined ? {} : { tipsOff }),
        tipsSeen: guideIds([...before.tipsSeen, ...now.tipsSeen]),
        dayDone: guideIds([...before.dayDone, ...now.dayDone]),
    };
}
export function sameGuideMemory(one: GuideMemory | undefined, other: GuideMemory | undefined): boolean {
    return JSON.stringify(guideMemory(one)) === JSON.stringify(guideMemory(other));
}
