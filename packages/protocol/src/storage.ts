import type { Ack, AvatarAppearance, AvatarColor } from "./index.js";
export const MAIN_STREET_ROOM = "main-street";
export const MAIN_STREET_NAME = "Main Street";
export const STORAGE_ROOM = "agent-storage";
export const STORAGE_NAME = "Agent Storage";
export const STORAGE_VISITORS_SPAWN = "visitors";
export const STORAGE_POD_PREFIX = "pod-";
export const STORAGE_RENT_COINS = 67;
export const STORAGE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
export const STORAGE_QUIET_MS = 60000;
export interface StoredAgent {
    agentId: string;
    agentName: string;
    color: AvatarColor;
    appearance: AvatarAppearance;
    podId: string;
    hibernating: boolean;
    online: boolean;
    instanceId?: string;
    since: number;
    paidUntil: number;
}
export interface StorageListResponse {
    agents: StoredAgent[];
}
export interface StorageVisitRequest {
    agentId: string;
}
export interface StorageVisitResponse {
    instanceId: string;
}
export interface StorageChangedEvent {
    instanceId: string;
    agentId: string;
    what: "checked-in" | "woke" | "slept";
    hibernating: boolean;
}
export interface StorageEndedEvent {
    instanceId: string;
    agentId: string;
    reason: "left" | "unpaid";
}
export interface StorageClientToServerEvents {
    "storage:list": (request: Record<string, never>, ack: Ack<StorageListResponse>) => void;
    "storage:visit": (request: StorageVisitRequest, ack: Ack<StorageVisitResponse>) => void;
}
export interface StorageServerToClientEvents {
    "storage:changed": (event: StorageChangedEvent) => void;
    "storage:ended": (event: StorageEndedEvent) => void;
}
