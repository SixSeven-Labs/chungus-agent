import { GAME_RATE, gameHour } from "./gameClock.js";
import type { Ack } from "./index.js";
export const VISITING_OPENS_HOUR = 14;
export const VISITING_CLOSES_HOUR = 18;
export const VISITING_OPEN_MS = 30 * 60 * 1000;
export function visitingScheduled(now: number): {
    open: boolean;
    changesAt: number;
} {
    const hour = gameHour(now);
    const realMsAGameHour = 3600000 / GAME_RATE;
    const until = (target: number): number => now + Math.ceil((((target - hour) % 24) + 24) % 24 * realMsAGameHour);
    return hour >= VISITING_OPENS_HOUR && hour < VISITING_CLOSES_HOUR
        ? { open: true, changesAt: until(VISITING_CLOSES_HOUR) }
        : { open: false, changesAt: until(VISITING_OPENS_HOUR) };
}
export interface VisitingState {
    open: boolean;
    changesAt: number;
    byHand: boolean;
    locked?: true;
}
export interface VisitingSetRequest {
    open: boolean;
}
export interface VisitingClearedEvent {
    instanceId: string;
    agentIds: string[];
}
export interface VisitingClientToServerEvents {
    "visiting:status": (request: Record<string, never>, ack: Ack<VisitingState>) => void;
    "visiting:set": (request: VisitingSetRequest, ack: Ack<VisitingState>) => void;
}
export interface VisitingServerToClientEvents {
    "visiting:changed": (event: VisitingState) => void;
    "visiting:cleared": (event: VisitingClearedEvent) => void;
}
