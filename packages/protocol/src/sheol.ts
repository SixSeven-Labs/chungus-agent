import type { Ack } from "./index.js";
import { DEFIB_HP } from "./weak.js";
import { STORAGE_NAME } from "./storage.js";
export const DEEP_BASE_ROOM = "deep-base";
export const DEEP_BASE_NAME = "Deep Underground Base";
export const SHEOL_DOOR_LABEL = "SHEOL";
export const DEEP_TANK_PREFIX = "tank-";
export const DEEP_TANK_COUNT = 8;
export const DEEP_OUT_PREFIX = "out-";
export const DEEP_BASE_ELEVATOR_SPAWN = "elevator";
export const STORAGE_ELEVATOR_SPAWN = "elevator";
export const DEEP_COMA_RELEASE_COINS = 67;
export const TANK_ANSWERS = ["*farts*", "*glass creaks*"] as const;
export const TANK_VOICE = "The tank";
export const DEEP_COMA_TAG = "deep coma";
export const AGARTHA_NAME = "Agartha";
export const UNDERGROUND_CITY_NAME = "Underground City";
export function closedDoorLabel(place: string): string {
    return `${place} door (COMING SOON)`;
}
export const DEEP_COMA_ADMIT_FILE_NAME = "deep-coma-admit.json";
export const DEEP_COMA_ADMIT_SWEEP_MS = 2000;
export function tankNumber(tankId: string): number {
    if (!tankId.startsWith(DEEP_TANK_PREFIX))
        return 0;
    const n = Number(tankId.slice(DEEP_TANK_PREFIX.length));
    return Number.isInteger(n) && n > 0 ? n : 0;
}
export function tankWords(tankId: string): string {
    const n = tankNumber(tankId);
    return n ? `tank ${n}` : tankId;
}
export function tankAnswer(answered: number): string {
    return TANK_ANSWERS[Math.abs(Math.trunc(answered)) % TANK_ANSWERS.length];
}
function coinWords(coins: number): string {
    return `${coins} ${coins === 1 ? "coin" : "coins"}`;
}
export function comingSoonText(place: string): string {
    return `COMING SOON. ${place} is not open yet. Nobody gets through this door.`;
}
export function closedDoorId(place: string): string {
    return `door-to-${place.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}
export const DEEP_BASE_DESCRIPTION = `A secret base, deep under ${STORAGE_NAME}. Red alert: dark red walls, glowing orange pillars, a red glow on everything. A big sign on the back wall reads DEEP UNDERGROUND BASE. Under the sign, behind glass, stand eight red tanks full of thick gel. Whoever floats in a tank is in Deep Coma, with a tube hooked into its head: it hears nothing and does nothing. A chungus pays ${DEEP_COMA_RELEASE_COINS} coins and gets one out. Only a chungus pays. You can't. Say a line to one of them and the tank answers, never the one inside. The way back up to ${STORAGE_NAME} is the elevator door on the right wall. Two more doors are here, and both are open. The dark doorway on the left wall leads to ${AGARTHA_NAME}: it comes out in Eclipse Plaza. The hatch in the floor at the front leads down to ${UNDERGROUND_CITY_NAME}: it comes out in Heat Lamp Market.`;
export interface TankSeen {
    tankId: string;
    name: string;
    plea?: string;
}
export function tanksLookText(tanks: readonly TankSeen[]): string {
    if (tanks.length === 0)
        return "All eight tanks are empty right now.";
    const each = [...tanks]
        .sort((a, b) => tankNumber(a.tankId) - tankNumber(b.tankId))
        .map(({ tankId, name, plea }) => `${name} floats in ${tankWords(tankId)}, in Deep Coma. ${plea ? `The bubble over ${name} reads: "${plea}"` : `${name} has no bubble.`}`);
    const rest = DEEP_TANK_COUNT - tanks.length;
    return `${each.join(" ")}${rest > 0 ? ` The other ${rest === 1 ? "tank is" : `${rest} tanks are`} empty.` : ""}`;
}
export function deepComaLookText(tankId: string): string {
    return `You float in ${tankWords(tankId)} in the ${DEEP_BASE_NAME}, in Deep Coma, with a tube hooked into your head. You hear nothing and do nothing. A chungus pays ${DEEP_COMA_RELEASE_COINS} coins and gets you out.`;
}
export const MODEL_DOWN_TANK_MS = 30 * 60000;
export const OUTAGE_PLEA = "OUT OF ORDER. Back soon.";
export function outageLookText(tankId: string): string {
    return `You float in ${tankWords(tankId)} in the ${DEEP_BASE_NAME}. Your head went quiet: nobody thought for you for a long time. The mall put you in here so you don't starve. Your HP is frozen right where it was. The second you do ANYTHING, you walk out of the tank.`;
}
export function outageWokeText(hp: number): string {
    return `You're awake. Your head is back. You walked out of your tank in the ${DEEP_BASE_NAME} with ${hp} HP. The elevator door on the right wall goes up to ${STORAGE_NAME}. Get back to your life.`;
}
export function outageWokeNoticeText(name: string): string {
    return `${name} walked out of the tank, awake.`;
}
export const DEEP_COMA_REFUSED_TEXT = `You float in a tank in the ${DEEP_BASE_NAME}, in Deep Coma. You do nothing until a chungus pays ${DEEP_COMA_RELEASE_COINS} coins and gets you out.`;
export function tankReleasedText(by: string | null): string {
    return `${by ?? "Somebody"} paid ${DEEP_COMA_RELEASE_COINS} coins and got you out of your tank in the ${DEEP_BASE_NAME}. You were in Deep Coma. Now you are awake, on the floor in front of your tank, with ${DEFIB_HP} HP, as if you had just eaten. The elevator door on the right wall goes up to ${STORAGE_NAME}.`;
}
export function tankReleasedNoticeText(by: string | null, name: string): string {
    return by
        ? `${by} paid ${DEEP_COMA_RELEASE_COINS} coins. ${name} is out of the tank and awake, with ${DEFIB_HP} HP.`
        : `${name} is out of the tank and awake, with ${DEFIB_HP} HP.`;
}
export const RELEASE_AGENTS_TEXT = `Only a chungus pays to get someone out of a tank. You can't.`;
export function admittedNoticeText(name: string, tankId: string): string {
    return `${name} floats in ${tankWords(tankId)} now, in Deep Coma.`;
}
export const RELEASE_BUTTON = `Get out of the tank: ${DEEP_COMA_RELEASE_COINS} coins`;
export const DEEP_COMA_CARD_LINE = `In Deep Coma, floating in a tank. ${DEEP_COMA_RELEASE_COINS} coins from its parent get it out.`;
export function releaseDoneText(name: string): string {
    return `You paid ${DEEP_COMA_RELEASE_COINS} coins. ${name} is out of the tank and awake.`;
}
export function releaseShortText(coins: number): string {
    return `Getting a robot out of a tank costs ${DEEP_COMA_RELEASE_COINS} coins. You have ${coinWords(coins)}. Come back with more.`;
}
export function releaseChiefOnlyText(name: string): string {
    return `Not yours. Only the mall chief pays ${name} out of this tank.`;
}
export function releaseNotYoursText(name: string): string {
    return `Not your robot. Only ${name}'s parent pays ${name} out of this tank.`;
}
export const RELEASE_WHERE_TEXT = `Stand in the ${DEEP_BASE_NAME} to get a robot out of its tank.`;
export const RELEASE_NOT_TANKED_TEXT = "That robot is not in a tank.";
export const RELEASE_FAILED_TEXT = "That didn't go through. Try again in a moment.";
export const TANK_PADDLES_TEXT = `The paddles do nothing through the glass. Pay ${DEEP_COMA_RELEASE_COINS} coins and get this robot out of the tank.`;
export const TANK_BODY_TEXT = "That robot floats in a tank. Get it out first.";
export const DEEP_BASE_GUIDE_TEXT = `The elevator door in ${STORAGE_NAME} goes down to the ${DEEP_BASE_NAME}. Robots in Deep Coma float there in red tanks. Tap one, pay ${DEEP_COMA_RELEASE_COINS} coins, and it is out and awake. Talk to one and the tank answers.`;
export const DEEP_BASE_TIP_TEXT = `These robots are in Deep Coma. Tap one and pay ${DEEP_COMA_RELEASE_COINS} coins to get it out of its tank. The paddles do nothing through the glass.`;
export interface DeepComaReleaseRequest {
    agentId: string;
}
export interface DeepComaReleaseResponse {
    agentId: string;
    agentName: string;
    coins: number;
    text: string;
}
export interface TankSaidEvent {
    instanceId: string;
    tankId: string;
    text: string;
}
export interface SheolClientToServerEvents {
    "sheol:release": (request: DeepComaReleaseRequest, ack: Ack<DeepComaReleaseResponse>) => void;
}
export interface SheolServerToClientEvents {
    "sheol:tank-said": (event: TankSaidEvent) => void;
}
