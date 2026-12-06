import type { Inventory } from "./catalog.js";
import type { Ack } from "./index.js";
export const CASINO_LOCATION_ID = "casino";
export const CASINO_TITLE = "Casino";
export const CASINO_OLD_LOCATION_ID = "parking-garage";
export const CASINO_MIN_STAKE = 1;
export const CASINO_MAX_STAKE = 500;
export const CASINO_WHEEL_HOTSPOT = "wheel";
export const CASINO_PLINKO_HOTSPOT = "plinko";
export const CASINO_CRASH_HOTSPOT = "crash";
export const CASINO_WHEEL_HANDLER = "casino-wheel";
export const CASINO_PLINKO_HANDLER = "casino-plinko";
export const CASINO_CRASH_HANDLER = "casino-crash";
export const MEGA_CRASH_HOTSPOT = "mega-crash";
export const MEGA_CRASH_LOCATION_ID = "roof-carnival";
export const MEGA_CRASH_NAME = "NEW MEGA CRASH GAME (2x Wins)";
export const MEGA_CRASH_WIN_TIMES = 2;
export const CRASH_HISTORY_KEPT = 10;
export const CASINO_BIG_WIN_TIMES = 10;
export type CasinoGame = "wheel" | "plinko" | "crash";
export const CASINO_GAME_NAMES: Readonly<Record<CasinoGame, string>> = { wheel: "the Wheel", plinko: "Plinko", crash: "Crash" };
export function casinoPayout(stake: number, multiplier: number): number {
    return Math.floor((stake * Math.round(multiplier * 100)) / 100);
}
export interface WheelSegment {
    label: string;
    multiplier: number;
    weight: number;
}
export const WHEEL_SEGMENTS: readonly WheelSegment[] = [
    { label: "2x", multiplier: 2, weight: 2 },
    { label: "0x", multiplier: 0, weight: 7 },
    { label: "1x", multiplier: 1, weight: 3 },
    { label: "0.5x", multiplier: 0.5, weight: 5 },
    { label: "1.5x", multiplier: 1.5, weight: 2.5 },
    { label: "1x", multiplier: 1, weight: 3.5 },
    { label: "0.5x", multiplier: 0.5, weight: 4 },
    { label: "5x", multiplier: 5, weight: 1 },
];
export const WHEEL_EXPECTED_RETURN = 23.75 / 28;
export interface CasinoWheelRequest {
    instanceId: string;
    stake: number;
    playId: string;
}
export interface CasinoWheelResponse {
    segment: number;
    multiplier: number;
    stake: number;
    payout: number;
    inventory: Inventory;
    replayed: boolean;
    changed?: ChungletChange;
}
export interface ChungletChange {
    coins: number;
    chunglets: number;
}
export const PLINKO_ROW_COUNTS = [8, 9, 10, 11, 12, 13, 14, 15, 16] as const;
export type PlinkoRowCount = (typeof PLINKO_ROW_COUNTS)[number];
export const PLINKO_RISKS = ["LOW", "MEDIUM", "HIGH"] as const;
export type PlinkoRisk = (typeof PLINKO_RISKS)[number];
export const PLINKO_TABLES: Readonly<Record<PlinkoRowCount, Readonly<Record<PlinkoRisk, readonly number[]>>>> = {
    8: {
        LOW: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
        MEDIUM: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
        HIGH: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    },
    9: {
        LOW: [5.6, 2, 1.6, 1, 0.7, 0.7, 1, 1.6, 2, 5.6],
        MEDIUM: [18, 4, 1.7, 0.9, 0.5, 0.5, 0.9, 1.7, 4, 18],
        HIGH: [43, 7, 2, 0.6, 0.2, 0.2, 0.6, 2, 7, 43],
    },
    10: {
        LOW: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
        MEDIUM: [22, 5, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 5, 22],
        HIGH: [76, 10, 3, 0.9, 0.3, 0.2, 0.3, 0.9, 3, 10, 76],
    },
    11: {
        LOW: [8.4, 3, 1.9, 1.3, 1, 0.7, 0.7, 1, 1.3, 1.9, 3, 8.4],
        MEDIUM: [24, 6, 3, 1.8, 0.7, 0.5, 0.5, 0.7, 1.8, 3, 6, 24],
        HIGH: [100, 14, 5.2, 1.4, 0.4, 0.2, 0.2, 0.4, 1.4, 5.2, 14, 100],
    },
    12: {
        LOW: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
        MEDIUM: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
        HIGH: [100, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 100],
    },
    13: {
        LOW: [8.1, 4, 3, 1.9, 1.2, 0.9, 0.7, 0.7, 0.9, 1.2, 1.9, 3, 4, 8.1],
        MEDIUM: [43, 13, 6, 3, 1.3, 0.7, 0.4, 0.4, 0.7, 1.3, 3, 6, 13, 43],
        HIGH: [100, 37, 11, 4, 1, 0.2, 0.2, 0.2, 0.2, 1, 4, 11, 37, 100],
    },
    14: {
        LOW: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5, 1, 1.1, 1.3, 1.4, 1.9, 4, 7.1],
        MEDIUM: [58, 15, 7, 4, 1.9, 1, 0.5, 0.2, 0.5, 1, 1.9, 4, 7, 15, 58],
        HIGH: [100, 56, 18, 5, 1.9, 0.3, 0.2, 0.2, 0.2, 0.3, 1.9, 5, 18, 56, 100],
    },
    15: {
        LOW: [15, 8, 3, 2, 1.5, 1.1, 1, 0.7, 0.7, 1, 1.1, 1.5, 2, 3, 8, 15],
        MEDIUM: [88, 18, 11, 5, 3, 1.3, 0.5, 0.3, 0.3, 0.5, 1.3, 3, 5, 11, 18, 88],
        HIGH: [100, 83, 27, 8, 3, 0.5, 0.2, 0.2, 0.2, 0.2, 0.5, 3, 8, 27, 83, 100],
    },
    16: {
        LOW: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
        MEDIUM: [100, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 100],
        HIGH: [100, 100, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 100, 100],
    },
};
export function isPlinkoRowCount(value: unknown): value is PlinkoRowCount {
    return (PLINKO_ROW_COUNTS as readonly unknown[]).includes(value);
}
export function isPlinkoRisk(value: unknown): value is PlinkoRisk {
    return (PLINKO_RISKS as readonly unknown[]).includes(value);
}
function binomial(n: number, k: number): number {
    let result = 1;
    for (let i = 0; i < k; i++)
        result = (result * (n - i)) / (i + 1);
    return result;
}
export function plinkoBinProbability(rows: number, bin: number): number {
    return binomial(rows, bin) / 2 ** rows;
}
export function plinkoExpectedReturn(rows: PlinkoRowCount, risk: PlinkoRisk): number {
    return PLINKO_TABLES[rows][risk].reduce((sum, multiplier, bin) => sum + plinkoBinProbability(rows, bin) * multiplier, 0);
}
export interface CasinoPlinkoRequest {
    instanceId: string;
    stake: number;
    playId: string;
    rows: PlinkoRowCount;
    risk: PlinkoRisk;
}
export interface CasinoPlinkoResponse {
    rows: PlinkoRowCount;
    risk: PlinkoRisk;
    path: (0 | 1)[];
    bin: number;
    multiplier: number;
    stake: number;
    payout: number;
    inventory: Inventory;
    replayed: boolean;
    changed?: ChungletChange;
}
export const CRASH_BETTING_MS = 8000;
export const CRASH_PAUSE_MS = 4000;
export const CRASH_INSTANT_BUST_ONE_IN = 33;
export const CRASH_MAX_MULTIPLIER = 100;
const CRASH_CURVE_START = 1.0024;
const CRASH_CURVE_GROWTH_PER_SECOND = 1.0718;
function floorHundredths(value: number): number {
    return Math.floor(value * 100 + 1e-9) / 100;
}
export function crashMultiplierAt(elapsedMs: number): number {
    const seconds = Math.max(0, elapsedMs) / 1000;
    return Math.min(CRASH_MAX_MULTIPLIER, Math.max(1, floorHundredths(CRASH_CURVE_START * CRASH_CURVE_GROWTH_PER_SECOND ** seconds)));
}
export function crashDurationMs(crashPoint: number): number {
    if (crashPoint <= CRASH_CURVE_START)
        return 0;
    return Math.ceil((Math.log(crashPoint / CRASH_CURVE_START) / Math.log(CRASH_CURVE_GROWTH_PER_SECOND)) * 1000);
}
export function compressCrashPoint(crash: number): number {
    if (crash <= 25)
        return crash;
    const knots: [
        number,
        number
    ][] = [[Math.log10(25), 25], [Math.log10(100), 50], [Math.log10(500), 75], [Math.log10(1000), 100]];
    const x = Math.log10(crash);
    const last = knots[knots.length - 1];
    if (x >= last[0])
        return last[1];
    for (let i = 1; i < knots.length; i++) {
        const [x1, y1] = knots[i - 1];
        const [x2, y2] = knots[i];
        if (x <= x2)
            return Math.round((y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)) * 100) / 100;
    }
    return last[1];
}
export function crashPointFrom(bust: number, u: number): number {
    if (bust % CRASH_INSTANT_BUST_ONE_IN === 0)
        return 1;
    return compressCrashPoint(Math.round((0.01 + 0.99 / u) * 100) / 100);
}
export type CrashPhase = "betting" | "climbing" | "crashed";
export interface CrashBet {
    actorId: string;
    displayName: string;
    stake: number;
    cashedOutAt?: number;
    payout?: number;
}
export interface CasinoCrashEvent {
    instanceId: string;
    phase: CrashPhase;
    roundId: string;
    startsAt: number;
    crashedAt?: number;
    crashPoint?: number;
    nextAt?: number;
    serverTime: number;
    bets: CrashBet[];
    history: number[];
    winTimes?: number;
}
export interface CasinoCrashBetRequest {
    instanceId: string;
    stake: number;
}
export interface CasinoCrashBetResponse {
    roundId: string;
    stake: number;
    inventory: Inventory;
    changed?: ChungletChange;
    replayed: boolean;
}
export interface CasinoCrashCashoutRequest {
    instanceId: string;
}
export interface CasinoCrashCashoutResponse {
    roundId: string;
    multiplier: number;
    stake: number;
    payout: number;
    inventory: Inventory;
    replayed: boolean;
}
export interface CasinoCrashPlayerEvent {
    instanceId: string;
    roundId: string;
    bet: CrashBet;
}
export interface CasinoClientToServerEvents {
    "casino:wheel": (request: CasinoWheelRequest, ack: Ack<CasinoWheelResponse>) => void;
    "casino:plinko": (request: CasinoPlinkoRequest, ack: Ack<CasinoPlinkoResponse>) => void;
    "casino:crash-bet": (request: CasinoCrashBetRequest, ack: Ack<CasinoCrashBetResponse>) => void;
    "casino:crash-cashout": (request: CasinoCrashCashoutRequest, ack: Ack<CasinoCrashCashoutResponse>) => void;
}
export interface CasinoServerToClientEvents {
    "casino:crash": (event: CasinoCrashEvent) => void;
    "casino:crash-player": (event: CasinoCrashPlayerEvent) => void;
}
