import type { Inventory, PurchaseRequest, PurchaseResponse, RoomNoticeEvent, UseItemRequest, UseItemResponse } from "./catalog.js";
import type { Pose, SeatKickedEvent, SitRequest, SitResponse, StandRequest } from "./seats.js";
import type { BankAccountsResponse, BankClaimRequest, BankClaimResponse, BankMoveRequest, BankMoveResponse, BankStatus } from "./bank.js";
import type { FirstDayRewardResponse, GuideSyncRequest, GuideSyncResponse } from "./guide.js";
import type { BlingWorn } from "./bling.js";
import type { ActorFlungEvent, ApartmentDoorsResponse, ApartmentRentResponse, CityFlungRequest } from "./city.js";
import type { ActorDroppedEvent, CityDroppedRequest, ParkBlastEvent, ParkBlastOverEvent, ParkScarResponse } from "./heli.js";
import type { StockBoard } from "./stocks.js";
import type { CommodityBoard, CommodityCloseRequest, CommodityCloseResponse } from "./commodities.js";
import type { ChungusAsleepEvent } from "./mallSleep.js";
import type { ClawGrabRequest, ClawGrabResponse } from "./claw.js";
import type { CarnivalPlayRequest, CarnivalPlayResponse } from "./carnival.js";
import type { CasinoClientToServerEvents, CasinoCrashEvent, CasinoServerToClientEvents } from "./casino.js";
import type { AccountForgotRequest, AccountForgotResponse, AccountLoginRequest, AccountLoginResponse, AccountResetRequest, AccountResetResponse, AccountSignupRequest, AccountSignupResponse, AccountStatus, } from "./account.js";
import type { AgentClientToServerEvents, AgentServerToClientEvents } from "./agent.js";
import type { AgentTradeClientToServerEvents, TradeClientToServerEvents, TradeServerToClientEvents } from "./trade.js";
import type { AgentActivityPage, AgentFeedRequest, AgentMessagesPage } from "./activity.js";
import { HEELYS_COLORS } from "./heelys.js";
import type { DeceasedBody, PrisonArrestedEvent, PrisonArrestRequest, PrisonForfeitsResponse, PrisonPilferRequest, PrisonPilferResponse, PrisonOrderRequest, PrisonOrderResponse, PrisonRobRequest, PrisonRobResponse, PrisonPickpocketRequest, PrisonPickpocketResponse, PrisonTurnOffRequest, PrisonTurnOffResponse, PrisonAgentsResponse, PrisonPauseRequest, PrisonResetRequest, PrisonResetResponse, PrisonPauseResponse, PrisonAlarmRequest, PrisonAlarmResponse, PrisonChokingRequest, PrisonChokingResponse, PrisonGhostRequest, PrisonGhostResponse, PrisonOffRecordRequest, PrisonOffRecordResponse, PrisonExchangeLockRequest, PrisonExchangeLockResponse, PrisonBugRequest, PrisonBugResponse, PrisonLootRequest, PrisonLootResponse, PrisonMoveBodyRequest, PrisonLastWordsRequest, PrisonBodyResponse, PrisonArrestResponse, PrisonReleasedEvent, PrisonReleaseRequest, PrisonReleaseResponse, } from "./prison.js";
import type { UnheardReason } from "./hearing.js";
import type { GuardClientToServerEvents, GuardServerToClientEvents, GuardStatus } from "./guards.js";
import type { ImportClientToServerEvents } from "./imports.js";
import type { CourtClientToServerEvents, CourtServerToClientEvents } from "./court.js";
import type { CellClientToServerEvents, CellServerToClientEvents } from "./cell.js";
import type { VisitingClientToServerEvents, VisitingServerToClientEvents, VisitingState } from "./visiting.js";
import type { StorageClientToServerEvents, StorageServerToClientEvents } from "./storage.js";
import type { SheolClientToServerEvents, SheolServerToClientEvents } from "./sheol.js";
import type { UndergroundClientToServerEvents, UndergroundServerToClientEvents } from "./underground.js";
import type { SuiteClientToServerEvents, SuiteRoomState, SuiteServerToClientEvents, SuiteStatus } from "./suites.js";
import type { SolitaryClientToServerEvents } from "./solitary.js";
import type { MuseumClientToServerEvents, MuseumExhibit } from "./museum.js";
import type { FriendshipClientToServerEvents, FriendshipServerToClientEvents } from "./friendship.js";
import type { ActorCaught, CatchClientToServerEvents, CatchServerToClientEvents } from "./catch.js";
import type { BirthsClientToServerEvents, BirthsServerToClientEvents } from "./births.js";
import type { MkultraClientToServerEvents, MkultraServerToClientEvents } from "./mkultra.js";
import type { ChatGptClientToServerEvents } from "./chatgpt.js";
import type { ElevatorClientToServerEvents, ElevatorServerToClientEvents } from "./elevator.js";
import type { HoldClientToServerEvents } from "./hold.js";
import type { PalantirClientToServerEvents, PalantirServerToClientEvents } from "./palantir.js";
import type { ActorWorkout, FitnessClientToServerEvents } from "./fitness.js";
import type { ActorBoxing, RingClientToServerEvents, RingServerToClientEvents } from "./boxing.js";
import type { ActorWeak, DefibClientToServerEvents } from "./weak.js";
import type { ShootClientToServerEvents } from "./nerf.js";
import type { MemorialWatchClientToServerEvents } from "./memorialWatch.js";
import type { NoticeClientToServerEvents } from "./notices.js";
import type { Costume, CostumeSetRequest, PersonaSwitchRequest, PersonaSwitchResponse, DoctorForceFeedRequest, DoctorForceFeedResponse, DoctorVitalsRequest, DoctorVitalsResponse, DoctorXanaxRequest, DoctorXanaxResponse } from "./doctor.js";
export * from "./catalog.js";
export * from "./notices.js";
export * from "./seats.js";
export * from "./bank.js";
export * from "./voucher.js";
export * from "./guide.js";
export * from "./claw.js";
export * from "./carnival.js";
export * from "./clawTent.js";
export * from "./clawPile.js";
export * from "./coinPusher.js";
export * from "./bagLook.js";
export * from "./bling.js";
export * from "./gameClock.js";
export * from "./market.js";
export * from "./news.js";
export * from "./city.js";
export * from "./homeWords.js";
export * from "./race.js";
export * from "./chunglets.js";
export * from "./corpseProp.js";
export * from "./boost.js";
export * from "./heli.js";
export * from "./careers.js";
export * from "./fat.js";
export * from "./stocks.js";
export * from "./commodities.js";
export * from "./grease.js";
export * from "./shackles.js";
export * from "./casino.js";
export * from "./account.js";
export * from "./heelys.js";
export * from "./agent.js";
export * from "./bodies.js";
export * from "./elevator.js";
export * from "./hold.js";
export * from "./palantir.js";
export * from "./palantirLog.js";
export * from "./activity.js";
export * from "./standing.js";
export * from "./prison.js";
export * from "./hearing.js";
export * from "./trade.js";
export * from "./guards.js";
export * from "./imports.js";
export * from "./court.js";
export * from "./visiting.js";
export * from "./storage.js";
export * from "./sheol.js";
export * from "./quests.js";
export * from "./questCheck.js";
export * from "./questRules.js";
export * from "./stealth.js";
export * from "./astral.js";
export * from "./underground.js";
export * from "./undergroundRooms.js";
export * from "./undercity.js";
export * from "./agartha.js";
export * from "./convergence.js";
export * from "./undergroundContent.js";
export * from "./suites.js";
export * from "./solitary.js";
export * from "./museum.js";
export * from "./doctor.js";
export * from "./friendship.js";
export * from "./catch.js";
export * from "./births.js";
export * from "./mkultra.js";
export * from "./chatgpt.js";
export * from "./mallSleep.js";
export * from "./fitness.js";
export * from "./boxing.js";
export * from "./weak.js";
export * from "./memorialWatch.js";
export * from "./home.js";
export * from "./cell.js";
export * from "./verbs.js";
export * from "./choke.js";
export * from "./backroomsMaze.js";
export * from "./backroomsWords.js";
export * from "./backrooms.js";
export * from "./dongboard.js";
export * from "./deeds.js";
export * from "./godEmperor.js";
export * from "./nerf.js";
export * from "./zapMention.js";
export * from "./halfScooter.js";
import type { ActorCoughedEvent } from "./choke.js";
import type { ActorShotEvent } from "./nerf.js";
import type { HomeActRequest, HomeActResponse, HomeState } from "./home.js";
import type { FirmFireRequest, FirmFireResponse } from "./careers.js";
export const PROTOCOL_VERSION = 2;
export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const CHAT_MAX_LENGTH = 160;
export const DEFAULT_INSTANCE_CAPACITY = 24;
export const AVATAR_COLORS = [
    "#f5e8ce",
    "#9bd4bd",
    "#e77965",
    "#8fc8e8",
    "#c4a7e7",
] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];
export const APPEARANCE_OPTIONS = {
    fur: [
        { id: "grey", label: "Grey", hex: "#b7bcc0" },
        { id: "white", label: "White", hex: "#f7f5ef" },
        { id: "brown", label: "Brown", hex: "#a5754f" },
        { id: "black", label: "Black", hex: "#4a4f57" },
        { id: "pink", label: "Pink", hex: "#f0a9b8" },
        { id: "blue", label: "Blue", hex: "#8fc8e8" },
    ],
    hoodie: [
        { id: "coral", label: "Coral", hex: "#e77965" },
        { id: "teal", label: "Teal", hex: "#2f9c95" },
        { id: "yellow", label: "Yellow", hex: "#e6b861" },
        { id: "lavender", label: "Lavender", hex: "#c4a7e7" },
        { id: "navy", label: "Navy", hex: "#2f4a78" },
        { id: "black", label: "Black", hex: "#3a3f47" },
        { id: "white", label: "White", hex: "#f7f5ef" },
    ],
    shorts: [
        { id: "teal", label: "Teal", hex: "#2f9c95" },
        { id: "navy", label: "Navy", hex: "#2f4a78" },
        { id: "black", label: "Black", hex: "#3a3f47" },
        { id: "khaki", label: "Khaki", hex: "#c2ab7c" },
        { id: "coral", label: "Coral", hex: "#e77965" },
        { id: "lavender", label: "Lavender", hex: "#c4a7e7" },
    ],
    shoes: [
        { id: "cream", label: "Cream", hex: "#f0dcb4" },
        { id: "white", label: "White", hex: "#fbfbf8" },
        { id: "black", label: "Black", hex: "#3a3f47" },
        { id: "red", label: "Red", hex: "#cf4a42" },
        { id: "teal", label: "Teal", hex: "#2f9c95" },
        { id: HEELYS_COLORS[0].option, label: HEELYS_COLORS[0].name, hex: HEELYS_COLORS[0].hex },
        { id: HEELYS_COLORS[1].option, label: HEELYS_COLORS[1].name, hex: HEELYS_COLORS[1].hex },
        { id: HEELYS_COLORS[2].option, label: HEELYS_COLORS[2].name, hex: HEELYS_COLORS[2].hex },
        { id: HEELYS_COLORS[3].option, label: HEELYS_COLORS[3].name, hex: HEELYS_COLORS[3].hex },
        { id: HEELYS_COLORS[4].option, label: HEELYS_COLORS[4].name, hex: HEELYS_COLORS[4].hex },
        { id: HEELYS_COLORS[5].option, label: HEELYS_COLORS[5].name, hex: HEELYS_COLORS[5].hex },
        { id: HEELYS_COLORS[6].option, label: HEELYS_COLORS[6].name, hex: HEELYS_COLORS[6].hex },
    ],
    hat: [
        { id: "none", label: "No hat" },
        { id: "cap", label: "Cap" },
        { id: "beanie", label: "Beanie" },
        { id: "crown", label: "Crown" },
        { id: "party", label: "Party hat" },
    ],
    glasses: [
        { id: "none", label: "No glasses" },
        { id: "shades", label: "Shades" },
        { id: "round", label: "Round" },
    ],
} as const;
export type AppearanceSlot = keyof typeof APPEARANCE_OPTIONS;
export type AvatarAppearance = {
    [Slot in AppearanceSlot]: (typeof APPEARANCE_OPTIONS)[Slot][number]["id"];
};
export const APPEARANCE_SLOTS = Object.keys(APPEARANCE_OPTIONS) as AppearanceSlot[];
export const DEFAULT_APPEARANCE: AvatarAppearance = {
    fur: APPEARANCE_OPTIONS.fur[0].id,
    hoodie: APPEARANCE_OPTIONS.hoodie[0].id,
    shorts: APPEARANCE_OPTIONS.shorts[0].id,
    shoes: APPEARANCE_OPTIONS.shoes[0].id,
    hat: APPEARANCE_OPTIONS.hat[0].id,
    glasses: APPEARANCE_OPTIONS.glasses[0].id,
};
export type ActorKind = "human" | "agent";
export type Facing = "up" | "down" | "left" | "right";
export interface ActorProfile {
    id: string;
    kind: ActorKind;
    displayName: string;
    color: AvatarColor;
    appearance: AvatarAppearance;
    costume?: Costume;
}
export interface ActorCredentials {
    actorId: string;
    token: string;
}
export interface ActorState extends ActorProfile {
    locationId: string;
    instanceId: string;
    x: number;
    y: number;
    facing: Facing;
    moving: boolean;
    pose?: Pose;
    seatId?: string;
    squeezedBy?: string;
    jailedUntil?: number;
    jailCharge?: string;
    jailedForLife?: true;
    jailedDeathRow?: true;
    jailedSolitary?: true;
    jailedBy?: string;
    storagePod?: string;
    hibernating?: true;
    tank?: string;
    caught?: ActorCaught;
    workout?: ActorWorkout;
    boxing?: ActorBoxing;
    champion?: true;
    drunk?: 1 | 2 | 3;
    visions?: true;
    weak?: ActorWeak;
    heelys?: true;
    burning?: true;
    charred?: true;
    halved?: true;
    burger?: true;
    vomiting?: true;
    glass?: true;
    dragging?: import("./corpseProp.js").DraggedCorpse;
    dongboard?: true;
    backrooms?: import("./backrooms.js").ActorBackrooms;
    ghost?: true;
    heavy?: true;
    snagged?: true;
    fat?: true;
    mobility?: true;
    vacationer?: true;
    crawls?: true;
    choking?: true;
    lollipop?: true;
    koBelt?: true;
    godStar?: true;
    bling?: BlingWorn;
    rankTitle?: string;
    sneaking?: boolean;
    flying?: boolean;
    heelysHex?: string;
    plea?: string;
}
export interface SessionHelloRequest {
    protocolVersion: number;
    credentials?: ActorCredentials;
    displayName?: string;
    device?: string;
}
export interface SessionHelloResponse {
    actor: ActorProfile;
    token: string;
    cop: boolean;
    guard: boolean;
    card?: boolean;
    guardStatus: GuardStatus;
    guardApplicationsWaiting?: number;
    courtAppealsWaiting?: number;
    visiting?: VisitingState;
    suite?: SuiteStatus;
}
export interface ProfileUpdateRequest {
    displayName: string;
    color: AvatarColor;
    appearance?: AvatarAppearance;
}
export interface RoomJoinRequest {
    locationId: string;
    preferredInstanceId?: string;
    ownerId?: string;
    x: number;
    y: number;
    facing: Facing;
}
export interface RoomSnapshotEvent {
    locationId: string;
    instanceId: string;
    actors: ActorState[];
    serverTime: number;
    ownerId?: string;
    suite?: SuiteRoomState;
    deceased?: DeceasedBody[];
    museum?: MuseumExhibit;
    crash?: CasinoCrashEvent;
}
export interface MoveRequest {
    instanceId: string;
    x: number;
    y: number;
    facing: Facing;
    moving: boolean;
    sequence: number;
}
export interface ActorMovedEvent {
    actorId: string;
    instanceId: string;
    x: number;
    y: number;
    facing: Facing;
    moving: boolean;
    sequence: number;
}
export interface ActorLeftEvent {
    actorId: string;
    instanceId: string;
}
export interface ActorZappedEvent {
    instanceId: string;
    actorId: string;
}
export interface RoomPresenceEvent {
    locationId: string;
    instanceId: string;
    count: number;
    capacity: number;
}
export interface ChatSendRequest {
    instanceId: string;
    text: string;
    clientMessageId: string;
    toActorId?: string;
}
export interface ChatMessage {
    id: string;
    locationId: string;
    instanceId: string;
    actorId: string;
    displayName: string;
    text: string;
    sentAt: number;
    clientMessageId: string;
    toActorId?: string;
    toDisplayName?: string;
}
export interface ChatSendResponse extends ChatMessage {
    toHeard?: boolean;
    toUnheardBecause?: UnheardReason;
}
export interface AckError {
    code: "INVALID_SESSION" | "INVALID_REQUEST" | "RATE_LIMITED" | "REFUSED" | "INTERNAL_ERROR" | "DROPPED";
    message: string;
}
export type Ack<T> = (response: {
    ok: true;
    data: T;
} | {
    ok: false;
    error: AckError;
}) => void;
export interface ClientToServerEvents extends CellClientToServerEvents, ChatGptClientToServerEvents, PalantirClientToServerEvents, HoldClientToServerEvents, ElevatorClientToServerEvents, MkultraClientToServerEvents, AgentClientToServerEvents, AgentTradeClientToServerEvents, TradeClientToServerEvents, GuardClientToServerEvents, ImportClientToServerEvents, CourtClientToServerEvents, VisitingClientToServerEvents, StorageClientToServerEvents, SheolClientToServerEvents, UndergroundClientToServerEvents, SuiteClientToServerEvents, CasinoClientToServerEvents, SolitaryClientToServerEvents, MuseumClientToServerEvents, FriendshipClientToServerEvents, CatchClientToServerEvents, BirthsClientToServerEvents, FitnessClientToServerEvents, RingClientToServerEvents, DefibClientToServerEvents, ShootClientToServerEvents, MemorialWatchClientToServerEvents, NoticeClientToServerEvents {
    "session:hello": (request: SessionHelloRequest, ack: Ack<SessionHelloResponse>) => void;
    "profile:update": (request: ProfileUpdateRequest, ack: Ack<ActorProfile>) => void;
    "room:join": (request: RoomJoinRequest) => void;
    "actor:move": (request: MoveRequest) => void;
    "chungus:awake": (request: Record<string, never>) => void;
    "chat:send": (request: ChatSendRequest, ack: Ack<ChatSendResponse>) => void;
    "inventory:get": (request: Record<string, never>, ack: Ack<Inventory>) => void;
    "shop:buy": (request: PurchaseRequest, ack: Ack<PurchaseResponse>) => void;
    "item:use": (request: UseItemRequest, ack: Ack<UseItemResponse>) => void;
    "seat:sit": (request: SitRequest, ack: Ack<SitResponse>) => void;
    "seat:share": (request: SitRequest, ack: Ack<SitResponse>) => void;
    "seat:kick": (request: SitRequest, ack: Ack<SitResponse>) => void;
    "seat:stand": (request: StandRequest) => void;
    "activity:get": (request: AgentFeedRequest, ack: Ack<AgentActivityPage>) => void;
    "messages:get": (request: AgentFeedRequest, ack: Ack<AgentMessagesPage>) => void;
    "prison:arrest": (request: PrisonArrestRequest, ack: Ack<PrisonArrestResponse>) => void;
    "prison:release": (request: PrisonReleaseRequest, ack: Ack<PrisonReleaseResponse>) => void;
    "prison:forfeits": (request: Record<string, never>, ack: Ack<PrisonForfeitsResponse>) => void;
    "prison:pilfer": (request: PrisonPilferRequest, ack: Ack<PrisonPilferResponse>) => void;
    "prison:rob": (request: PrisonRobRequest, ack: Ack<PrisonRobResponse>) => void;
    "prison:pickpocket": (request: PrisonPickpocketRequest, ack: Ack<PrisonPickpocketResponse>) => void;
    "prison:turn-off": (request: PrisonTurnOffRequest, ack: Ack<PrisonTurnOffResponse>) => void;
    "prison:agents": (request: Record<string, never>, ack: Ack<PrisonAgentsResponse>) => void;
    "prison:pause": (request: PrisonPauseRequest, ack: Ack<PrisonPauseResponse>) => void;
    "prison:reset": (request: PrisonResetRequest, ack: Ack<PrisonResetResponse>) => void;
    "prison:ghost": (request: PrisonGhostRequest, ack: Ack<PrisonGhostResponse>) => void;
    "prison:off-record": (request: PrisonOffRecordRequest, ack: Ack<PrisonOffRecordResponse>) => void;
    "prison:exchange-lock": (request: PrisonExchangeLockRequest, ack: Ack<PrisonExchangeLockResponse>) => void;
    "prison:bug": (request: PrisonBugRequest, ack: Ack<PrisonBugResponse>) => void;
    "prison:alarm": (request: PrisonAlarmRequest, ack: Ack<PrisonAlarmResponse>) => void;
    "prison:choking": (request: PrisonChokingRequest, ack: Ack<PrisonChokingResponse>) => void;
    "prison:loot": (request: PrisonLootRequest, ack: Ack<PrisonLootResponse>) => void;
    "prison:move-body": (request: PrisonMoveBodyRequest, ack: Ack<PrisonBodyResponse>) => void;
    "prison:last-words": (request: PrisonLastWordsRequest, ack: Ack<PrisonBodyResponse>) => void;
    "apartment:doors": (request: Record<string, never>, ack: Ack<ApartmentDoorsResponse>) => void;
    "prison:order": (request: PrisonOrderRequest, ack: Ack<PrisonOrderResponse>) => void;
    "costume:set": (request: CostumeSetRequest, ack: Ack<ActorProfile>) => void;
    "persona:switch": (request: PersonaSwitchRequest, ack: Ack<PersonaSwitchResponse>) => void;
    "doctor:vitals": (request: DoctorVitalsRequest, ack: Ack<DoctorVitalsResponse>) => void;
    "doctor:xanax": (request: DoctorXanaxRequest, ack: Ack<DoctorXanaxResponse>) => void;
    "doctor:force-feed": (request: DoctorForceFeedRequest, ack: Ack<DoctorForceFeedResponse>) => void;
    "doctor:dongboard": (request: import("./dongboard.js").DoctorDongboardRequest, ack: Ack<import("./dongboard.js").DoctorDongboardResponse>) => void;
    "chunglets:rate": (request: Record<string, never>, ack: Ack<import("./chunglets.js").ChungletRateResponse>) => void;
    "chunglets:exchange": (request: import("./chunglets.js").ChungletExchangeRequest, ack: Ack<import("./chunglets.js").ChungletExchangeResponse>) => void;
    "corpse:drag": (request: import("./corpseProp.js").CorpseDragRequest, ack: Ack<import("./corpseProp.js").CorpseDragResponse>) => void;
    "prison:burger": (request: import("./dongboard.js").PrisonBurgerRequest, ack: Ack<import("./dongboard.js").PrisonBurgerResponse>) => void;
    "doctor:dongboard-off": (request: import("./dongboard.js").DoctorDongboardRequest, ack: Ack<import("./dongboard.js").DoctorDongboardOffResponse>) => void;
    "boost:force-feed": (request: import("./boost.js").BoostForceFeedRequest, ack: Ack<import("./boost.js").BoostForceFeedResponse>) => void;
    "claw:grab": (request: ClawGrabRequest, ack: Ack<ClawGrabResponse>) => void;
    "claw:pile": (request: import("./clawPile.js").ClawPileRequest, ack: Ack<import("./clawPile.js").ClawPileView>) => void;
    "pusher:state": (request: import("./coinPusher.js").PusherStateRequest, ack: Ack<import("./coinPusher.js").PusherState>) => void;
    "pusher:drop": (request: import("./coinPusher.js").PusherDropRequest, ack: Ack<import("./coinPusher.js").PusherDropResponse>) => void;
    "pusher:settle": (request: import("./coinPusher.js").PusherSettleRequest, ack: Ack<import("./coinPusher.js").PusherSettleResponse>) => void;
    "carnival:play": (request: CarnivalPlayRequest, ack: Ack<CarnivalPlayResponse>) => void;
    "bank:claim": (request: BankClaimRequest, ack: Ack<BankClaimResponse>) => void;
    "apartment:rent": (request: Record<string, never>, ack: Ack<ApartmentRentResponse>) => void;
    "home:state": (request: Record<string, never>, ack: Ack<HomeState>) => void;
    "home:act": (request: HomeActRequest, ack: Ack<HomeActResponse>) => void;
    "city:flung": (request: CityFlungRequest) => void;
    "stocks:board": (request: Record<string, never>, ack: Ack<StockBoard>) => void;
    "commodities:board": (request: Record<string, never>, ack: Ack<CommodityBoard>) => void;
    "commodities:close": (request: CommodityCloseRequest, ack: Ack<CommodityCloseResponse>) => void;
    "firm:fire": (request: FirmFireRequest, ack: Ack<FirmFireResponse>) => void;
    "stocks:ceo": (request: Record<string, never>, ack: Ack<StockBoard>) => void;
    "city:dropped": (request: CityDroppedRequest) => void;
    "park:scar": (request: Record<string, never>, ack: Ack<ParkScarResponse>) => void;
    "botsco:clean": (request: Record<string, never>, ack: Ack<import("./backrooms.js").BotscoCleanResponse>) => void;
    "race:join": (request: Record<string, never>, ack: Ack<import("./race.js").RaceJoinResponse>) => void;
    "race:state": (request: Record<string, never>, ack: Ack<import("./race.js").RaceStateEvent>) => void;
    "city:holes": (request: Record<string, never>, ack: Ack<import("./city.js").CityHolesEvent>) => void;
    "park:rolling": (request: {
        take: number;
    }) => void;
    "bank:status": (request: Record<string, never>, ack: Ack<BankStatus>) => void;
    "bank:accounts": (request: Record<string, never>, ack: Ack<BankAccountsResponse>) => void;
    "bank:move": (request: BankMoveRequest, ack: Ack<BankMoveResponse>) => void;
    "guide:first-day": (request: Record<string, never>, ack: Ack<FirstDayRewardResponse>) => void;
    "guide:sync": (request: GuideSyncRequest, ack: Ack<GuideSyncResponse>) => void;
    "account:status": (request: Record<string, never>, ack: Ack<AccountStatus>) => void;
    "account:signup": (request: AccountSignupRequest, ack: Ack<AccountSignupResponse>) => void;
    "account:login": (request: AccountLoginRequest, ack: Ack<AccountLoginResponse>) => void;
    "account:forgot": (request: AccountForgotRequest, ack: Ack<AccountForgotResponse>) => void;
    "account:reset": (request: AccountResetRequest, ack: Ack<AccountResetResponse>) => void;
}
export interface ServerToClientEvents extends CellServerToClientEvents, PalantirServerToClientEvents, ElevatorServerToClientEvents, MkultraServerToClientEvents, AgentServerToClientEvents, TradeServerToClientEvents, GuardServerToClientEvents, CourtServerToClientEvents, VisitingServerToClientEvents, StorageServerToClientEvents, SheolServerToClientEvents, UndergroundServerToClientEvents, SuiteServerToClientEvents, CasinoServerToClientEvents, FriendshipServerToClientEvents, CatchServerToClientEvents, BirthsServerToClientEvents, RingServerToClientEvents {
    "room:snapshot": (event: RoomSnapshotEvent) => void;
    "chungus:asleep": (event: ChungusAsleepEvent) => void;
    "room:presence": (event: RoomPresenceEvent) => void;
    "actor:joined": (actor: ActorState) => void;
    "actor:left": (event: ActorLeftEvent) => void;
    "actor:moved": (event: ActorMovedEvent) => void;
    "actor:updated": (actor: ActorState) => void;
    "actor:zapped": (event: ActorZappedEvent) => void;
    "chat:message": (message: ChatMessage) => void;
    "seat:kicked": (event: SeatKickedEvent) => void;
    "actor:flung": (event: ActorFlungEvent) => void;
    "actor:coughed": (event: ActorCoughedEvent) => void;
    "actor:shot": (event: ActorShotEvent) => void;
    "race:state": (event: import("./race.js").RaceStateEvent) => void;
    "race:lap": (event: import("./race.js").RaceLapEvent) => void;
    "race:spun": (event: import("./race.js").RaceSpunEvent) => void;
    "city:holes": (event: import("./city.js").CityHolesEvent) => void;
    "actor:dropped": (event: ActorDroppedEvent) => void;
    "park:blast": (event: ParkBlastEvent) => void;
    "backrooms:beat": (event: import("./backrooms.js").BackroomsBeatEvent) => void;
    "actor:deed": (event: import("./deeds.js").ActorDeedEvent) => void;
    "park:blast-over": (event: ParkBlastOverEvent) => void;
    "prison:arrested": (event: PrisonArrestedEvent) => void;
    "prison:released": (event: PrisonReleasedEvent) => void;
    "room:notice": (notice: RoomNoticeEvent) => void;
    "home:acted": (event: import("./home.js").HomeActedEvent) => void;
    "system:error": (error: AckError) => void;
}
export function isAvatarColor(value: unknown): value is AvatarColor {
    return typeof value === "string" && (AVATAR_COLORS as readonly string[]).includes(value);
}
function isAppearanceOption(slot: AppearanceSlot, value: unknown): boolean {
    return (APPEARANCE_OPTIONS[slot] as readonly {
        id: string;
    }[]).some((option) => option.id === value);
}
export function parseAppearance(value: unknown, allowed: (slot: AppearanceSlot, id: string) => boolean = () => true): AvatarAppearance | null {
    if (typeof value !== "object" || value === null)
        return null;
    const fields = value as Record<string, unknown>;
    const valid = APPEARANCE_SLOTS.every((slot) => (isAppearanceOption(slot, fields[slot]) && allowed(slot, fields[slot] as string)));
    if (!valid)
        return null;
    return Object.fromEntries(APPEARANCE_SLOTS.map((slot) => [slot, fields[slot]])) as AvatarAppearance;
}
export function normalizeAppearance(value: unknown): AvatarAppearance {
    const fields = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
    return Object.fromEntries(APPEARANCE_SLOTS.map((slot) => [
        slot,
        isAppearanceOption(slot, fields[slot]) ? fields[slot] : DEFAULT_APPEARANCE[slot],
    ])) as AvatarAppearance;
}
export function appearanceKey(appearance: AvatarAppearance): string {
    return APPEARANCE_SLOTS.map((slot) => appearance[slot]).join(".");
}
export function normalizeDisplayName(value: unknown): string | null {
    if (typeof value !== "string")
        return null;
    const normalized = value.replace(/[\u0000-\u001f\u007f]/g, "").trim().replace(/\s+/g, " ");
    return normalized.length >= 2 && normalized.length <= 20 ? normalized : null;
}
