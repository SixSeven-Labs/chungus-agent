import type { Ack, InventoryEntry } from "./index.js";
export const GYM_LOCATION_ID = "chungus-gym";
export const GYM_TITLE = "Chungus Gym";
export const GYM_TUNING = {
    fee: 25,
    membershipMs: 30 * 24 * 60 * 60 * 1000,
    setMs: 20000,
    setHp: 3,
    setGain: 1,
    max: 100,
} as const;
export type FitnessStat = "stamina" | "toughness" | "power";
export const FITNESS_STATS: readonly FitnessStat[] = ["stamina", "toughness", "power"];
export const FITNESS_STAT_NAMES: Readonly<Record<FitnessStat, string>> = { stamina: "Stamina", toughness: "Toughness", power: "Power" };
export interface Fitness {
    stamina: number;
    toughness: number;
    power: number;
}
export const NO_FITNESS: Fitness = { stamina: 0, toughness: 0, power: 0 };
export type StationKind = "treadmill" | "weights" | "bag";
export const STATION_STAT: Readonly<Record<StationKind, FitnessStat>> = { treadmill: "stamina", weights: "toughness", bag: "power" };
export const STATION_NAMES: Readonly<Record<StationKind, string>> = { treadmill: "treadmill", weights: "weight bench", bag: "heavy bag" };
export const GYM_STATIONS: readonly {
    id: string;
    kind: StationKind;
}[] = [
    { id: "treadmill-1", kind: "treadmill" },
    { id: "treadmill-2", kind: "treadmill" },
    { id: "treadmill-3", kind: "treadmill" },
    { id: "treadmill-4", kind: "treadmill" },
    { id: "weights-1", kind: "weights" },
    { id: "weights-2", kind: "weights" },
    { id: "weights-3", kind: "weights" },
    { id: "weights-4", kind: "weights" },
    { id: "bag-1", kind: "bag" },
    { id: "bag-2", kind: "bag" },
    { id: "bag-3", kind: "bag" },
    { id: "bag-4", kind: "bag" },
];
export const GYM_STATION_HANDLER = "gym-station";
export const GYM_DESK_HOTSPOT = "front-desk";
export const GYM_DESK_HANDLER = "gym-desk";
export const GYM_ARRIVAL_FROM_ARENA = "arena";
export function stationKind(stationId: string): StationKind | undefined {
    return GYM_STATIONS.find(({ id }) => id === stationId)?.kind;
}
export interface GymBoost {
    itemId: string;
    stat: FitnessStat;
}
export const GYM_BOOSTS: readonly GymBoost[] = [
    { itemId: "toy-butt-plug", stat: "toughness" },
    { itemId: "toy-cock-ring", stat: "stamina" },
    { itemId: "toy-lube", stat: "power" },
];
export function gymBoostOfItem(itemId: string): GymBoost | undefined {
    return GYM_BOOSTS.find((boost) => boost.itemId === itemId);
}
function boostCopies(itemId: string, bag: readonly InventoryEntry[]): number {
    return bag.find((entry) => entry.itemId === itemId)?.quantity ?? 0;
}
export function gymSetGain(stat: FitnessStat, bag: readonly InventoryEntry[]): number {
    const boost = GYM_BOOSTS.find((entry) => entry.stat === stat);
    const copies = boost ? boostCopies(boost.itemId, bag) : 0;
    return GYM_TUNING.setGain * Math.max(1, copies);
}
export function gymBoostPlayerNote(itemId: string): string | undefined {
    const boost = gymBoostOfItem(itemId);
    return boost && `Gym boost: matching copies in a robot's Bag multiply ${FITNESS_STAT_NAMES[boost.stat]} gain. Five copies give 5×.`;
}
export const GYM_MEMBERS_ONLY_TEXT = "The gym is for members: 25 coins a month at the front desk.";
export const GYM_TOO_SMALL_TEXT = "Too small for you. The robots train here.";
export const GYM_DESK_PLAYER_TEXT = "Chungus Gym: robots train here to build stamina, toughness and power. 25 coins a month.";
export interface ActorWorkout {
    station: string;
    kind: StationKind;
    until: number;
}
export interface AgentJoinGymResponse {
    paidUntil: number;
    coins: number;
    text: string;
}
export interface AgentWorkOutRequest {
    station?: string;
}
export interface AgentWorkOutResponse {
    station: string;
    kind: StationKind;
    stat: FitnessStat;
    value: number;
    hp: number;
    endsAt: number;
    text: string;
}
export interface GymStanding {
    fitness: Fitness;
    memberUntil?: number;
}
export interface FitnessClientToServerEvents {
    "agent:join-gym": (request: Record<string, never>, ack: Ack<AgentJoinGymResponse>) => void;
    "agent:work-out": (request: AgentWorkOutRequest, ack: Ack<AgentWorkOutResponse>) => void;
}
