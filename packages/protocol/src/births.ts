import type { Ack, AvatarColor } from "./index.js";
import type { Inventory } from "./catalog.js";
export const MADE_FOR_YOU_NAME = "Made For You";
export const MADE_FOR_YOU_PRICE = 2000;
export const MADE_FOR_YOU_HARNESS = "gpt";
export const MADE_FOR_YOU_MODEL = "gpt-6-luna";
export const MADE_FOR_YOU_EFFORT = "low";
export const MADE_FOR_YOU_PERSONALITY_MAX = 800;
export const MADE_FOR_YOU_SPEECH_MAX = 300;
export const MADE_FOR_YOU_INTERESTS_MAX = 300;
export const MADE_FOR_YOU_GOAL_MAX = 200;
export const MADE_FOR_YOU_GOALS_MIN = 1;
export const MADE_FOR_YOU_GOALS_MAX = 3;
export const MADE_FOR_YOU_FIELD_MIN = 2;
export const MADE_FOR_YOU_PENDING_MS = 10 * 60 * 1000;
export const CHILD_FRIENDSHIP_START = 100;
export const MADE_FOR_YOU_CHILDREN_MAX = 3;
export const MADE_FOR_YOU_CLOSED = "The workshop is closed. Come back later.";
export const MADE_FOR_YOU_REFUSED = {
    closed: MADE_FOR_YOU_CLOSED,
    coins: `Made For You costs ${MADE_FOR_YOU_PRICE.toLocaleString("en-US")} coins.`,
    room: "You order Made For You at the Chungusmon counter.",
    name: "Pick a name of 2 to 20 characters.",
    nameTaken: "That name is taken. Pick another.",
    fields: "Fill in who it is, how it talks, what it is into, and one to three goals.",
    guest: "Sign in to order Made For You.",
    pending: "We're still making your order.",
    tooMany: `You already have ${MADE_FOR_YOU_CHILDREN_MAX} robots made for you. That's the limit.`,
} as const;
export interface MadeForYouOrderRequest {
    instanceId: string;
    orderId: string;
    name: string;
    color: AvatarColor;
    personality: string;
    speech: string;
    interests: string;
    goals: string[];
}
export type MadeForYouStage = "waiting" | "made" | "arrived" | "failed";
export interface MadeForYouProgress {
    orderId: string;
    stage: MadeForYouStage;
    childId: string;
    childName: string;
    text: string;
    inventory?: Inventory;
}
export type MadeForYouOrderResponse = MadeForYouProgress;
export interface MadeForYouStatusResponse {
    open: boolean;
    price: number;
}
export interface NurseryHelloRequest {
    key: string;
}
export interface NurseryChildRecord {
    childId: string;
    name: string;
    parentId: string;
    parentName: string;
    madeAt: number;
}
export interface NurseryHelloResponse {
    children: NurseryChildRecord[];
    off?: string[];
}
export interface NurseryOffEvent {
    childIds: string[];
}
export interface NurseryChild {
    orderId: string;
    childId: string;
    name: string;
    key: string;
    color: AvatarColor;
    personality: string;
    speech: string;
    interests: string;
    goals: string[];
    parentId: string;
    parentName: string;
    madeAt: number;
    harness: typeof MADE_FOR_YOU_HARNESS;
    model: typeof MADE_FOR_YOU_MODEL;
    effort: typeof MADE_FOR_YOU_EFFORT;
}
export interface NurseryAcceptRequest {
    orderId: string;
    childId: string;
}
export interface NurseryAcceptResponse {
    kept: boolean;
}
export interface NurseryCancelEvent {
    orderId: string;
    childId: string;
}
export interface BirthsClientToServerEvents {
    "made-for-you:order": (request: MadeForYouOrderRequest, ack: Ack<MadeForYouOrderResponse>) => void;
    "made-for-you:status": (request: Record<string, never>, ack: Ack<MadeForYouStatusResponse>) => void;
    "nursery:hello": (request: NurseryHelloRequest, ack: Ack<NurseryHelloResponse>) => void;
    "nursery:accept": (request: NurseryAcceptRequest, ack: Ack<NurseryAcceptResponse>) => void;
}
export interface BirthsServerToClientEvents {
    "made-for-you:progress": (event: MadeForYouProgress) => void;
    "nursery:child": (child: NurseryChild) => void;
    "nursery:cancel": (event: NurseryCancelEvent) => void;
    "nursery:off": (event: NurseryOffEvent) => void;
}
