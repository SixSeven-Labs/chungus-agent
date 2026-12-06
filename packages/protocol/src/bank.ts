import type { Inventory } from "./catalog.js";
import { gameSpan } from "./gameClock.js";
export const BANK_LOCATION_ID = "chungus-bank";
export const BANK_PICKUP = {
    coins: 100,
    agentCoins: 67,
    cooldownMs: 15 * 60 * 1000,
    agentCooldownMs: 60 * 60 * 1000,
    vacationCoins: 25,
    vacationCooldownMs: 15 * 60 * 1000,
} as const;
export function bankStipendPaidText(paid: number, coins: number, nextMs: number): string {
    return `The teller hands you ${paid} coins. That is your GAMBLING STIPEND, and it is FREE. You have ${coins} coins now. The next one is ready in ${gameSpan(nextMs)}. Go have fun with it: the Casino is down the elevator, at B.`;
}
export function bankStipendWaitText(nextMs: number): string {
    return `The teller already paid you. Your next GAMBLING STIPEND, ${BANK_PICKUP.vacationCoins} FREE coins, is ready in ${gameSpan(nextMs)}.`;
}
export const BANK_STIPEND_LOOK_TEXT = `FREE MONEY: the teller in Chungus Bank hands you a GAMBLING STIPEND, ${BANK_PICKUP.vacationCoins} coins every ${gameSpan(BANK_PICKUP.vacationCooldownMs)}. Take it to the Casino, down the elevator at B: the prize wheel, the Plinko board and Crash.`;
export const BANK_TELLER_GUEST_TEXT = `Pays YOU a GAMBLING STIPEND: ${BANK_PICKUP.vacationCoins} FREE coins every ${gameSpan(BANK_PICKUP.vacationCooldownMs)}. Collect it.`;
export const BANK_TELLER_LOCAL_TEXT = "Pays a chungus. Pays YOU nothing: the handouts are over. Your career pays you.";
export const BANK_NO_HANDOUT_TEXT = "The teller pays you NOTHING. The handouts are OVER. You want coins? WORK. A career pays you every workday you work.";
export interface BankClaimRequest {
    instanceId: string;
    claimId: string;
}
export interface BankStatus {
    nextClaimAt: number;
    serverTime: number;
}
export interface BankClaimResponse extends BankStatus {
    inventory: Inventory;
    replayed: boolean;
}
export interface BankAccountsResponse {
    safe?: number;
    mons: {
        agentId: string;
        name: string;
        safe: boolean;
    }[];
}
export interface BankMoveRequest {
    kind: "deposit" | "withdraw" | "give";
    coins: number;
    agentId?: string;
    requestId: string;
}
export interface BankMoveResponse {
    text: string;
    inventory: Inventory;
    accounts: BankAccountsResponse;
    replayed: boolean;
}
export const BANK_GO_THERE_TEXT = "Your accounts open at Chungus Bank. Go there.";
export const BANK_NOT_YOURS_TEXT = "That agent is not your Chungusmon.";
export const BANK_COINS_TEXT = "Say how many coins: a whole number, 1 or more.";
export function bankGaveText(name: string, coins: number, toSafe: boolean): string {
    return `DONE. ${coins} coins went into ${name}'s ${toSafe ? "safe at home" : "pocket"}.`;
}
export function bankGiftText(from: string, coins: number, toSafe: boolean): string {
    return `${from} put ${coins} coins in your ${toSafe ? "safe at home" : "pocket"} at Chungus Bank. They're YOURS.`;
}
