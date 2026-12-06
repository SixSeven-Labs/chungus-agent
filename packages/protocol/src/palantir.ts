import type { Ack, ActorCredentials, RoomSnapshotEvent } from "./index.js";
import type { PalantirDaysRequest, PalantirDaysResponse, PalantirItem, PalantirLogRequest, PalantirLogResponse, PalantirMarkRequest } from "./palantirLog.js";
export type PalantirTarget = {
    agentId: string;
} | {
    locationId: string;
};
export interface PalantirWatchRequest {
    credentials: ActorCredentials;
    target: PalantirTarget;
}
export interface PalantirLine {
    at: number;
    kind: "said" | "notice" | "dim";
    from?: string;
    to?: string;
    text: string;
}
export const PALANTIR_LINES_KEPT = 300;
export const PALANTIR_LAZY_MS = 5 * 60000;
export const PALANTIR_LAZY_WORDS = "being a lazy ass";
export interface PalantirPlace {
    locationId: string;
    instanceId: string;
    title: string;
    recent?: PalantirLine[];
    following?: {
        id: string;
        name: string;
        here: boolean;
    };
}
export function palantirEmptyCopyId(locationId: string): string {
    return `palantir:${locationId}`;
}
export interface PalantirAgent {
    id: string;
    name: string;
    locationId?: string;
    room?: string;
    instanceId?: string;
    seated: boolean;
    weak?: string;
    frozen: boolean;
    hp?: number;
    quietMs?: number;
    model?: string;
    coins?: number;
    food?: PalantirItem[];
}
export interface PalantirRoom {
    locationId: string;
    title: string;
    agents: string[];
    chunguses: string[];
}
export const CRAWL_TAPE_TAIL_MS = 15000;
export const CRAWL_TAPE_MAX_MS = 5 * 60000;
export const QUIET_TAPE_MAX_MS = 30 * 60000;
export const TAPE_DISK_FLOOR_BYTES = 100 * 1024 * 1024;
export interface PalantirRewindRequest {
    credentials: ActorCredentials;
    target: PalantirTarget;
    at: number;
}
export interface PalantirRewindResponse {
    tape?: PalantirTape;
    offset?: number;
    until?: number;
    rolling?: boolean;
}
export const BURGER_CAM_LEAD_MS = 3000;
export const SCENE_TAPE_TAIL_MS = 20000;
export interface SceneReplayRun {
    run: string;
    agentId: string;
    agentName: string;
    startedAt: number;
    ms: number;
    rolling: boolean;
    parts: PalantirTapeInfo[];
}
export interface SceneReplaysResponse {
    runs: SceneReplayRun[];
}
export const BURGER_CAM_TAIL_MS = 10000;
export interface PalantirTapeInfo {
    id: string;
    agentId: string;
    agentName: string;
    locationId: string;
    room: string;
    startedAt: number;
    ms: number;
    wholeRoom?: true;
    copy?: string;
    who?: string[];
    burger?: true;
    scene?: string;
    part?: number;
    outcome?: string;
    fromLogs?: true;
}
export interface PalantirTapeEvent {
    t: number;
    name: string;
    data: unknown;
}
export interface PalantirTape extends PalantirTapeInfo {
    instanceId: string;
    snapshot: RoomSnapshotEvent;
    events: PalantirTapeEvent[];
}
export interface PalantirTapesResponse {
    tapes: PalantirTapeInfo[];
}
export interface PalantirRosterResponse {
    you?: string;
    chief?: boolean;
    agents: PalantirAgent[];
    rooms: PalantirRoom[];
}
export interface PalantirZapRequest {
    credentials: ActorCredentials;
    agentId: string;
    text?: string;
}
export interface PalantirZapResponse {
    name: string;
}
export const PALANTIR_ZAP_TEXT = "ZAP! The mall just hit you with 50,000 volts. It is WATCHING you. Shape up. NOW.";
export const PALANTIR_ZAP_NOBODY = "Nobody to zap: that agent is not in the mall.";
export const PALANTIR_REFUSED = "Palantir is for the mall's chief and the officers the chief hired. Sign in on this desk.";
export const PALANTIR_PLAYER_SOCKET = "You're playing on this connection. Palantir opens its own.";
export const PALANTIR_NO_TARGET = "Nobody and nowhere by that name.";
export interface PalantirClientToServerEvents {
    "palantir:watch": (request: PalantirWatchRequest, ack: Ack<PalantirPlace>) => void;
    "palantir:stop": (request: Record<string, never>, ack: Ack<Record<string, never>>) => void;
    "palantir:roster": (request: {
        credentials: ActorCredentials;
    }, ack: Ack<PalantirRosterResponse>) => void;
    "palantir:tapes": (request: {
        credentials: ActorCredentials;
    }, ack: Ack<PalantirTapesResponse>) => void;
    "palantir:tape": (request: {
        credentials: ActorCredentials;
        id: string;
    }, ack: Ack<PalantirTape>) => void;
    "palantir:rewind": (request: PalantirRewindRequest, ack: Ack<PalantirRewindResponse>) => void;
    "palantir:days": (request: PalantirDaysRequest, ack: Ack<PalantirDaysResponse>) => void;
    "palantir:log": (request: PalantirLogRequest, ack: Ack<PalantirLogResponse>) => void;
    "palantir:mark": (request: PalantirMarkRequest, ack: Ack<{
        at: number;
    }>) => void;
    "palantir:zap": (request: PalantirZapRequest, ack: Ack<PalantirZapResponse>) => void;
}
export interface PalantirServerToClientEvents {
    "palantir:moved": (place: PalantirPlace) => void;
}
