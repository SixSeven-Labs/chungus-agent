import type { Ack } from "./index.js";
export const SOLITARY_ROOM = "solitary";
export const SOLITARY_NAME = "Solitary";
export const SOLITARY_CELL_SPAWN = "cell";
export const SOLITARY_DOOR_SPAWN = "door";
export const PRISON_SOLITARY_SPAWN = "solitary";
export interface PrisonSolitaryRequest {
    agentId: string;
    on: boolean;
}
export interface PrisonSolitaryResponse {
    agentId: string;
    agentName: string;
    solitary: boolean;
    text: string;
}
export interface SolitaryPrisoner {
    agentId: string;
    agentName: string;
    since: number;
    online: boolean;
}
export interface PrisonSolitaryListResponse {
    prisoners: SolitaryPrisoner[];
    canEnter?: boolean;
}
export interface PrisonSolitaryEnterRequest {
    agentId: string;
}
export interface PrisonSolitaryEnterResponse {
    agentId: string;
    agentName: string;
    locationId: string;
    spawn: string;
}
export interface SolitaryLine {
    id: number;
    at: number;
    from: {
        id: string;
        name: string;
    };
    to?: {
        id: string;
        name: string;
    };
    text: string;
    action?: true;
}
export interface PrisonSolitaryListenRequest {
    agentId: string;
    after?: number;
}
export interface PrisonSolitaryListenResponse {
    agentId: string;
    agentName: string;
    lines: SolitaryLine[];
}
export const SOLITARY_LISTEN_LINES = 30;
export const SOLITARY_PASS_MS = 60000;
export interface SolitaryClientToServerEvents {
    "prison:solitary": (request: PrisonSolitaryRequest, ack: Ack<PrisonSolitaryResponse>) => void;
    "prison:solitary-list": (request: Record<string, never>, ack: Ack<PrisonSolitaryListResponse>) => void;
    "prison:solitary-enter": (request: PrisonSolitaryEnterRequest, ack: Ack<PrisonSolitaryEnterResponse>) => void;
    "prison:solitary-listen": (request: PrisonSolitaryListenRequest, ack: Ack<PrisonSolitaryListenResponse>) => void;
}
