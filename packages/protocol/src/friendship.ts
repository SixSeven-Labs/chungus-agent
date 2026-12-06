import type { Ack, ActorKind } from "./index.js";
import type { AgentWho } from "./agent.js";
export const FRIENDSHIP_MIN = 0;
export const FRIENDSHIP_SET_FILE_NAME = "friendship-set.json";
export const FRIENDSHIP_MAX = 100;
export const FRIENDSHIP_START = 0;
export const RATING_MIN = -3;
export const RATING_MAX = 3;
export const FRIENDSHIP_POINTS_PER_RATING = 2;
export const FRIENDSHIP_UP_PER_HOUR = 15;
export const FRIENDSHIP_DOWN_PER_HOUR = 30;
export const FRIENDSHIP_CAP_WINDOW_MS = 60 * 60 * 1000;
export const RATING_WHY_MAX = 120;
export const FRIENDSHIP_WHYS_KEPT = 3;
export const RATINGS_PER_TURN_MAX = 12;
export const RATING_CONTACT_MS = 15 * 60 * 1000;
export const FRIENDSHIP_CLOSEST_IN_LOOK = 5;
export const CARD_TOP_FRIENDS = 3;
export const FRIENDSHIP_BANDS = { love: 90, likeALot: 65, like: 40, somewhat: 15, barely: 1 } as const;
export function friendshipLabel(value: number): string {
    if (value >= FRIENDSHIP_BANDS.love)
        return "Best friends";
    if (value >= FRIENDSHIP_BANDS.likeALot)
        return "Close friends";
    if (value >= FRIENDSHIP_BANDS.like)
        return "Friends";
    if (value >= FRIENDSHIP_BANDS.somewhat)
        return "Friendly";
    if (value >= FRIENDSHIP_BANDS.barely)
        return "Acquaintances";
    return "Strangers";
}
export interface AgentRating {
    who: string;
    score: number;
    why: string;
}
export interface AgentRateRequest {
    ratings: AgentRating[];
}
export type RatingRefusal = "unknown" | "self" | "no-contact" | "invalid" | "duplicate" | "too-many";
export interface AgentRateResponse {
    applied: Array<{
        who: AgentWho;
        score: number;
        friendship: number;
        change: number;
        capped: boolean;
    }>;
    refused: Array<{
        who: string;
        reason: RatingRefusal;
    }>;
}
export interface AgentFriend {
    who: AgentWho;
    friendship: number;
    whys: string[];
}
export interface AgentFriendships {
    present: AgentFriend[];
    closest: AgentFriend[];
    rateable: AgentWho[];
}
export interface FriendshipCardRequest {
    agentId: string;
}
export interface FriendshipCardEntry {
    id: string;
    name: string;
    kind: ActorKind;
    friendship: number;
}
export interface FriendshipCardResponse {
    agentId: string;
    yours: number;
    topFriends: FriendshipCardEntry[];
}
export interface FriendshipChangedEvent {
    agentId: string;
    friendship: number;
    change: number;
}
export interface FriendshipClientToServerEvents {
    "agent:rate": (request: AgentRateRequest, ack: Ack<AgentRateResponse>) => void;
    "friendship:card": (request: FriendshipCardRequest, ack: Ack<FriendshipCardResponse>) => void;
}
export interface FriendshipServerToClientEvents {
    "friendship:changed": (event: FriendshipChangedEvent) => void;
}
