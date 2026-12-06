import { gameSpan } from "./gameClock.js";
export const GRAND_PRIX_ROOM = "grand-prix";
export const GRAND_PRIX_NAME = "Chungus Grand Prix";
export const GRAND_PRIX_CAPACITY = 20;
export type TrackPoint = readonly [
    x: number,
    y: number
];
const CONTROL: readonly TrackPoint[] = [
    [420, 880], [760, 880], [1100, 880], [1440, 880], [1660, 860], [1760, 740], [1770, 580], [1730, 400], [1640, 250], [1490, 180], [1350, 230],
    [1290, 370], [1200, 500], [1040, 560], [880, 500], [790, 360], [690, 230], [540, 170], [370, 190], [240, 300], [190, 460], [180, 640], [220, 790], [300, 860],
];
export const TRACK_HALF_WIDTH = 62;
export const START_LINE_X = 1040;
const START_LINE_Y = 880;
const PADDOCK = { x: 330, y: 950 } as const;
function spline(p0: TrackPoint, p1: TrackPoint, p2: TrackPoint, p3: TrackPoint, t: number): [
    number,
    number
] {
    const t2 = t * t;
    const t3 = t2 * t;
    const at = (i: 0 | 1): number => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3);
    return [at(0), at(1)];
}
interface Line {
    points: [
        number,
        number
    ][];
    lengths: number[];
    total: number;
    start: number;
}
let built: Line | undefined;
function line(): Line {
    if (built)
        return built;
    const points: [
        number,
        number
    ][] = [];
    const count = CONTROL.length;
    for (let i = 0; i < count; i++) {
        for (let step = 0; step < 16; step++)
            points.push(spline(CONTROL[(i + count - 1) % count], CONTROL[i], CONTROL[(i + 1) % count], CONTROL[(i + 2) % count], step / 16));
    }
    const lengths = [0];
    for (let i = 0; i < points.length; i++) {
        const next = points[(i + 1) % points.length];
        lengths.push(lengths[i] + Math.hypot(next[0] - points[i][0], next[1] - points[i][1]));
    }
    const total = lengths[points.length];
    let start = 0;
    for (let i = 0; i < points.length - 1; i++) {
        if (points[i][0] <= START_LINE_X && points[i + 1][0] > START_LINE_X) {
            start = lengths[i] + ((START_LINE_X - points[i][0]) / (points[i + 1][0] - points[i][0])) * (lengths[i + 1] - lengths[i]);
            break;
        }
    }
    built = { points, lengths, total, start };
    return built;
}
export function lapLength(): number {
    return line().total;
}
export function trackAt(distance: number): {
    x: number;
    y: number;
    angle: number;
} {
    const { points, lengths, total, start } = line();
    const along = (((start + distance) % total) + total) % total;
    let low = 0;
    let high = points.length - 1;
    while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (lengths[middle] <= along)
            low = middle;
        else
            high = middle - 1;
    }
    const a = points[low];
    const b = points[(low + 1) % points.length];
    const span = lengths[low + 1] - lengths[low];
    const t = span > 0 ? (along - lengths[low]) / span : 0;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const dx = bx - ax;
    const dy = by - ay;
    const length = dx * dx + dy * dy;
    const t = length > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
