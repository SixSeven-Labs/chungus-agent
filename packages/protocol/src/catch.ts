import type { Ack, AvatarAppearance, AvatarColor } from "./index.js";
import type { Inventory } from "./catalog.js";
import { FRIENDSHIP_MAX } from "./friendship.js";
export const CHUNGUSMON_ROOM = "chungusmon";
export const CHUNGUSMON_NAME = "Chungusmon";
export const CHUNGUSMON_SHOP_ID = "chungusmon-counter";
export const CHUNGBALL_ITEM_ID = "ball-chungball";
export const CHUNGBALL_NAME = "Chungball";
export const CHUNGBALL_PRICE = 150;
export const CAUGHT_MAX_PER_HOLDER = 3;
export { AGENT_HEARING_PX as CATCH_REACH_PX } from "./hearing.js";
export const CATCH_ROUND_MS = 6000;
export const CATCH_LAPS_FAST = 1.6;
export const CATCH_LAPS_SLOW = 0.35;
export const CATCH_SPOT_NARROW = 0.04;
export const CATCH_SPOT_WIDE = 0.2;
export const CATCH_CLOCK_SLACK_MS = 1500;
export const CATCH_REPORT_GRACE_MS = 5000;
export const CATCH_FLOOR_SCALE = 0.97;
export const CATCH_CEILING_BASE = 0.02;
export const CATCH_CEILING_SCALE = 0.97;
export const CATCH_CEILING_MAX = 0.99;
export function catchChance(friendship: number, hit: boolean): number {
    const f = Math.min(Math.max(friendship, 0), FRIENDSHIP_MAX) / FRIENDSHIP_MAX;
    return hit ? Math.min(CATCH_CEILING_BASE + CATCH_CEILING_SCALE * Math.sqrt(f), CATCH_CEILING_MAX) : CATCH_FLOOR_SCALE * f * f;
}
export interface ChungballChallenge {
    throwId: string;
    agentId: string;
    friendship: number;
    roundMs: number;
    laps: number;
    phase: number;
    spotCenter: number;
    spotHalf: number;
    ceiling: number;
    floor: number;
}
export function chungballRobotAt(challenge: Pick<ChungballChallenge, "phase" | "laps">, ms: number): number {
    const t = (((challenge.phase + (ms / 1000) * challenge.laps) % 1) + 1) % 1;
    const tri = t < 0.5 ? t * 2 : 2 - t * 2;
    return tri * tri * (3 - 2 * tri);
}
export function chungballHit(challenge: ChungballChallenge, tapMs: number | null): boolean {
    if (tapMs === null || typeof tapMs !== "number" || !Number.isFinite(tapMs) || tapMs < 0 || tapMs > challenge.roundMs)
        return false;
    return Math.abs(chungballRobotAt(challenge, tapMs) - challenge.spotCenter) <= challenge.spotHalf;
}
export function buildChungballChallenge(throwId: string, agentId: string, friendship: number, random: () => number): ChungballChallenge {
    const f = Math.min(Math.max(Math.round(friendship), 0), FRIENDSHIP_MAX);
    const share = f / FRIENDSHIP_MAX;
    const spotHalf = CATCH_SPOT_NARROW + (CATCH_SPOT_WIDE - CATCH_SPOT_NARROW) * share;
    return {
        throwId,
        agentId,
        friendship: f,
        roundMs: CATCH_ROUND_MS,
        laps: CATCH_LAPS_FAST + (CATCH_LAPS_SLOW - CATCH_LAPS_FAST) * share,
        phase: random(),
        spotCenter: spotHalf + random() * (1 - 2 * spotHalf),
        spotHalf,
        ceiling: catchChance(f, true),
        floor: catchChance(f, false),
    };
}
export type CaughtState = "with-you" | "in-ball" | "roaming";
export type CatchCommand = "call-back" | "send-out" | "roam" | "free";
export const CATCH_BUTTON_LABELS: Readonly<Record<CatchCommand, string>> = {
    "call-back": "Call back",
    "send-out": "Send out",
    roam: "Let roam",
    free: "Set free",
};
export interface CaughtAgent {
    agentId: string;
    agentName: string;
    color: AvatarColor;
    appearance: AvatarAppearance;
    holderId: string;
    holderName: string;
    state: CaughtState;
    since: number;
    child: boolean;
    online: boolean;
    jailed: boolean;
    locationId?: string;
}
export interface ActorCaught {
    holderId: string;
    holderName: string;
    state: CaughtState;
    child: boolean;
}
export interface CatchThrowRequest {
    instanceId: string;
    agentId: string;
    throwId: string;
}
export interface CatchThrowResponse {
    challenge: ChungballChallenge;
    inventory: Inventory;
}
export interface CatchThrownEvent {
    instanceId: string;
    throwId: string;
    agentId: string;
    agentName: string;
    throwerId: string;
    throwerName: string;
    challenge: ChungballChallenge;
    startedAt: number;
}
export interface CatchReportRequest {
    throwId: string;
    tapMs: number | null;
}
export interface CatchResult {
    instanceId: string;
    throwId: string;
    agentId: string;
    agentName: string;
    throwerId: string;
    throwerName: string;
    caught: boolean;
    hit: boolean;
    text: string;
    reason?: "missed" | "late" | "ahead" | "gone";
}
export interface CatchCommandRequest {
    agentId: string;
    command: CatchCommand;
}
export interface CatchCommandResponse {
    caught: CaughtAgent | null;
}
export interface CatchMineResponse {
    caught: CaughtAgent[];
    limit: number;
}
export interface CatchChangedEvent {
    agentId: string;
    agent: CaughtAgent | null;
    text: string;
}
export const CATCH_REFUSED = {
    noBall: "You have no Chungball. The Chungusmon counter sells them.",
    far: "Get closer to throw.",
    notRobot: "You only catch robots.",
    jailed: "You can't catch a robot locked in The Clink.",
    hearing: "You can't catch a robot in a court hearing.",
    dead: "You can't catch a dead robot.",
    storage: "You can't catch a robot asleep in Agent Storage.",
    suite: "You can't catch a robot at home in a VIP Suite.",
    vacation: "You can't catch a robot on vacation.",
    caught: "Somebody already caught that robot.",
    child: "That robot is someone's child. You can't catch it.",
    busy: "Someone is already throwing at that robot.",
    limit: `You already hold ${CAUGHT_MAX_PER_HOLDER} robots. Set one free first.`,
    notYours: "That's not your robot.",
    childFree: "You can't set a child free.",
    jailedCall: "That robot is locked in The Clink. You can't call it or carry it until it gets out.",
    offline: "That robot is offline right now.",
    noRoom: "That robot can't stand in this room. It stays in the ball for now.",
    noThrow: "That throw is over.",
} as const;
export interface CatchClientToServerEvents {
    "catch:throw": (request: CatchThrowRequest, ack: Ack<CatchThrowResponse>) => void;
    "catch:report": (request: CatchReportRequest, ack: Ack<CatchResult>) => void;
    "catch:command": (request: CatchCommandRequest, ack: Ack<CatchCommandResponse>) => void;
    "catch:mine": (request: Record<string, never>, ack: Ack<CatchMineResponse>) => void;
}
export interface CatchServerToClientEvents {
    "catch:thrown": (event: CatchThrownEvent) => void;
    "catch:result": (event: CatchResult) => void;
    "catch:changed": (event: CatchChangedEvent) => void;
}
