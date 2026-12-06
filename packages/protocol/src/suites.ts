import type { Inventory, InventoryEntry } from "./catalog.js";
import type { Ack } from "./index.js";
export const SUITE_LOBBY_ROOM = "skyscraper-lobby";
export const SKYSCRAPER_NAME = "Skyscraper Apartments";
export const SUITE_NAME = "VIP Suite";
export const SUITE_KITCHEN_ROOM = "vip-kitchen";
export const SUITE_BEDROOM_ROOM = "vip-bedroom";
export const SUITE_BATHROOM_ROOM = "vip-bathroom";
export const SUITE_THEATER_ROOM = "vip-theater";
export const SUITE_POOL_ROOM = "vip-pool";
export const SUITE_ROOMS = [SUITE_KITCHEN_ROOM, SUITE_BEDROOM_ROOM, SUITE_BATHROOM_ROOM, SUITE_THEATER_ROOM, SUITE_POOL_ROOM] as const;
export type SuiteRoomId = (typeof SUITE_ROOMS)[number];
export function isSuiteRoom(locationId: string): locationId is SuiteRoomId {
    return (SUITE_ROOMS as readonly string[]).includes(locationId);
}
export const SUITE_ENTRY_ROOM = SUITE_KITCHEN_ROOM;
export const SUITE_ROOM = SUITE_ENTRY_ROOM;
export const SUITE_ENTRY_SPAWN = "lift";
export const SUITE_LOBBY_SPAWN = "lift";
export const SUITE_RENT_COINS = 100;
export const SUITE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
export const SUITE_RING_MS = 60000;
export const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
export interface SuiteStatus {
    renting: boolean;
    since?: number;
    paidUntil?: number;
    rentCoins: number;
}
export interface SuiteRentResponse {
    status: SuiteStatus;
    coins: number;
}
export interface SuiteEnterResponse {
    instanceId: string;
}
export interface SuiteLeaseEvent {
    what: "renewed" | "ended";
    status: SuiteStatus;
    coins: number;
    text: string;
}
export interface SuiteHome {
    renterId: string;
    renterName: string;
}
export interface SuiteHomesResponse {
    homes: SuiteHome[];
}
export interface SuiteRingResponse {
    renterName: string;
    until: number;
}
export interface SuiteRangEvent {
    guestId: string;
    guestName: string;
    until: number;
}
export interface SuiteAnswerRequest {
    guestId: string;
    letIn: boolean;
}
export interface SuiteVisitEvent {
    what: "let-in" | "turned-away" | "no-answer" | "sent-out";
    renterId: string;
    renterName: string;
    text: string;
}
export interface SuiteMovie {
    videoId: string;
    startedAt: number;
}
export interface SuiteRoomState {
    renterId: string;
    renterName: string;
    movie: SuiteMovie | null;
    bedSpinning: boolean;
    curtainsOpen: boolean;
    tv?: SuiteTv | null;
    theaterFight?: SuiteFight | null;
    tvFight?: SuiteFight | null;
    fridge?: InventoryEntry[];
}
export interface SuiteStateEvent extends SuiteRoomState {
    instanceId: string;
    serverTime?: number;
}
export interface SuiteMovieRequest {
    videoId: string | null;
    startSeconds?: number;
}
export const SUITE_FIXTURES = {
    toilet: { room: SUITE_BATHROOM_ROOM, hotspot: "toilet", name: "toilet" },
    sink: { room: SUITE_BATHROOM_ROOM, hotspot: "sinks", name: "sink" },
    shower: { room: SUITE_BATHROOM_ROOM, hotspot: "shower", name: "shower" },
    oven: { room: SUITE_KITCHEN_ROOM, hotspot: "oven", name: "brick oven" },
    stove: { room: SUITE_KITCHEN_ROOM, hotspot: "stove", name: "stove" },
    fridge: { room: SUITE_KITCHEN_ROOM, hotspot: "fridge", name: "fridge" },
    popcorn: { room: SUITE_THEATER_ROOM, hotspot: "popcorn", name: "popcorn machine" },
    candy: { room: SUITE_THEATER_ROOM, hotspot: "candy", name: "candy display" },
    tv: { room: SUITE_BEDROOM_ROOM, hotspot: "tv", name: "TV" },
} as const satisfies Record<string, {
    room: SuiteRoomId;
    hotspot: string;
    name: string;
}>;
export type SuiteFixture = keyof typeof SUITE_FIXTURES;
export const SUITE_ACTS = {
    pee: "toilet",
    poop: "toilet",
    flush: "toilet",
    "wash-hands": "sink",
    shower: "shower",
} as const satisfies Record<string, SuiteFixture>;
export type SuiteActName = keyof typeof SUITE_ACTS;
export function isSuiteAct(value: unknown): value is SuiteActName {
    return typeof value === "string" && Object.prototype.hasOwnProperty.call(SUITE_ACTS, value);
}
export const SUITE_BAKE_MS = 8000;
export const SUITE_COOK_MS = 6000;
export const SUITE_PIZZA_ITEM_ID = "food-pizza";
export const SUITE_MEAL_ITEM_ID = "food-home-meal";
export const SUITE_POPCORN_ITEM_ID = "food-popcorn";
export const SUITE_CANDY_ITEM_ID = "food-candy";
export const SUITE_MAKES = {
    pizza: { fixture: "oven", itemId: SUITE_PIZZA_ITEM_ID, ms: SUITE_BAKE_MS },
    meal: { fixture: "stove", itemId: SUITE_MEAL_ITEM_ID, ms: SUITE_COOK_MS },
    popcorn: { fixture: "popcorn", itemId: SUITE_POPCORN_ITEM_ID, ms: 0 },
    candy: { fixture: "candy", itemId: SUITE_CANDY_ITEM_ID, ms: 0 },
} as const satisfies Record<string, {
    fixture: SuiteFixture;
    itemId: string;
    ms: number;
}>;
export type SuiteMakeName = keyof typeof SUITE_MAKES;
export function isSuiteMake(value: unknown): value is SuiteMakeName {
    return typeof value === "string" && Object.prototype.hasOwnProperty.call(SUITE_MAKES, value);
}
export interface SuiteActedEvent {
    instanceId: string;
    locationId: SuiteRoomId;
    actorId: string;
    actorName: string;
    what: SuiteActName | "make-start" | "make-done";
    fixture: SuiteFixture;
    make?: SuiteMakeName;
    itemId?: string;
    readyAt?: number;
    serverTime: number;
}
export interface SuiteActRequest {
    what: SuiteActName;
}
export interface SuiteMakeRequest {
    what: SuiteMakeName;
}
export interface SuiteMakeResponse {
    make: SuiteMakeName;
    itemId: string;
    readyAt: number;
    inventory?: Inventory;
}
export interface SuiteMadeEvent {
    make: SuiteMakeName;
    itemId: string;
    inventory: Inventory | null;
    text: string;
}
export interface SuiteFridgeMoveRequest {
    itemId: string;
    quantity: number;
}
export interface SuiteFridgeResponse {
    fridge: InventoryEntry[];
    inventory: Inventory;
}
export type SuiteTv = SuiteMovie;
export type SuiteFight = {
    live: true;
} | {
    live: false;
    boutId: string;
    startedAt: number;
    names: string;
    text: string;
};
export type SuiteScreen = "theater" | "tv";
export interface SuiteFightRequest {
    screen: SuiteScreen;
    show: "live" | {
        boutId: string;
    } | null;
}
export type SuiteTvRequest = SuiteMovieRequest;
export interface SuiteClientToServerEvents {
    "suite:act": (request: SuiteActRequest, ack: Ack<SuiteActedEvent>) => void;
    "suite:make": (request: SuiteMakeRequest, ack: Ack<SuiteMakeResponse>) => void;
    "suite:fridge": (request: Record<string, never>, ack: Ack<SuiteFridgeResponse>) => void;
    "suite:fridge-store": (request: SuiteFridgeMoveRequest, ack: Ack<SuiteFridgeResponse>) => void;
    "suite:fridge-take": (request: SuiteFridgeMoveRequest, ack: Ack<SuiteFridgeResponse>) => void;
    "suite:fridge-eat": (request: {
        itemId: string;
    }, ack: Ack<SuiteFridgeResponse>) => void;
    "suite:tv": (request: SuiteTvRequest, ack: Ack<SuiteRoomState>) => void;
    "suite:fight": (request: SuiteFightRequest, ack: Ack<SuiteRoomState>) => void;
    "suite:status": (request: Record<string, never>, ack: Ack<SuiteStatus>) => void;
    "suite:rent": (request: Record<string, never>, ack: Ack<SuiteRentResponse>) => void;
    "suite:enter": (request: Record<string, never>, ack: Ack<SuiteEnterResponse>) => void;
    "suite:homes": (request: Record<string, never>, ack: Ack<SuiteHomesResponse>) => void;
    "suite:ring": (request: {
        renterId: string;
    }, ack: Ack<SuiteRingResponse>) => void;
    "suite:answer": (request: SuiteAnswerRequest, ack: Ack<Record<string, never>>) => void;
    "suite:movie": (request: SuiteMovieRequest, ack: Ack<SuiteRoomState>) => void;
    "suite:bed": (request: {
        spinning: boolean;
    }, ack: Ack<SuiteRoomState>) => void;
    "suite:curtains": (request: {
        open: boolean;
    }, ack: Ack<SuiteRoomState>) => void;
}
export interface SuiteServerToClientEvents {
    "suite:lease": (event: SuiteLeaseEvent) => void;
    "suite:rang": (event: SuiteRangEvent) => void;
    "suite:visit": (event: SuiteVisitEvent) => void;
    "suite:state": (event: SuiteStateEvent) => void;
    "suite:acted": (event: SuiteActedEvent) => void;
    "suite:made": (event: SuiteMadeEvent) => void;
}
export const SKYSCRAPER_SHOCK_HP = 33;
export const SKYSCRAPER_FORBIDDEN_TEXT = "FORBIDDEN. YOU ARE NOT ALLOWED IN. YOU ARE NOT A CHUNGUS.";
export function skyscraperShockText(hp?: number): string {
    return `ZZZAP! 50,000 VOLTS just surged through your whole body at the ${SKYSCRAPER_NAME}' door. ${SKYSCRAPER_FORBIDDEN_TEXT}${hp === undefined ? "" : ` You have ${hp} HP.`}`;
}
export function skyscraperShockActivityText(name: string): string {
    return `${name} tried to get into the ${SKYSCRAPER_NAME} and took 50,000 volts.`;
}
