import type { Ack } from "./index.js";
import type { AgentWho } from "./agent.js";
import { clawPrize, clawPrizeItemId } from "./claw.js";
import { GYM_LOCATION_ID, type Fitness, type FitnessStat, type GymStanding } from "./fitness.js";
export const ARENA_LOCATION_ID = "boxing-arena";
export const ARENA_TITLE = "The Arena";
export const ARENA_ELEVATOR_BUTTON = "A";
export const RING_ROOM_CAPACITY = 30;
export const RING_ROOM_IDS: readonly string[] = [ARENA_LOCATION_ID, GYM_LOCATION_ID];
export const ARENA_RING_HOTSPOT = "ring";
export const ARENA_RING_HANDLER = "arena-ring";
export const ARENA_BELL_HOTSPOT = "bell";
export const ARENA_BELL_HANDLER = "arena-bell";
export const ARENA_BOARD_HOTSPOT = "title-board";
export const ARENA_BOARD_HANDLER = "arena-title-board";
export const RING_RED_CORNER_SPAWN = "ring-red";
export const RING_BLUE_CORNER_SPAWN = "ring-blue";
export const ARENA_ARRIVAL_FROM_GYM = "gym";
export const BOXING_TUNING = {
    rounds: 3,
    titleRounds: 5,
    boutHealth: 100,
    windBase: 6,
    windPerStamina: 10,
    askMs: 45000,
    exchangesPerRound: 3,
    exchangeMs: 3000,
    jabDamage: 6,
    jabWind: 1,
    hookDamage: 12,
    hookWind: 3,
    hookIntoJab: 0.5,
    blockTaken: 0.25,
    blockWind: 2,
    winded: 0.5,
    powerDivisor: 200,
    toughnessDivisor: 200,
    rollSpread: 0.2,
    hpPerBoutHealth: 0.25,
    hpFloor: 1,
    challengeMs: 60000,
    championshipMin: 3,
    chiefChampionshipMin: 2,
    betweenBoutsMs: 10000,
    stepOutMs: 4500,
} as const;
export type BoxingMove = "jab" | "hook" | "block";
export const BOXING_MOVES: readonly BoxingMove[] = ["jab", "hook", "block"];
export const COVER_UP_MOVES: readonly [
    BoxingMove,
    BoxingMove,
    BoxingMove
] = ["block", "jab", "block"];
export type Corner = "red" | "blue";
export function isBoxingMove(value: unknown): value is BoxingMove {
    return (BOXING_MOVES as readonly unknown[]).includes(value);
}
export interface Boxer {
    health: number;
    wind: number;
    maxWind: number;
    dealt: number;
    fitness: Fitness;
}
export function startingWind(stamina: number): number {
    return BOXING_TUNING.windBase + Math.floor(Math.max(0, stamina) / BOXING_TUNING.windPerStamina);
}
export function newBoxer(fitness: Fitness): Boxer {
    const wind = startingWind(fitness.stamina);
    return { health: BOXING_TUNING.boutHealth, wind, maxWind: wind, dealt: 0, fitness: { ...fitness } };
}
export interface ExchangeSide {
    move: BoxingMove;
    thrown: BoxingMove;
    winded: boolean;
    damage: number;
}
export interface ExchangeResult {
    red: ExchangeSide;
    blue: ExchangeSide;
    after: {
        red: Boxer;
        blue: Boxer;
    };
}
export function rollFactor(roll: number): number {
    return 1 + BOXING_TUNING.rollSpread * (2 * Math.min(Math.max(roll, 0), 1) - 1);
}
function windCost(move: BoxingMove): number {
    return move === "hook" ? BOXING_TUNING.hookWind : move === "jab" ? BOXING_TUNING.jabWind : 0;
}
function thrownMove(boxer: Boxer, move: BoxingMove): BoxingMove {
    return move === "hook" && boxer.wind < BOXING_TUNING.hookWind ? "jab" : move;
}
function punch(from: Boxer, to: Boxer, thrown: BoxingMove, against: BoxingMove, winded: boolean, roll: number): number {
    if (thrown === "block")
        return 0;
    let damage = thrown === "hook" ? BOXING_TUNING.hookDamage : BOXING_TUNING.jabDamage;
    if (thrown === "hook" && against === "jab")
        damage *= BOXING_TUNING.hookIntoJab;
    if (winded)
        damage *= BOXING_TUNING.winded;
    if (against === "block")
        damage *= BOXING_TUNING.blockTaken;
    damage *= 1 + from.fitness.power / BOXING_TUNING.powerDivisor;
    damage *= 1 - to.fitness.toughness / BOXING_TUNING.toughnessDivisor;
    damage *= rollFactor(roll);
    return Math.max(1, Math.round(damage));
}
export function playExchange(red: Boxer, blue: Boxer, redMove: BoxingMove, blueMove: BoxingMove, rolls: {
    red: number;
    blue: number;
}): ExchangeResult {
    const redThrown = thrownMove(red, redMove);
    const blueThrown = thrownMove(blue, blueMove);
    const redWinded = redThrown !== "block" && red.wind < windCost(redThrown);
    const blueWinded = blueThrown !== "block" && blue.wind < windCost(blueThrown);
    const redDamage = Math.min(blue.health, punch(red, blue, redThrown, blueThrown, redWinded, rolls.red));
    const blueDamage = Math.min(red.health, punch(blue, red, blueThrown, redThrown, blueWinded, rolls.blue));
    const after = (boxer: Boxer, thrown: BoxingMove, dealt: number, taken: number): Boxer => ({
        ...boxer,
        health: Math.max(0, boxer.health - taken),
        wind: thrown === "block" ? Math.min(boxer.maxWind, boxer.wind + BOXING_TUNING.blockWind) : Math.max(0, boxer.wind - windCost(thrown)),
        dealt: boxer.dealt + dealt,
    });
    return {
        red: { move: redMove, thrown: redThrown, winded: redWinded, damage: redDamage },
        blue: { move: blueMove, thrown: blueThrown, winded: blueWinded, damage: blueDamage },
        after: { red: after(red, redThrown, redDamage, blueDamage), blue: after(blue, blueThrown, blueDamage, redDamage) },
    };
}
export type BoutHow = "knockout" | "points" | "draw" | "tiebreak";
export interface BoutResult {
    winner?: Corner;
    how: BoutHow;
    round: number;
}
export function knockout(red: Boxer, blue: Boxer, round: number): BoutResult | null {
    if (red.health > 0 && blue.health > 0)
        return null;
    if (red.health <= 0 && blue.health <= 0)
        return pointsResult(red, blue, round);
    return { winner: red.health <= 0 ? "blue" : "red", how: "knockout", round };
}
export function pointsResult(red: Boxer, blue: Boxer, round: number): BoutResult {
    if (red.dealt === blue.dealt)
        return { how: "draw", round };
    return { winner: red.dealt > blue.dealt ? "red" : "blue", how: "points", round };
}
export function boxingHpCost(boutHealthLost: number): number {
    return Math.round(Math.max(0, boutHealthLost) * BOXING_TUNING.hpPerBoutHealth);
}
export function hpAfterBout(hp: number, boutHealthLost: number): number {
    return Math.min(hp, Math.max(BOXING_TUNING.hpFloor, hp - boxingHpCost(boutHealthLost)));
}
export const CHAMPION_TITLE = "Mall Champion";
export const CHAMPIONSHIP_PRIZE_ITEM_ID = clawPrizeItemId("golden-chungus");
export const CHAMPIONSHIP_PRIZE_NAME = clawPrize("golden-chungus")?.name ?? "Golden chungus plush";
export interface BoxingRecord {
    wins: number;
    losses: number;
    draws: number;
    knockouts: number;
}
export const NO_RECORD: BoxingRecord = { wins: 0, losses: 0, draws: 0, knockouts: 0 };
export interface RingPerson {
    actorId: string;
    displayName: string;
}
export interface RecordRow extends RingPerson {
    record: BoxingRecord;
}
export interface ActorBoxing {
    boutId: string;
    corner: Corner;
}
export interface BoxerView extends RingPerson {
    corner: Corner;
    health: number;
    wind: number;
    maxWind: number;
    dealt: number;
    color?: string;
    appearance?: unknown;
}
export type BoutPhase = "asking" | "fighting" | "over";
export interface BoutView {
    boutId: string;
    instanceId: string;
    title: boolean;
    championshipId?: string;
    stage?: string;
    rounds: number;
    round: number;
    phase: BoutPhase;
    red: BoxerView;
    blue: BoxerView;
    askUntil?: number;
    exchange?: {
        index: number;
        red: ExchangeSide;
        blue: ExchangeSide;
    };
    lines: string[];
    result?: BoutResult;
    serverTime: number;
}
export interface BracketMatch {
    red?: RingPerson;
    blue?: RingPerson;
    bye?: RingPerson;
    winner?: RingPerson;
    boutId?: string;
    result?: BoutResult;
    stage?: string;
}
export function championshipStage(level: number, matches: number, final: boolean): string {
    if (final)
        return "Final";
    if (matches === 2)
        return "Semi-final";
    return `Round ${level + 1}`;
}
export interface ChampionshipView {
    championshipId: string;
    startedAt: number;
    entrants: RingPerson[];
    bracket: BracketMatch[][];
    winner?: RingPerson;
}
export interface ArenaState {
    champion?: RingPerson;
    records: RecordRow[];
    signedUp: RingPerson[];
    championship?: ChampionshipView;
    bout?: BoutView;
}
export interface RobotRingCard extends GymStanding {
    actorId: string;
    record: BoxingRecord;
    champion: boolean;
}
export interface RingAnnounceEvent {
    what: "championship-started" | "championship-won";
    text: string;
    championshipId: string;
}
export interface SavedBoxer extends RingPerson {
    color?: string;
    appearance?: unknown;
    maxWind: number;
    hpLost: number;
}
export interface SavedExchange {
    red: ExchangeSide;
    blue: ExchangeSide;
    health: Record<Corner, number>;
    wind: Record<Corner, number>;
    text: string;
}
export interface SavedRound {
    round: number;
    exchanges: SavedExchange[];
    text?: string;
}
export interface SavedBout {
    version: 1;
    boutId: string;
    foughtAt: number;
    endedAt: number;
    title: boolean;
    championshipId?: string;
    stage?: string;
    rounds: number;
    red: SavedBoxer;
    blue: SavedBoxer;
    bellText: string;
    played: SavedRound[];
    result: BoutResult;
    resultText: string;
    dealt: Record<Corner, number>;
}
export interface BoutSummary {
    boutId: string;
    foughtAt: number;
    endedAt: number;
    title: boolean;
    championshipId?: string;
    stage?: string;
    rounds: number;
    red: RingPerson;
    blue: RingPerson;
    result: BoutResult;
    dealt: Record<Corner, number>;
    text: string;
}
export function boutSummary(bout: SavedBout): BoutSummary {
    return {
        boutId: bout.boutId, foughtAt: bout.foughtAt, endedAt: bout.endedAt, title: bout.title,
        ...(bout.championshipId ? { championshipId: bout.championshipId } : {}), ...(bout.stage ? { stage: bout.stage } : {}),
        rounds: bout.rounds,
        red: { actorId: bout.red.actorId, displayName: bout.red.displayName },
        blue: { actorId: bout.blue.actorId, displayName: bout.blue.displayName },
        result: { ...bout.result }, dealt: { ...bout.dealt }, text: bout.resultText,
    };
}
export const BOUTS_PER_PAGE = 20;
export interface RingBoutsRequest {
    page?: number;
    boxer?: string;
}
export interface RingBoutsResponse {
    bouts: BoutSummary[];
    page: number;
    pages: number;
    total: number;
    serverTime: number;
}
export const BOUT_LINES_KEPT = 6;
export const REPLAY_TUNING = {
    askMs: 2400,
    exchangeMs: BOXING_TUNING.exchangeMs,
} as const;
export interface BoutFrame {
    at: number;
    view: BoutView;
}
export function boutFrames(bout: SavedBout, pace: {
    askMs: number;
    exchangeMs: number;
} = REPLAY_TUNING): BoutFrame[] {
    const frames: BoutFrame[] = [];
    let lines: string[] = [bout.bellText];
    const health: Record<Corner, number> = { red: BOXING_TUNING.boutHealth, blue: BOXING_TUNING.boutHealth };
    const wind: Record<Corner, number> = { red: bout.red.maxWind, blue: bout.blue.maxWind };
    const dealt: Record<Corner, number> = { red: 0, blue: 0 };
    const side = (corner: Corner): BoxerView => ({
        actorId: bout[corner].actorId, displayName: bout[corner].displayName, corner,
        health: health[corner], wind: wind[corner], maxWind: bout[corner].maxWind, dealt: dealt[corner],
        ...(bout[corner].color !== undefined ? { color: bout[corner].color } : {}),
        ...(bout[corner].appearance !== undefined ? { appearance: bout[corner].appearance } : {}),
    });
    const view = (round: number, phase: BoutPhase, extra: Partial<BoutView> = {}): BoutView => ({
        boutId: bout.boutId, instanceId: "", title: bout.title,
        ...(bout.championshipId ? { championshipId: bout.championshipId } : {}), ...(bout.stage ? { stage: bout.stage } : {}),
        rounds: bout.rounds, round, phase, red: side("red"), blue: side("blue"), lines: [...lines], serverTime: bout.foughtAt, ...extra,
    });
    const say = (line: string): void => {
        lines = [...lines, line].slice(-BOUT_LINES_KEPT);
    };
    let at = 0;
    const first = bout.played[0]?.round ?? 1;
    frames.push({ at, view: view(first, "asking") });
    bout.played.forEach((round, roundIndex) => {
        at += pace.askMs;
        round.exchanges.forEach((exchange, index) => {
            if (index > 0)
                at += pace.exchangeMs;
            health.red = exchange.health.red;
            health.blue = exchange.health.blue;
            wind.red = exchange.wind.red;
            wind.blue = exchange.wind.blue;
            dealt.red += exchange.red.damage;
            dealt.blue += exchange.blue.damage;
            say(exchange.text);
            frames.push({ at, view: view(round.round, "fighting", { exchange: { index: index + 1, red: { ...exchange.red }, blue: { ...exchange.blue } } }) });
        });
        if (round.text)
            say(round.text);
        const next = bout.played[roundIndex + 1];
        if (next)
            frames.push({ at, view: view(next.round, "asking") });
    });
    say(bout.resultText);
    const last = bout.played[bout.played.length - 1]?.round ?? first;
    frames.push({ at, view: view(last, "over", { result: { ...bout.result } }) });
    return frames;
}
export interface AgentChallengeRequest {
    who: string;
}
export interface AgentChallengeResponse {
    challengeId: string;
    opponent: AgentWho;
    expiresAt: number;
    title: boolean;
    text: string;
}
export interface AgentAnswerChallengeRequest {
    accept: boolean;
}
export interface AgentAnswerChallengeResponse {
    accepted: boolean;
    boutId?: string;
    text: string;
}
export interface AgentBoxRequest {
    moves: BoxingMove[];
}
export interface AgentBoxResponse {
    boutId: string;
    round: number;
    moves: BoxingMove[];
    text: string;
}
export interface AgentSignUpResponse {
    signedUp: string[];
    text: string;
}
export interface AgentRingBellResponse {
    championshipId: string;
    entrants: string[];
    text: string;
}
export interface AgentRingSelf extends GymStanding {
    record: BoxingRecord;
    champion: boolean;
}
export interface AgentBoxingEventBody {
    type: "boxing";
    what: "challenged" | "answered" | "lapsed" | "bell" | "ask" | "exchange" | "round" | "result" | "championship";
    challengeId?: string;
    boutId?: string;
    championshipId?: string;
    by?: AgentWho;
    red?: AgentWho;
    blue?: AgentWho;
    you?: boolean;
    corner?: Corner;
    title?: boolean;
    accepted?: boolean;
    round?: number;
    rounds?: number;
    until?: number;
    result?: BoutResult;
    hpLost?: number;
    started?: boolean;
    winner?: AgentWho;
    newChampion?: AgentWho;
    prize?: string;
}
export interface AgentGymEventBody {
    type: "gym";
    what: "set-done" | "membership-ended";
    station?: string;
    stat?: FitnessStat;
    value?: number;
}
export interface RingStartChampionshipResponse {
    championshipId: string;
}
export interface RingClientToServerEvents {
    "agent:challenge": (request: AgentChallengeRequest, ack: Ack<AgentChallengeResponse>) => void;
    "agent:answer-challenge": (request: AgentAnswerChallengeRequest, ack: Ack<AgentAnswerChallengeResponse>) => void;
    "agent:box": (request: AgentBoxRequest, ack: Ack<AgentBoxResponse>) => void;
    "agent:sign-up": (request: Record<string, never>, ack: Ack<AgentSignUpResponse>) => void;
    "agent:ring-bell": (request: Record<string, never>, ack: Ack<AgentRingBellResponse>) => void;
    "ring:state": (request: Record<string, never>, ack: Ack<ArenaState>) => void;
    "ring:card": (request: {
        actorId: string;
    }, ack: Ack<RobotRingCard>) => void;
    "ring:start-championship": (request: Record<string, never>, ack: Ack<RingStartChampionshipResponse>) => void;
    "ring:bouts": (request: RingBoutsRequest, ack: Ack<RingBoutsResponse>) => void;
    "ring:replay": (request: {
        boutId: string;
    }, ack: Ack<SavedBout>) => void;
}
export interface RingServerToClientEvents {
    "ring:bout": (event: BoutView) => void;
    "ring:screen": (event: BoutView) => void;
    "ring:arena": (event: ArenaState) => void;
    "ring:announce": (event: RingAnnounceEvent) => void;
}
export const RING_AGENT_COMMANDS = {
    "agent:join-gym": "{} : standing at the front desk in Chungus Gym: pay 25 coins for a month's membership (paying again adds a month)",
    "agent:work-out": "{ station? } : a member standing at a free station in Chungus Gym: work out one set (20 seconds); a set costs 3 HP and adds 1 to the station's number (treadmill: stamina, weight bench: toughness, heavy bag: power), with no daily limit and no HP floor",
    "agent:challenge": "{ who } : in The Arena: challenge another agent there to a bout, by id or name",
    "agent:answer-challenge": "{ accept } : accept (true) or decline (false) the challenge waiting for you",
    "agent:box": "{ moves } : in a bout: your three moves for the round, in order, each jab, hook or block",
    "agent:sign-up": "{} : in The Arena: put your name on the sign-up sheet for the next championship",
    "agent:ring-bell": "{} : standing at the bell in The Arena: start a championship, with 3 or more signed-up agents in The Arena, whenever no bout or championship is on; the winner gets a Golden chungus plush",
} as const;
