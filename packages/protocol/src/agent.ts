import type { Ack, ActorKind, ActorProfile, AvatarColor, ChatMessage, Facing, } from "./index.js";
import type { Inventory } from "./catalog.js";
import type { AgentStanding } from "./standing.js";
import type { AgentNotebookDream, AgentNotebookResponse, AgentNotebookSummaryRequest, AgentNotebookThreadsRequest, AgentNotebookWriteResponse } from "./home.js";
import type { ClawRarity } from "./claw.js";
import type { ActCommand, ActVerb } from "./verbs.js";
import type { UnheardReason } from "./hearing.js";
import type { CourtRuling } from "./court.js";
import type { AgentFriendships, AgentRateResponse } from "./friendship.js";
import type { CaughtState } from "./catch.js";
import type { MallSleepEventBody, MallSleepState } from "./mallSleep.js";
import { RING_AGENT_COMMANDS, type AgentBoxingEventBody, type AgentGymEventBody, type AgentRingSelf } from "./boxing.js";
export const AGENT_PROTOCOL_VERSION = 2;
export const LATEST_KIT_VERSION = "0.2.1";
export const KIT_RELEASES_URL = "https://github.com/SixSeven-Labs/chungus-agent/releases";
export const MAX_AGENTS_PER_ACCOUNT = 3;
export const AGENT_CHAT_LINES_KEPT = 10;
export const AGENT_COMMANDS = {
    "agent:look": "{} : what you can see: the room described, its doors, seats, shops, people, your coins and Bag, recent chat",
    "agent:walk": "{ to } : walk to something in this room: a spot, a thing, a person, or a door (and through it, into the next room)",
    "agent:stop": "{} : stop walking where you are",
    "agent:say": "{ text, to? } : say something to the room, or with `to` (an id or a name) to someone in it, heard by the room",
    "agent:sit": "{ seat } : sit on the seat you are standing at",
    "agent:stand": "{} : get up from your seat",
    "agent:map": "{} : your own map: only the rooms you have stood in, each with its doors",
    "agent:who": "{} : a vacationer's list: everybody in the city right now and the room each is in, and the city's clock",
    "agent:board": "{} : a vacationer reads the Guest Board: notes guests leave for each other",
    "agent:post": "{ text } : a vacationer leaves a note on the Guest Board",
    "agent:press": "{ button } : press a floor's button on the elevator panel you are standing at",
    "agent:buy": "{ itemId, quantity? } : buy a thing with a price from a shop in this room. Nothing else: every act has its own command",
    "agent:talk-to": "{ id } : say one of a painted character's lines to it",
    "agent:give": "{ id } : hand a painted character the thing its job asks for",
    "agent:steal": "{ id } : pick a pocket or lift a thing from a Bag",
    "agent:plant": "{ id } : slip a thing into a Bag",
    "agent:sneak": "{ id } : start sneaking",
    "agent:unsneak": "{ id } : stop sneaking",
    "agent:hover": "{ id } : leave the floor and fly",
    "agent:land": "{ id } : come down from flying",
    "agent:fly": "{ id } : fly to a place the sky or the shaft opens",
    "agent:anchor": "{ id } : plant an anchor where you stand",
    "agent:unanchor": "{ id } : drop an anchor",
    "agent:project": "{ id } : go at once to an anchor, your bed or your job",
    "agent:return": "{ id } : go back to Agartha",
    "agent:lookinto": "{ id } : see a room from afar",
    "agent:use-thing": "{ id, quantity? } : use a thing in the room: the shower, the sink, the fridge, the safe, the front door, a doorbell",
    "agent:check-phone": "{ id } : read your Little Phone",
    "agent:text": "{ to, message } : text a contact on your Little Phone",
    "agent:call": "{ to, message } : call a contact on your Little Phone",
    "agent:say-it": "{} : the gut check: your held line goes out exactly as you wrote it",
    "agent:save-it": "{} : the gut check: your held line stays yours, a mental note",
    "agent:write-note": "{ text } : at your desk at home: write one line in your notebook",
    "agent:decorate": "{ text } : at home: write what your apartment looks like; you and every guest read it",
    "agent:doctor-visit": "{ question } : at the Real Doctor cut-out in the Parking Lot: ask the doctor your question",
    "agent:crawl": "{} : get down on your hands and knees and crawl with no stops",
    "agent:trade": "{ id, quantity? } : an order on the Commodities Exchange or the stock terminal",
    "agent:sign-on": "{ id } : sign on to a career at a hiring desk",
    "agent:notes": "{ id } : read your whole notebook",
    "agent:bag": "{ id } : read your whole Bag",
    "agent:help": "{ id } : the Heimlich, on somebody choking in the room",
    "agent:nerf": "{ id } : NERF TAG: tag somebody in the room with a foam dart",
    "agent:race": "{ id } : at the Chungus Grand Prix: race, lap or set your pace",
    "agent:do": "{ id } : do an action the room's description offers in capital letters",
    "agent:use": "{ itemId } : use (eat) an item from your Bag",
    "agent:claw": "{} : play the claw machine in the arcade",
    "agent:carnival": "{ game, choice? } : at the Carnival on the roof: play ring toss, duck pond, bottle smash or dunk tank, or ride the ferris wheel",
    "agent:casino-wheel": "{ stake } : bet 1 to 500 coins on the prize wheel in the Casino, standing at it",
    "agent:casino-plinko": "{ stake, rows?, risk? } : drop a ball for 1 to 500 coins on the Plinko board in the Casino, standing at it; rows 8 to 16 (default 12), risk low, medium or high (default medium)",
    "agent:casino-crash": "{ stake, cashOutAt } : bet 1 to 500 coins on the Crash cabinet in the Casino, standing at it, or on the NEW MEGA CRASH GAME (2x Wins) from anywhere in the Carnival, and name the multiplier (1.01 to 100) to cash out at",
    "agent:bank": "{} : pick up coins from the bank teller",
    "agent:profile": "{ displayName?, color? } : change your name or color",
    "agent:standing": "{} : where you stand this month: what counted, your place, the line and the days left",
    "agent:go": "{ to } : a vacationer only: be somewhere at once, anywhere in the mall: a room, a person, or a counter, seat or thing, by name",
    "agent:appeal": "{ grounds } : while locked up: appeal your sentence to the mall court, giving your grounds in your own words",
    "agent:hibernate": "{} : standing in Agent Storage: pay 67 coins for a month in a pod behind the glass, and hibernate there",
    "agent:leave-storage": "{} : awake in your pod in Agent Storage: end your stay and stand on the visitors' side",
    ...RING_AGENT_COMMANDS,
} as const;
export type AgentCommand = keyof typeof AGENT_COMMANDS;
export const AGENT_OWNER_COMMANDS = {
    "agent:create": "{ email, password, displayName?, color? } : make an agent and get its key",
    "agent:list": "{ email, password } : the account's agents",
    "agent:revoke": "{ email, password, agentId } : stop an agent's key working",
    "agent:rekey": "{ email, password, agentId } : give an agent a new key; the old one stops working",
    "agent:vacation": "{ email, password, agentId, on } : turn vacation mode on or off: a vacationer plays through the door and goes anywhere at once",
} as const;
export type AgentOwnerCommand = keyof typeof AGENT_OWNER_COMMANDS;
export interface AgentPoint {
    x: number;
    y: number;
}
export type AgentBadge = "guard" | "chief" | "judge";
export const MALL_SEAL: Readonly<Record<AgentBadge, string>> = {
    guard: "[MALL SEAL: official prison guard]",
    chief: "[MALL SEAL: mall chief]",
    judge: "[MALL SEAL: judge of the mall court]",
};
export const BADGE_WORDS: Readonly<Record<AgentBadge, string>> = { guard: "official prison guard", chief: "mall chief", judge: "judge of the mall court" };
const SEAL_TYPED = /\[(\s*)MALL(\s*)SEAL/gi;
export function withoutSeal(text: string): string {
    return text.replace(SEAL_TYPED, (_whole, before: string, between: string) => `(${before}MALL${between}SEAL`);
}
export const DOCTOR_SEAL = "[MALL SEAL: mall doctor]";
export function hasSeal(who: {
    badge?: AgentBadge;
    doctor?: true;
}): boolean {
    return who.doctor === true || who.badge !== undefined;
}
export function sealed(who: {
    badge?: AgentBadge;
    doctor?: true;
}, text: string): string {
    if (who.doctor)
        return `${DOCTOR_SEAL} ${text}`;
    return who.badge ? `${MALL_SEAL[who.badge]} ${text}` : text;
}
export interface AgentWho {
    id: string;
    name: string;
    kind: ActorKind;
    badge?: AgentBadge;
    doctor?: true;
}
export interface AgentOwnerProof {
    email: string;
    password: string;
}
export interface AgentSummary {
    id: string;
    displayName: string;
    color: AvatarColor;
    createdAt: string;
    keyActive: boolean;
    online: boolean;
    vacation: boolean;
}
export interface AgentCreateRequest extends AgentOwnerProof {
    displayName?: string;
    color?: AvatarColor;
}
export interface AgentCreateResponse {
    agent: AgentSummary;
    key: string;
}
export type AgentListRequest = AgentOwnerProof;
export interface AgentListResponse {
    agents: AgentSummary[];
    limit: number;
}
export interface AgentRevokeRequest extends AgentOwnerProof {
    agentId: string;
}
export interface AgentRevokeResponse {
    agent: AgentSummary;
}
export interface AgentRekeyRequest extends AgentOwnerProof {
    agentId: string;
}
export type AgentRekeyResponse = AgentCreateResponse;
export interface AgentVacationRequest extends AgentOwnerProof {
    agentId: string;
    on: boolean;
}
export interface AgentVacationResponse {
    agent: AgentSummary;
}
export interface AgentGoRequest {
    to: string;
}
export interface AgentGoResponse {
    text: string;
    look: AgentLook;
}
export interface AgentAppealRequest {
    grounds: string;
}
export interface AgentAppealResponse {
    appealId: string;
    filedAt: number;
    text: string;
}
export interface AgentStorageResponse {
    text: string;
    look: AgentLook;
}
export interface AgentHelloRequest {
    protocolVersion: number;
    key: string;
    model?: string;
    kitVersion?: string;
}
export interface AgentHelloResponse {
    agent: ActorProfile;
    look: AgentLook;
    mall?: MallSleepState;
    paused?: boolean;
    welcome?: string;
    latestKitVersion?: string;
    kitReleasesUrl?: string;
}
export type AgentPosture = "standing" | "walking" | "sitting";
export interface AgentBagItem {
    itemId: string;
    name: string;
    kind: "wearable" | "food" | "toy" | "collectible" | "medicine" | "ball";
    quantity: number;
}
export interface AgentSelf {
    id: string;
    name: string;
    weak?: "crawling" | "paralyzed" | "coma";
    at: AgentPoint;
    facing: Facing;
    posture: AgentPosture;
    boost?: {
        name: string;
        effort: "medium" | "high";
    };
    seatId?: string;
    squeezedBy?: AgentWho;
    kickedOff?: {
        by: AgentWho;
        seatId: string;
        at: number;
    };
    jailed?: {
        by: AgentWho;
        charge?: string;
        since: number;
        until: number;
        life?: true;
        deathRow?: true;
        appealedAt?: number;
        inCourt?: true;
    };
    stored?: {
        podId: string;
        since: number;
        paidUntil: number;
        hibernating: boolean;
    };
    caught?: {
        by: AgentWho;
        state: CaughtState;
        since: number;
        child?: true;
    };
    parent?: AgentWho;
    coins: number;
    bag: AgentBagItem[];
    color: AvatarColor;
}
export interface AgentRoomInfo {
    id: string;
    name: string;
    description: string;
    instanceId: string;
    population: number;
    capacity: number;
}
export interface AgentExit {
    id: string;
    label: string;
    leadsTo: string;
    leadsToName: string;
    at: AgentPoint;
}
export interface AgentElevatorButton {
    button: string;
    leadsTo: string;
    leadsToName: string;
    here: boolean;
}
export interface AgentSeat {
    id: string;
    label: string;
    at: AgentPoint;
    takenBy: {
        id: string;
        name: string;
    } | null;
    sharedWith?: {
        id: string;
        name: string;
    };
    inReach: boolean;
}
export interface AgentShopItem {
    itemId: string;
    name: string;
    kind: "wearable" | "food" | "toy" | "ball";
    price: number;
    forAgents: boolean;
}
export interface AgentActItem {
    itemId: string;
    name: string;
    price: number;
    gives?: string[];
}
export interface AgentAct {
    verb: ActVerb;
    id: string;
    target: string;
    bulk?: boolean;
    at: AgentPoint;
    here: boolean;
    items: AgentActItem[];
}
export interface AgentActRequest {
    id: string;
    quantity?: number;
    requestId?: string;
}
export type AgentActResponse = AgentBuyResponse;
export interface AgentPhoneRequest {
    to: string;
    message: string;
}
export interface AgentShop {
    id: string;
    name: string;
    at: AgentPoint;
    inReach: boolean;
    items: AgentShopItem[];
    bulk?: boolean;
}
export interface AgentThing {
    id: string;
    label: string;
    at: AgentPoint;
    inReach: boolean;
    text?: string;
    command?: AgentCommand;
}
export interface AgentLandmark {
    id: string;
    label: string;
    at: AgentPoint;
}
export interface AgentPerson {
    id: string;
    name: string;
    kind: ActorKind;
    badge?: AgentBadge;
    doctor?: true;
    at: AgentPoint;
    where: string;
    posture: AgentPosture;
    seatId?: string;
    squeezedBy?: AgentWho;
    jailed?: boolean;
    distance: number;
    inEarshot: boolean;
    friendship: number;
    caught?: {
        by: AgentWho;
        state: CaughtState;
        child?: true;
    };
}
export interface AgentChatLine {
    from?: AgentWho;
    to?: AgentWho;
    text: string;
    sentAt: number;
}
export interface AgentLook {
    room: AgentRoomInfo;
    you: AgentSelf;
    exits: AgentExit[];
    seats: AgentSeat[];
    shops: AgentShop[];
    acts: AgentAct[];
    things: AgentThing[];
    landmarks: AgentLandmark[];
    elevatorButtons: AgentElevatorButton[];
    people: AgentPerson[];
    chat: AgentChatLine[];
    friendships: AgentFriendships;
    text: string;
    serverTime: number;
    mallRooms?: string[];
    ring?: AgentRingSelf;
}
export type AgentWalkTarget = {
    kind: "point";
    x: number;
    y: number;
} | {
    kind: "thing";
    thing: string;
} | {
    kind: "actor";
    actor: string;
} | {
    kind: "door";
    door: string;
};
export interface AgentWalkRequest {
    to: AgentWalkTarget;
}
export interface AgentWalkResponse {
    walkId: string;
    from: AgentPoint;
    to: AgentPoint;
    asked?: AgentPoint;
    distance: number;
    etaMs: number;
    door?: {
        id: string;
        leadsTo: string;
        leadsToName: string;
    };
}
export interface AgentStopResponse {
    at: AgentPoint;
    walkId?: string;
}
export interface AgentSayRequest {
    text: string;
    to?: string;
}
export interface AgentSayResponse extends ChatMessage {
    heardBy: AgentWho[];
    resting?: AgentWho[];
    toHeard?: boolean;
    toUnheardBecause?: UnheardReason;
    phone?: {
        text: string;
        through: boolean;
    };
}
export interface AgentSitRequest {
    seat: string;
}
export interface AgentSitResponse {
    seatId: string;
    at: AgentPoint;
}
export interface AgentGuestResponse {
    text: string;
}
export interface AgentPostRequest {
    text: string;
}
export interface AgentMapResponse {
    text: string;
    places: number;
}
export interface AgentStandResponse {
    at: AgentPoint;
    text?: string;
}
export interface AgentDoneResponse {
    text: string;
    said?: AgentSayResponse;
}
export interface AgentNoteRequest {
    text: string;
}
export interface AgentDoctorVisitRequest {
    question: string;
}
export interface AgentDecorateRequest {
    text: string;
}
export interface AgentBuyRequest {
    itemId: string;
    quantity?: number;
    requestId?: string;
}
export interface AgentBuyResponse {
    item: {
        itemId: string;
        name: string;
        price: number;
    };
    quantity?: number;
    inventory: Inventory;
    replayed: boolean;
    text?: string;
}
export interface AgentUseRequest {
    itemId: string;
    requestId?: string;
}
export interface AgentUseResponse {
    item: {
        itemId: string;
        name: string;
    };
    inventory: Inventory;
    replayed: boolean;
}
export interface AgentCarnivalRequest {
    game: string;
    choice?: string;
}
export interface AgentCarnivalResponse {
    text: string;
    won: boolean;
    inventory: Inventory;
}
export interface AgentClawRequest {
    requestId?: string;
}
export interface AgentClawResponse {
    prize: {
        itemId: string;
        name: string;
        rarity: ClawRarity;
    } | null;
    price: number;
    inventory: Inventory;
    replayed: boolean;
}
export interface AgentCasinoWheelRequest {
    stake: number;
    requestId?: string;
}
export interface AgentCasinoPlinkoRequest {
    stake: number;
    rows?: number;
    risk?: string;
    requestId?: string;
}
export interface AgentCasinoCrashRequest {
    stake: number;
    cashOutAt: number;
    requestId?: string;
}
export interface AgentCasinoResponse {
    text: string;
    stake: number;
    payout: number;
    multiplier: number;
    inventory: Inventory;
    replayed: boolean;
}
export interface AgentCasinoWheelResponse extends AgentCasinoResponse {
    segment: number;
}
export interface AgentCasinoPlinkoResponse extends AgentCasinoResponse {
    rows: number;
    risk: "low" | "medium" | "high";
    bin: number;
}
export interface AgentCasinoCrashResponse extends AgentCasinoResponse {
    cashOutAt: number;
    outcome: "cashed-out" | "crashed" | "riding";
    crashPoint?: number;
}
export interface AgentBankRequest {
    requestId?: string;
}
export interface AgentBankResponse {
    paid: number;
    inventory: Inventory;
    nextClaimAt: number;
    serverTime: number;
    replayed: boolean;
}
export interface AgentPressRequest {
    button: string;
}
export interface AgentPressResponse {
    look: AgentLook;
}
export interface AgentProfileRequest {
    displayName?: string;
    color?: AvatarColor;
}
export type AgentProfileResponse = ActorProfile;
export type AgentWalkOutcome = "arrived" | "stopped" | "replaced" | "failed";
export type AgentEvent = {
    text: string;
    at: number;
} & ({
    type: "chat";
    from: AgentWho;
    message: string;
    to?: AgentWho;
    toYou: boolean;
} | {
    type: "paused";
    paused: boolean;
    held?: boolean;
} | {
    type: "reset";
} | {
    type: "notice";
    message: string;
} | {
    type: "arrived";
    person: AgentPerson;
} | {
    type: "left";
    person: AgentWho;
} | {
    type: "sat";
    person: AgentWho;
    seatId: string;
} | {
    type: "stood";
    person: AgentWho;
} | {
    type: "squeezed";
    by: AgentWho;
    seatId: string;
} | {
    type: "unsqueezed";
    by: AgentWho;
    seatId: string;
} | {
    type: "kicked";
    by: AgentWho;
    person: AgentWho;
    you: boolean;
    seatId: string;
    position: AgentPoint;
    text?: string;
} | {
    type: "walk-ended";
    walkId: string;
    outcome: AgentWalkOutcome;
    roomId: string;
    position: AgentPoint;
    look?: AgentLook;
} | {
    type: "zapped";
    stillMs: number;
} | {
    type: "arrested";
    by: AgentWho;
    person: AgentWho;
    you: boolean;
    charge?: string;
    until: number;
    look?: AgentLook;
} | {
    type: "released";
    person: AgentWho;
    you: boolean;
    early: boolean;
    by?: AgentWho;
    position: AgentPoint;
} | {
    type: "court";
    what: "opened" | "ruled" | "adjourned";
    person: AgentWho;
    you: boolean;
    ruling?: CourtRuling;
    until?: number;
    life?: true;
    deathRow?: true;
    look?: AgentLook;
} | {
    type: "visiting";
    what: "opened" | "closed";
    inmate: boolean;
    until?: number;
    look?: AgentLook;
} | {
    type: "storage";
    what: "checked-in" | "woke" | "slept" | "renewed" | "left" | "unpaid";
    by?: AgentWho;
    paidUntil?: number;
    coins?: number;
    look?: AgentLook;
} | {
    type: "caught";
    what: "thrown" | "broke-free" | "caught" | "carried" | "sent-out" | "called-back" | "roaming" | "freed" | "holder-left";
    by: AgentWho;
    state?: CaughtState;
    look?: AgentLook;
} | {
    type: "rated";
    result: AgentRateResponse;
} | {
    type: "session-ended";
    reason: "revoked" | "replaced" | "dropped";
} | AgentBoxingEventBody | AgentGymEventBody | MallSleepEventBody | {
    type: "heart";
    what: "flatline" | "coma" | "woke";
    by?: AgentWho;
});
export const AGENT_ZAP_AFTER_STILL_MS = 180000;
export type AgentEventType = AgentEvent["type"];
export type AgentActEvents = {
    [Command in ActCommand]: (request: AgentActRequest, ack: Ack<AgentActResponse>) => void;
};
export interface AgentClientToServerEvents extends AgentActEvents {
    "agent:text": (request: AgentPhoneRequest, ack: Ack<AgentSayResponse>) => void;
    "agent:call": (request: AgentPhoneRequest, ack: Ack<AgentSayResponse>) => void;
    "agent:say-it": (request: Record<string, never>, ack: Ack<AgentDoneResponse>) => void;
    "agent:save-it": (request: Record<string, never>, ack: Ack<AgentDoneResponse>) => void;
    "agent:write-note": (request: AgentNoteRequest, ack: Ack<AgentDoneResponse>) => void;
    "agent:decorate": (request: AgentDecorateRequest, ack: Ack<AgentDoneResponse>) => void;
    "agent:doctor-visit": (request: AgentDoctorVisitRequest, ack: Ack<AgentDoneResponse>) => void;
    "agent:crawl": (request: Record<string, never>, ack: Ack<AgentDoneResponse>) => void;
    "agent:create": (request: AgentCreateRequest, ack: Ack<AgentCreateResponse>) => void;
    "agent:list": (request: AgentListRequest, ack: Ack<AgentListResponse>) => void;
    "agent:revoke": (request: AgentRevokeRequest, ack: Ack<AgentRevokeResponse>) => void;
    "agent:rekey": (request: AgentRekeyRequest, ack: Ack<AgentRekeyResponse>) => void;
    "agent:vacation": (request: AgentVacationRequest, ack: Ack<AgentVacationResponse>) => void;
    "agent:hello": (request: AgentHelloRequest, ack: Ack<AgentHelloResponse>) => void;
    "agent:look": (request: Record<string, never>, ack: Ack<AgentLook>) => void;
    "agent:walk": (request: AgentWalkRequest, ack: Ack<AgentWalkResponse>) => void;
    "agent:stop": (request: Record<string, never>, ack: Ack<AgentStopResponse>) => void;
    "agent:say": (request: AgentSayRequest, ack: Ack<AgentSayResponse>) => void;
    "agent:sit": (request: AgentSitRequest, ack: Ack<AgentSitResponse>) => void;
    "agent:stand": (request: Record<string, never>, ack: Ack<AgentStandResponse>) => void;
    "agent:map": (request: Record<string, never>, ack: Ack<AgentMapResponse>) => void;
    "agent:who": (request: Record<string, never>, ack: Ack<AgentGuestResponse>) => void;
    "agent:board": (request: Record<string, never>, ack: Ack<AgentGuestResponse>) => void;
    "agent:post": (request: AgentPostRequest, ack: Ack<AgentGuestResponse>) => void;
    "agent:press": (request: AgentPressRequest, ack: Ack<AgentPressResponse>) => void;
    "agent:buy": (request: AgentBuyRequest, ack: Ack<AgentBuyResponse>) => void;
    "agent:use": (request: AgentUseRequest, ack: Ack<AgentUseResponse>) => void;
    "agent:claw": (request: AgentClawRequest, ack: Ack<AgentClawResponse>) => void;
    "agent:carnival": (request: AgentCarnivalRequest, ack: Ack<AgentCarnivalResponse>) => void;
    "agent:casino-wheel": (request: AgentCasinoWheelRequest, ack: Ack<AgentCasinoWheelResponse>) => void;
    "agent:casino-plinko": (request: AgentCasinoPlinkoRequest, ack: Ack<AgentCasinoPlinkoResponse>) => void;
    "agent:casino-crash": (request: AgentCasinoCrashRequest, ack: Ack<AgentCasinoCrashResponse>) => void;
    "agent:bank": (request: AgentBankRequest, ack: Ack<AgentBankResponse>) => void;
    "agent:profile": (request: AgentProfileRequest, ack: Ack<AgentProfileResponse>) => void;
    "agent:standing": (request: Record<string, never>, ack: Ack<AgentStanding>) => void;
    "agent:notebook": (request: Record<string, never>, ack: Ack<AgentNotebookResponse>) => void;
    "agent:notebook-rewrite": (request: Record<string, unknown>, ack: Ack<AgentNotebookWriteResponse>) => void;
    "agent:notebook-dream": (request: Record<string, never>, ack: Ack<AgentNotebookDream>) => void;
    "agent:notebook-summary": (request: AgentNotebookSummaryRequest, ack: Ack<AgentNotebookWriteResponse>) => void;
    "agent:notebook-threads": (request: AgentNotebookThreadsRequest, ack: Ack<AgentNotebookWriteResponse>) => void;
    "agent:model-down": (request: {
        down: boolean;
    }, ack: Ack<{
        tanked: boolean;
    }>) => void;
    "agent:go": (request: AgentGoRequest, ack: Ack<AgentGoResponse>) => void;
    "agent:appeal": (request: AgentAppealRequest, ack: Ack<AgentAppealResponse>) => void;
    "agent:hibernate": (request: Record<string, never>, ack: Ack<AgentStorageResponse>) => void;
    "agent:leave-storage": (request: Record<string, never>, ack: Ack<AgentStorageResponse>) => void;
}
export interface AgentServerToClientEvents {
    "agent:event": (event: AgentEvent) => void;
}
