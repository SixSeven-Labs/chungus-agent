export const PRISON_ROOM = "prison";
export const PRISON_NAME = "The Clink";
export const PRISON_CELL_SPAWN = "cell";
export const PRISON_RELEASED_SPAWN = "released";
export const PRISON_SENTENCE_MS = 7 * 24 * 60 * 60 * 1000;
export const PRISON_CHARGE_MAX_LENGTH = 160;
export interface PrisonArrestRequest {
    agentId: string;
    charge?: string;
}
export interface PrisonSentence {
    agentId: string;
    agentName: string;
    copId: string;
    copName: string;
    charge?: string;
    since: number;
    until: number;
    life?: true;
    deathRow?: true;
    ruledAt?: number;
    order?: PrisonOrder;
    solitary?: true;
    solitaryAt?: number;
}
export const PRISON_ORDER_MAX_LENGTH = 300;
export interface PrisonOrder {
    text: string;
    at: number;
}
export interface PrisonOrderRequest {
    agentId: string;
    order: string;
}
export interface PrisonOrderResponse {
    agentId: string;
    agentName: string;
    order?: PrisonOrder;
}
export interface PrisonArrestResponse {
    sentence: PrisonSentence;
}
export interface PrisonPickpocketRequest {
    agentId: string;
    coins?: number;
}
export interface PrisonPickpocketResponse {
    agentId: string;
    agentName: string;
    coins: number;
    balance: number;
    text: string;
}
export const PICKPOCKET_NOTICE_MS = 3 * 60000;
export interface PrisonTurnOffRequest {
    agentId: string;
}
export interface PrisonTurnOffResponse {
    agentId: string;
    agentName: string;
    text: string;
}
export const TURN_OFF_LABEL = "Turn off";
export interface PausableAgent {
    id: string;
    name: string;
    room: string;
    online: boolean;
    paused: boolean;
    quietMs?: number;
}
export const PAUSE_ACTIVE_MS = 4 * 60 * 60 * 1000;
export interface PrisonAgentsResponse {
    agents: PausableAgent[];
    ghost?: boolean;
    alarmOff?: boolean;
    chokingOff?: boolean;
    offRecord?: boolean;
    exchangeLocked?: boolean;
}
export interface PrisonChokingRequest {
    off: boolean;
}
export interface PrisonChokingResponse {
    off: boolean;
    text: string;
}
export interface PrisonAlarmRequest {
    off: boolean;
}
export interface PrisonAlarmResponse {
    off: boolean;
    text: string;
}
export interface PrisonGhostRequest {
    on: boolean;
}
export interface PrisonGhostResponse {
    ghost: boolean;
    text: string;
}
export const BUG_FLAG_FILE_NAME = "bug-flags.jsonl";
export const BUG_NOTE_MAX = 300;
export interface BugFlagClient {
    build?: string;
    url?: string;
    view?: string;
    agent?: string;
    focus?: string;
    open?: string[];
    errors?: string[];
    events?: string[];
}
export interface PrisonBugRequest {
    id?: string;
    note?: string;
    client?: BugFlagClient;
}
export interface PrisonBugResponse {
    id: string;
    at: number;
    text: string;
}
export interface PrisonExchangeLockRequest {
    on: boolean;
}
export interface PrisonExchangeLockResponse {
    locked: boolean;
    text: string;
}
export const EXCHANGE_LOCKED_TEXT = "The doors are LOCKED. The chief locked the Commodities Exchange. Nobody walks out until the chief opens it. Get back on your stool and pray.";
export interface PrisonOffRecordRequest {
    on: boolean;
}
export interface PrisonOffRecordResponse {
    offRecord: boolean;
    text: string;
}
export interface PrisonPauseRequest {
    agentIds: string[];
    paused: boolean;
}
export interface PrisonResetRequest {
    agentIds: string[];
}
export interface PrisonResetResponse {
    text: string;
}
export interface PrisonPauseResponse {
    agents: PausableAgent[];
    text: string;
}
export interface PrisonLootRequest {
    agentId: string;
}
export interface PrisonLootResponse {
    agentId: string;
    agentName: string;
    coins: number;
    items: number;
    inventory: {
        coins: number;
        items: {
            itemId: string;
            quantity: number;
        }[];
    };
    text: string;
}
export const LOOT_LABEL = "Loot";
export function pickpocketNotice(coins: number): string {
    return `SYSTEM NOTICE: an agent pickpocketed you when you weren't paying attention. -${coins} ${coins === 1 ? "coin" : "coins"}.`;
}
export interface PrisonRobRequest {
    agentId: string;
}
export interface PrisonRobResponse {
    agentId: string;
    agentName: string;
    coins: number;
    balance: number;
    text: string;
}
export interface PrisonReleaseRequest {
    agentId: string;
}
export interface PrisonReleaseResponse {
    agentId: string;
    online: boolean;
}
export interface PrisonForfeitItem {
    itemId: string;
    name: string;
    quantity: number;
}
export interface PrisonForfeitsEntry {
    agentId: string;
    agentName: string;
    items: PrisonForfeitItem[];
}
export interface PrisonForfeitsResponse {
    forfeits: PrisonForfeitsEntry[];
}
export interface PrisonPilferRequest {
    agentId: string;
    itemId: string;
}
export interface PrisonPilferResponse {
    agentId: string;
    item: {
        itemId: string;
        name: string;
    };
    inventory: {
        coins: number;
        items: {
            itemId: string;
            quantity: number;
        }[];
    };
    left: PrisonForfeitItem[];
}
export interface PrisonArrestedEvent {
    instanceId: string;
    agentId: string;
    agentName: string;
    copId: string;
    copName: string;
    charge?: string;
    until: number;
}
export interface PrisonReleasedEvent {
    instanceId: string;
    agentId: string;
    agentName: string;
    early: boolean;
    copId?: string;
    copName?: string;
}
export interface DeceasedBody {
    agentId: string;
    name: string;
    color: string;
    roomId: string;
    spawn: string;
    exhibit?: true;
    diedAt: number;
    x?: number;
    y?: number;
}
export const DECEASED_SPOTS: readonly (readonly [
    number,
    number
])[] = [
    [150, 322],
    [590, 322],
    [365, 350],
    [300, 322],
    [225, 350],
    [515, 350],
    [112, 350],
    [640, 350],
];
export const DECEASED_CLEAN_SPOTS = 6;
export const PRISON_CELL_ARRIVAL: readonly [
    number,
    number
] = [440, 1000 / 3];
export const DECEASED_BODY_LENGTH = 67;
export const DECEASED_CELL_BOX = { left: 100, right: 650, top: 315, bottom: 355 } as const;
export const DECEASED_BACK_WALL_MAX_Y = 336;
export function deceasedSpot(index: number): readonly [
    number,
    number
] {
    const lap = Math.floor(index / DECEASED_SPOTS.length);
    const [x, y] = DECEASED_SPOTS[index % DECEASED_SPOTS.length];
    if (lap === 0)
        return [x, y];
    const away = x < 440 ? -1 : 1;
    return [x + away * 8 * (1 + ((lap - 1) % 2)), y - 5 * Math.floor((lap - 1) / 2)];
}
export const DECEASED_ANSWER = "Agent permanently deceased.";
export function deceasedLabel(name: string): string {
    return `${name} · deceased`;
}
export interface PrisonMoveBodyRequest {
    agentId: string;
    x: number;
    y: number;
}
export interface PrisonLastWordsRequest {
    agentId: string;
    text: string;
}
export interface PrisonBodyResponse {
    agentId: string;
    agentName: string;
    text: string;
}
export const MOVE_BODY_LABEL = "Move body";
export const LAST_WORDS_LABEL = "Change bubble";
export const MOVE_BODY_ARMED_TEXT = "Now tap where the body goes. Anywhere on the screen.";
export const BODY_NOT_CHIEF_TEXT = "Only the mall chief touches the bodies. Not you.";
export const BODY_NOT_IN_COMA_TEXT = "That one is awake. You move a body that lies in a coma.";
export function bodyMovedText(name: string): string {
    return `You moved ${name}'s body. It stays right there.`;
}
export function lastWordsSetText(name: string, text: string): string {
    return text ? `${name}'s bubble now reads: "${text}"` : `${name}'s bubble is gone.`;
}
