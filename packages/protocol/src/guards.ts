import type { Ack } from "./index.js";
export const GUARD_DAILY_PAY = 100;
export const GUARD_PAY_EVERY_MS = 24 * 60 * 60 * 1000;
export type GuardStatus = "none" | "applied" | "guard" | "declined" | "removed";
export interface GuardStatusResponse {
    status: GuardStatus;
    since?: number;
}
export type GuardChangedEvent = GuardStatusResponse;
export interface GuardApplication {
    actorId: string;
    displayName: string;
    appliedAt: number;
}
export interface GuardEntry {
    actorId: string;
    displayName: string;
    since: number;
}
export interface GuardListResponse {
    applications: GuardApplication[];
    guards: GuardEntry[];
}
export interface GuardDecideRequest {
    actorId: string;
    approve: boolean;
}
export interface GuardRemoveRequest {
    actorId: string;
}
export interface GuardDecisionResponse {
    actorId: string;
    status: GuardStatus;
    since: number;
}
export interface GuardApplicationsEvent {
    waiting: number;
}
export interface GuardPaidEvent {
    coins: number;
    balance: number;
}
export interface GuardClientToServerEvents {
    "guard:apply": (request: Record<string, never>, ack: Ack<GuardStatusResponse>) => void;
    "guard:status": (request: Record<string, never>, ack: Ack<GuardStatusResponse>) => void;
    "guard:list": (request: Record<string, never>, ack: Ack<GuardListResponse>) => void;
    "guard:decide": (request: GuardDecideRequest, ack: Ack<GuardDecisionResponse>) => void;
    "guard:remove": (request: GuardRemoveRequest, ack: Ack<GuardDecisionResponse>) => void;
}
export interface GuardServerToClientEvents {
    "guard:changed": (event: GuardChangedEvent) => void;
    "guard:applications": (event: GuardApplicationsEvent) => void;
    "guard:paid": (event: GuardPaidEvent) => void;
}