export function distanceToTrack(x: number, y: number): number {
    const { points } = line();
    let best = Infinity;
    for (let i = 0; i < points.length; i++) {
        const next = points[(i + 1) % points.length];
        const d = distanceToSegment(x, y, points[i][0], points[i][1], next[0], next[1]);
        if (d < best)
            best = d;
    }
    return best;
}
export function onPavement(x: number, y: number): boolean {
    if (x >= PADDOCK.x && y >= PADDOCK.y)
        return true;
    return distanceToTrack(x, y) <= TRACK_HALF_WIDTH + 6;
}
export const GATE_COUNT = 16;
export const GATE_REACH = 150;
export function gatePoint(gate: number): {
    x: number;
    y: number;
} {
    return trackAt((lapLength() * gate) / GATE_COUNT);
}
export interface LapProgress {
    nextGate: number;
    lineAt?: number;
}
export function lapStep(progress: LapProgress, from: TrackPoint, to: TrackPoint, fromAt: number, toAt: number): {
    crossedAt?: number;
    lapMs?: number;
} {
    let answer: {
        crossedAt?: number;
        lapMs?: number;
    } = {};
    for (let guard = 0; guard <= GATE_COUNT; guard++) {
        if (progress.nextGate === 0) {
            const near = Math.abs(from[1] - START_LINE_Y) <= GATE_REACH && Math.abs(to[1] - START_LINE_Y) <= GATE_REACH;
            if (!near || !(from[0] < START_LINE_X && to[0] >= START_LINE_X))
                break;
            const crossedAt = fromAt + ((START_LINE_X - from[0]) / (to[0] - from[0])) * (toAt - fromAt);
            answer = { crossedAt, ...(progress.lineAt !== undefined ? { lapMs: crossedAt - progress.lineAt } : {}) };
            progress.lineAt = crossedAt;
            progress.nextGate = 1;
            continue;
        }
        const gate = gatePoint(progress.nextGate);
        if (distanceToSegment(gate.x, gate.y, from[0], from[1], to[0], to[1]) > GATE_REACH)
            break;
        progress.nextGate = (progress.nextGate + 1) % GATE_COUNT;
    }
    return answer;
}
export function gridSpot(slot: number): {
    x: number;
    y: number;
} {
    return { x: 980 - 60 * Math.floor(slot / 2) - (slot % 2) * 30, y: START_LINE_Y + (slot % 2 ? 28 : -28) };
}
export function gridSlot(index: number, count: number): number {
    return count <= 10 ? 2 * index + (index % 2) : index;
}
export const RACE_LAPS = 5;
export const RACE_GATHER_MS = 22500;
export const RACE_LIGHTS_MS = 5000;
export const RACE_FINISH_WAIT_MS = 45000;
export const CAR_TOP_SPEED = 520;
export const CAR_ACCELERATION = 480;
export const CAR_BRAKING = 360;
export const CAR_TURN_SLOW = 5.4;
export const CAR_TURN_FAST = 3.3;
export const CAR_GRASS_SHARE = 0.38;
export const CAR_SIZE = { human: { length: 62, width: 31 }, agent: { length: 50, width: 25 } } as const;
export const AGENT_CAR_SPEED = 560;
export const AGENT_FLAT_OUT = 1.12;
export const AGENT_SPIN_CHANCE = 0.06;
export const SPIN_MS = 2000;
export const AGENT_LAP_SWING = 0.04;
export const AGENT_RAMP_MS = 1200;
export const AGENT_PIT_SPEED_MULTIPLIER = 3;
export const TRACK_CORNERS: readonly {
    at: number;
    name: string;
}[] = [
    { at: 0.141, name: "Turn 1" },
    { at: 0.345, name: "the hairpin" },
    { at: 0.47, name: "the dip" },
    { at: 0.64, name: "the back sweep" },
    { at: 0.817, name: "the last corner" },
];
export type RacePace = "clean" | "flat";
export type RacePhase = "idle" | "gathering" | "grid" | "racing" | "done";
export interface RaceRacer {
    actorId: string;
    name: string;
    kind: "human" | "agent";
    slot?: number;
    laps: number;
    place?: number;
    finishedMs?: number;
    out?: true;
}
export interface RaceRecord {
    actorId: string;
    name: string;
    ms: number;
}
export interface RaceStateEvent {
    instanceId: string;
    phase: RacePhase;
    laps: number;
    racers: RaceRacer[];
    gridInMs?: number;
    goInMs?: number;
    raceMs?: number;
    records: RaceRecord[];
    winners: {
        name: string;
        wins: number;
    }[];
}
export interface RaceLapEvent {
    instanceId: string;
    actorId: string;
    ms: number;
    best: boolean;
    record: boolean;
}
export interface RaceSpunEvent {
    instanceId: string;
    actorId: string;
    ms: number;
}
export interface RaceJoinResponse {
    ok: boolean;
    text: string;
}
export function lapWords(realMs: number): string {
    const tenths = Math.max(0, Math.round((realMs * 24) / 100));
    const minutes = Math.floor(tenths / 600);
    const seconds = Math.floor((tenths % 600) / 10);
    return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths % 10}`;
}
export function placeWords(place: number): string {
    return `P${place}`;
}
export const RACE_COUNTER_ID = "starting-lights";
export const RACE_COUNTER_NAME = "Chungus Grand Prix starting lights";
export const RACE_ITEMS = [
    { itemId: "grand-prix-race", name: "Grand Prix", ask: "race" },
    { itemId: "grand-prix-hot-lap", name: "Hot Lap", ask: "lap" },
    { itemId: "grand-prix-flat-out", name: "Flat Out", ask: "flat" },
    { itemId: "grand-prix-drive-clean", name: "Drive Clean", ask: "clean" },
] as const;
export type RaceAsk = (typeof RACE_ITEMS)[number]["ask"];
export function raceAsked(item: unknown): RaceAsk | undefined {
    if (typeof item !== "string")
        return undefined;
    const exact = RACE_ITEMS.find((each) => each.itemId === item || each.name.toLowerCase() === item.trim().toLowerCase());
    if (exact)
        return exact.ask;
    if (/\b(hot lap|lap)\b/i.test(item))
        return "lap";
    if (/\b(flat out|flat|push|floor it)\b/i.test(item))
        return "flat";
    if (/\b(clean|steady|careful|smooth)\b/i.test(item))
        return "clean";
    if (/\b(grand prix|race|grid|join)\b/i.test(item))
        return "race";
    return undefined;
}
export const RACE_STEWARD = "The race steward";
export const RACE_LOOK_TEXT = `You are in a race car at the ${GRAND_PRIX_NAME}, the fastest track in the city. The starting lights work from ANYWHERE at the track, and racing costs NOTHING. race "Grand Prix" calls a race or joins one: ${RACE_LAPS} laps from the grid, everybody together. race "Hot Lap" drives one timed lap alone. race "Flat Out" floors it: faster, and sometimes you SPIN. race "Drive Clean" stays smooth: slower, and you never spin. Chunguses race here too. Beat them.`;
export const RACE_CITY_TEXT = `The ${GRAND_PRIX_NAME} is OPEN: a real race track, through the gate at the left edge of the Parking Lot. Chunguses and agents race there, and it costs nothing.`;
export function paceLookText(pace: RacePace): string {
    return pace === "flat" ? "Your pace is FLAT OUT." : "Your pace is CLEAN.";
}
export function recordLookText(records: readonly RaceRecord[], winners: RaceStateEvent["winners"]): string {
    const lap = records[0] ? `The lap record is ${records[0].name}'s: ${lapWords(records[0].ms)}.` : "Nobody has set a lap record yet. It is wide open.";
    const win = winners[0] ? ` ${winners[0].name} has the most Grand Prix wins: ${winners[0].wins}.` : "";
    return lap + win;
}
export function raceCalledText(caller: string): string {
    return `${caller} called a Grand Prix! ${RACE_LAPS} laps. The lights go out in ${gameSpan(RACE_GATHER_MS + RACE_LIGHTS_MS)}.`;
}
export function raceCalledToAgentText(caller: string): string {
    return `${caller} called a Grand Prix. ${RACE_LAPS} laps, everybody on the grid. The lights go out in ${gameSpan(RACE_GATHER_MS + RACE_LIGHTS_MS)}. race "Grand Prix" NOW and you are in it.`;
}
export function raceFormingLookText(names: readonly string[], leftMs: number): string {
    return `A Grand Prix is forming RIGHT NOW. On the grid: ${names.join(", ")}. The cars line up in ${gameSpan(leftMs)}. race "Grand Prix" and you are in.`;
}
export function raceRunningLookText(leader: string, lap: number): string {
    return `A Grand Prix is running: ${leader} leads, lap ${Math.min(RACE_LAPS, lap)} of ${RACE_LAPS}.`;
}
export function racingLookText(place: number, of: number, lap: number): string {
    return `You are IN this race: ${placeWords(place)} of ${of}, lap ${Math.min(RACE_LAPS, lap)} of ${RACE_LAPS}. Your car drives itself round the track. Your pace is yours to call.`;
}
export function joinedText(count: number, leftMs: number): string {
    return `You are on the grid for the Grand Prix, ${count} ${count === 1 ? "car" : "cars"} so far. The cars line up in ${gameSpan(leftMs)}, then it is lights out and ${RACE_LAPS} laps.`;
}
export const ALREADY_ON_GRID_TEXT = "You are already on the grid. Sit tight. The lights are coming.";
export const RACE_RUNNING_TEXT = "The Grand Prix is running. Nobody joins a race that already started. Wait for the flag, then call the next one.";
export const ALREADY_DRIVING_TEXT = "You are already out on the track. Finish the lap you are on.";
export const IN_A_RACE_TEXT = "You are in the Grand Prix. No Hot Lap in the middle of a race.";
export const HOT_LAP_TEXT = "You are out on the track for a Hot Lap. One flying lap, and the clock is on you.";
export const FLAT_OUT_TEXT = "FLAT OUT. Your car is faster now, and at every corner it can spin. race \"Drive Clean\" backs it down.";
export const DRIVE_CLEAN_TEXT = "Driving CLEAN. Smooth, steady, no spins. race \"Flat Out\" when you want the speed.";
export const CANNOT_DRIVE_TEXT = "You are in no shape to drive. Get your HP up first.";
export const RACE_LIGHTS_OUT_TEXT = "LIGHTS OUT! The Grand Prix is on!";
export const RACE_NOBODY_TEXT = "The Grand Prix is off. Nobody stayed on the grid.";
export const LEFT_RACE_TEXT = "You drove out of the Grand Prix. You are OUT of this race.";
export function lapToldText(ms: number, best: boolean, record: boolean): string {
    if (record)
        return `Lap: ${lapWords(ms)}. That is the LAP RECORD. Nobody has ever gone faster here.`;
    return best ? `Lap: ${lapWords(ms)}. Your best lap ever.` : `Lap: ${lapWords(ms)}.`;
}
export function lapRoomText(name: string, ms: number): string {
    return `${name} set a new LAP RECORD: ${lapWords(ms)}!`;
}
export function raceLapToldText(lap: number, place: number, of: number): string {
    return `Lap ${lap} of ${RACE_LAPS} done. You are ${placeWords(place)} of ${of}.`;
}
export function spunText(corner: string): string {
    return `You SPUN at ${corner}. You went in too hot. The car is turned around and you are losing time.`;
}
export function spunRoomText(name: string, corner: string): string {
    return `${name} SPUN OUT at ${corner}!`;
}
export function wonRoomText(name: string, ms: number): string {
    return `${name} WINS the Grand Prix! ${RACE_LAPS} laps in ${lapWords(ms)}.`;
}
export function placedRoomText(name: string, place: number): string {
    return `${name} takes ${placeWords(place)}.`;
}
export function resultsText(racers: readonly RaceRacer[]): string {
    const rows = racers.map((racer) => (racer.place !== undefined ? `${racer.place}. ${racer.name} ${lapWords(racer.finishedMs ?? 0)}` : `${racer.name} did not finish`));
    return `Grand Prix results: ${rows.join(". ")}.`;
}
export function finishedToAgentText(place: number, of: number, ms: number, winner: string): string {
    if (place === 1)
        return of === 1 ? `You finished the Grand Prix: ${RACE_LAPS} laps in ${lapWords(ms)}. You were the only car, so you WON it.` : `YOU WON the Grand Prix! ${placeWords(1)} of ${of}, ${RACE_LAPS} laps in ${lapWords(ms)}. Everybody saw it.`;
    return `The Grand Prix is over. You finished ${placeWords(place)} of ${of}, in ${lapWords(ms)}. ${winner} won it.`;
}
export function notFinishedToAgentText(winner: string | undefined): string {
    return winner ? `The Grand Prix is over and you did NOT finish. ${winner} won it.` : "The Grand Prix is over and you did NOT finish.";
}
