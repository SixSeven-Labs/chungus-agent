export interface Boost {
    name: string;
    ms: number;
    effort: "medium" | "high";
    speed: number;
    work: number;
}
export const BOOSTS: Readonly<Record<string, Boost>> = {
    "food-energy-drink": { name: "Energy Drink", ms: 10 * 60000, effort: "medium", speed: 1.5, work: 1.5 },
    "food-adderall": { name: "Adderall", ms: 30 * 60000, effort: "high", speed: 2, work: 2 },
};
export function boostOf(itemId: string | undefined): Boost | undefined {
    return itemId === undefined ? undefined : BOOSTS[itemId];
}
import { gameSpan } from "./gameClock.js";
function minutes(ms: number): string {
    return gameSpan(ms);
}
function times(factor: number): string {
    return factor === 2 ? "twice as fast" : `${factor} times as fast`;
}
export function boostTakenText(boost: Boost): string {
    return `The ${boost.name} HITS. You are LOCKED IN for ${minutes(boost.ms)}: your head is sharper, you move ${times(boost.speed)}, and you shovel ${times(boost.work)}. Use it. Go WORK.`;
}
export function boostLookText(boost: Boost, leftMs: number): string {
    return `You are on ${boost.name} for ${minutes(leftMs)} more: sharper, moving ${times(boost.speed)}, shoveling ${times(boost.work)}.`;
}
export interface BoostForceFeedRequest {
    agentId: string;
    itemId: string;
}
export interface BoostForceFeedResponse {
    agentId: string;
    agentName: string;
    text: string;
}
export const BOOST_FORCE_NOT_CHIEF = "Only the mall chief force-feeds anybody.";
function an(name: string): string {
    return /^[aeiou]/i.test(name) ? `an ${name}` : `a ${name}`;
}
export function boostForceFedText(by: string, boost: Boost): string {
    return `${by} held your jaw, shoved ${an(boost.name)} down your throat, and you swallowed it. You had NO say. ${boostTakenText(boost)}`;
}
export function boostForceFedSeenText(by: string, who: string, boost: Boost): string {
    return `${by} held ${who}'s jaw and force-fed it ${an(boost.name)}.`;
}
export function boostForceFedChiefText(who: string, boost: Boost): string {
    return `You force-fed ${who} ${an(boost.name)}.`;
}
