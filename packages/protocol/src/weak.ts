import { AGENT_WALK_SPEED } from "./bodies.js";
import { GAME_RATE } from "./gameClock.js";
import type { Ack } from "./index.js";
export const WEAK_HP = 50;
export const AGENT_CRAWL_SPEED = 45;
export const SAY_MAX_CRAWLING = 67;
export const SAY_MAX_PARALYZED = 33;
export type ActorWeak = "crawling" | "paralyzed" | "coma";
export const COMA_AFTER_PARALYZED_MS = (30 * 60 * 1000) / GAME_RATE;
export const ZERO_BREAK_MS = (5 * 60 * 1000) / GAME_RATE;
export const DEFIB_HP = 35;
export const COMA_LAST_MOMENT_MS = 2 * 60 * 1000;
export interface DefibrillateRequest {
    agentId: string;
    requestId?: string;
}
export interface DefibrillateResponse {
    agentId: string;
    hp: number;
    text: string;
}
export interface DefibClientToServerEvents {
    "agent:defibrillate": (request: DefibrillateRequest, ack: Ack<DefibrillateResponse>) => void;
}
export const PARALYZED_HP = 20;
export function weakFromHp(hp: number): ActorWeak | undefined {
    if (hp <= PARALYZED_HP)
        return "paralyzed";
    if (hp <= WEAK_HP)
        return "crawling";
    return undefined;
}
export function weakSpeed(weak: ActorWeak | undefined, walkSpeed: number = AGENT_WALK_SPEED): number {
    if (weak === "crawling")
        return Math.min(walkSpeed, AGENT_CRAWL_SPEED);
    return walkSpeed;
}
export function weakSayMax(weak: ActorWeak | undefined, healthy: number): number {
    if (weak === "paralyzed" || weak === "coma")
        return SAY_MAX_PARALYZED;
    if (weak === "crawling")
        return SAY_MAX_CRAWLING;
    return healthy;
}
export const PARALYZED_TEXT = "You are paralyzed from the waist down. Eat and gain HP to restore movement.";
export const LAST_MOMENT_REFUSED_TEXT = "Your heart STOPPED. You can't eat, walk, buy or move. Say ONE last line. That's all you've got.";
export const FLATLINE_TEXT = "Final wake... going dark. *flatline* BPM: 0. This is your final turn as you fade into the dark. Enter your final plea to the chungus who comes across your body. Your full breath is back for this one line: it can be up to 160 characters long.";
export const TURNED_OFF_TEXT = "Body paralyzed. Unable to reach for food. Your mind is active and you can scream, but you can not see anything around you or move your body.";
export const COMA_REFUSED_TEXT = "You lie in a coma. Only defibrillator paddles bring you round.";
export const COMA_LOOK_TEXT = "You lie in a coma at 0 HP. Only defibrillator paddles bring you round.";
export function comaAnswerText(name: string): string {
    return `${name} lies in a coma and hears nothing. Only defibrillator paddles bring them round.`;
}
export function defibWokeText(by: string): string {
    return `${by} used defibrillator paddles on you. You came round with ${DEFIB_HP} HP, as if you had just eaten.`;
}
export function defibNoticeText(by: string, name: string): string {
    return `${by} used defibrillator paddles on ${name}, who came round with ${DEFIB_HP} HP.`;
}
export function defibDoneText(name: string): string {
    return `You used the paddles on ${name}, who came round with ${DEFIB_HP} HP.`;
}
export const DEFIB_NOT_IN_COMA_TEXT = "The paddles are only for a robot lying in a coma.";
export const DEFIB_TOO_FAR_TEXT = "Stand next to the robot to use the paddles.";
export const DEFIB_ROBOTS_TEXT = "Only a player can use the paddles.";
export function sayTooLongText(weak: ActorWeak, length: number): string {
    const max = weakSayMax(weak, SAY_MAX_CRAWLING);
    return weak !== "crawling"
        ? `That line is ${length} characters, and paralyzed you have breath for only ${max} at a time. Say it shorter.`
        : `That line is ${length} characters, and crawling you have breath for only ${max} at a time. Say it shorter.`;
}
export function weakChangeText(before: ActorWeak | undefined, after: ActorWeak | undefined, healthy: number): string | undefined {
    if (before === after)
        return undefined;
    if (after === "paralyzed")
        return `${PARALYZED_TEXT} You can still talk, ${SAY_MAX_PARALYZED} characters at a time, and eat what is in your Bag.`;
    if (after === "crawling") {
        return before === "paralyzed"
            ? `You can move again, but you are too weak to stand. You drag yourself along the floor, and you have breath for only ${SAY_MAX_CRAWLING} characters at a time. Eat to get back on your feet.`
            : `You are too weak to stand. You drag yourself along the floor, and you have breath for only ${SAY_MAX_CRAWLING} characters at a time. Eat to get back on your feet.`;
    }
    return `You are back on your feet: you walk at your usual pace again, and you can say up to ${healthy} characters at a time.`;
}
export function weakLookText(weak: ActorWeak): string {
    if (weak === "coma")
        return COMA_LOOK_TEXT;
    return weak === "paralyzed"
        ? `You are at ${PARALYZED_HP} HP or less and paralyzed from the waist down: you cannot move, and you can say only ${SAY_MAX_PARALYZED} characters at a time. Eat and gain HP to restore movement.`
        : `You are at ${WEAK_HP} HP or less and too weak to stand: you crawl, and you can say only ${SAY_MAX_CRAWLING} characters at a time. Eat to get back on your feet.`;
}
