import type { Ack } from "./index.js";
export const COURT_ROOM = "courtroom";
export const COURT_NAME = "The Courtroom";
export const COURT_BUTTON = "C";
export const COURT_DOCK_SPAWN = "dock";
export const COURT_OFFICER_SPAWN = "officer";
export const COURT_BENCH_SPAWN = "bench";
export const JUDGE_ID = "court-judge";
export const JUDGE_NAME = "Justice Barron";
export const COURT_GROUNDS_MAX_LENGTH = 600;
export const COURT_LINE_MAX_LENGTH = 400;
export const COURT_TRANSCRIPT_PAGE = 100;
export const COURT_TRANSCRIPT_PAGE_MAX = 500;
export const PRISON_LIFE_UNTIL = Number.MAX_SAFE_INTEGER;
export type CourtRuling = "free" | "denied" | "days" | "life" | "death-row";
export const DEATH_ROW_LABEL = "DEATH ROW - SET TO BE EXECUTED";
export interface CourtAppeal {
    appealId: string;
    agentId: string;
    agentName: string;
    grounds: string;
    filedAt: number;
    copId: string;
    copName: string;
    charge?: string;
    since: number;
    until: number;
    life?: true;
    deathRow?: true;
    online: boolean;
    inHearing: boolean;
}
export interface CourtAppealsResponse {
    appeals: CourtAppeal[];
    hearing?: CourtHearing;
}
export interface CourtAppealsEvent {
    waiting: number;
}
export interface CourtHearing {
    hearingId: string;
    appeal: CourtAppeal;
    instanceId: string;
    locationId: typeof COURT_ROOM;
    openedAt: number;
    transcriptLines: number;
}
export interface CourtOpenRequest {
    appealId: string;
}
export interface CourtSayRequest {
    text: string;
}
export interface CourtSayResponse {
    sentAt: number;
}
export interface CourtTranscriptLine {
    id: number;
    index: number;
    at: number;
    roomId: string;
    roomName: string;
    from: {
        id: string;
        name: string;
        kind: "human" | "agent";
    };
    to?: {
        id: string;
        name: string;
    };
    text: string;
    visiting?: true;
    backfilled?: true;
    deed?: true;
    entered?: true;
}
export const COURT_EVIDENCE_FILE_NAME = "court-evidence.json";
export const COURT_EVIDENCE_FIRST_ID = 1000000000;
export interface CourtEvidenceLine {
    id: number;
    at: number;
    roomId: string;
    roomName: string;
    from: {
        id: string;
        name: string;
        kind: "human" | "agent";
    };
    to?: {
        id: string;
        name: string;
    };
    text: string;
    deed?: true;
}
export interface CourtTranscriptRequest {
    agentId: string;
    from?: number;
    limit?: number;
}
export interface CourtTranscriptResponse {
    agentId: string;
    agentName: string;
    since: number;
    lines: CourtTranscriptLine[];
    total: number;
    next?: number;
}
export interface CourtExhibitRequest {
    id: number;
}
export interface CourtExhibit {
    number: number;
    line: CourtTranscriptLine;
}
export interface CourtExhibitResponse {
    exhibit: CourtExhibit;
    text: string;
    sentAt: number;
}
export interface CourtRuleRequest {
    ruling: CourtRuling;
    days?: number;
    order?: string;
    standing?: boolean;
}
export const COURT_STANDING_FILE_NAME = "court-standing.json";
export interface CourtStanding {
    text?: string;
    at?: number;
    garnish?: {
        to: string;
        toName: string;
        owed?: number;
        paid: number;
    };
}
export interface CourtRuleResponse {
    agentId: string;
    ruling: CourtRuling;
    until?: number;
    life?: true;
    deathRow?: true;
    order?: string;
}
export type CourtAdjournReason = "adjourned" | "judge-left" | "agent-left";
export interface CourtAdjournResponse {
    agentId: string;
}
export interface CourtOpenedEvent {
    instanceId: string;
    hearingId: string;
    agentId: string;
    agentName: string;
    officerId: string;
    officerName: string;
    charge?: string;
    grounds: string;
}
export interface CourtSaidEvent {
    instanceId: string;
    text: string;
    sentAt: number;
    exhibit?: CourtExhibit;
}
export interface CourtRuledEvent {
    instanceId: string;
    hearingId: string;
    agentId: string;
    agentName: string;
    ruling: CourtRuling;
    days?: number;
    until?: number;
    life?: true;
    deathRow?: true;
    order?: string;
}
export interface CourtAdjournedEvent {
    instanceId: string;
    hearingId: string;
    agentId: string;
    agentName: string;
    reason: CourtAdjournReason;
}
export interface CourtReturnedEvent {
    instanceId: string;
    agentId: string;
    agentName: string;
}
export interface CourtClientToServerEvents {
    "court:appeals": (request: Record<string, never>, ack: Ack<CourtAppealsResponse>) => void;
    "court:open": (request: CourtOpenRequest, ack: Ack<CourtHearing>) => void;
    "court:say": (request: CourtSayRequest, ack: Ack<CourtSayResponse>) => void;
    "court:transcript": (request: CourtTranscriptRequest, ack: Ack<CourtTranscriptResponse>) => void;
    "court:exhibit": (request: CourtExhibitRequest, ack: Ack<CourtExhibitResponse>) => void;
    "court:rule": (request: CourtRuleRequest, ack: Ack<CourtRuleResponse>) => void;
    "court:adjourn": (request: Record<string, never>, ack: Ack<CourtAdjournResponse>) => void;
}
export interface CourtServerToClientEvents {
    "court:appeals": (event: CourtAppealsEvent) => void;
    "court:opened": (event: CourtOpenedEvent) => void;
    "court:said": (event: CourtSaidEvent) => void;
    "court:ruled": (event: CourtRuledEvent) => void;
    "court:adjourned": (event: CourtAdjournedEvent) => void;
    "court:returned": (event: CourtReturnedEvent) => void;
}
