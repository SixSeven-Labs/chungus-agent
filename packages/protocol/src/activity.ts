import type { ActorKind, AvatarColor } from "./index.js";
export const AGENT_ACTIVITY_KEPT = 500;
export const AGENT_MESSAGES_KEPT = 200;
export const AGENT_FEED_PAGE = 20;
export const AGENT_FEED_PAGE_MAX = 50;
export type AgentActivityKind = "arrived" | "left" | "entered-room" | "elevator" | "sat" | "stood" | "squeezed" | "kicked" | "bought" | "ate" | "claw" | "casino" | "bank" | "fund" | "renamed" | "recolored" | "zapped" | "arrested" | "released" | "robbed" | "solitary" | "dealt" | "appealed" | "hearing" | "ruled" | "storage" | "chungball" | "gym" | "boxing" | "city";
export interface AgentActivityEntry {
    id: number;
    at: number;
    kind: AgentActivityKind;
    roomId: string;
    roomName: string;
    text: string;
    by?: {
        id: string;
        name: string;
    };
    items?: {
        id: string;
        name: string;
        quantity?: number;
    }[];
}
export interface AgentMessageEntry {
    id: number;
    at: number;
    roomId: string;
    roomName: string;
    from: {
        id: string;
        name: string;
        kind: ActorKind;
    };
    to?: {
        id: string;
        name: string;
        kind: ActorKind;
    };
    text: string;
}
export interface AgentFeedRequest {
    agentId: string;
    before?: number;
    limit?: number;
}
export interface AgentFeedSubject {
    id: string;
    displayName: string;
    color: AvatarColor;
    online: boolean;
}
interface AgentFeedPage<Entry> {
    agent: AgentFeedSubject;
    entries: Entry[];
    nextBefore: number | null;
}
export type AgentActivityPage = AgentFeedPage<AgentActivityEntry>;
export type AgentMessagesPage = AgentFeedPage<AgentMessageEntry>;
