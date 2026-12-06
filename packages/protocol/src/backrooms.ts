import { registerCollectibles } from "./catalog.js";
import { backroomsText } from "./backroomsWords.js";
import { BACKROOMS_ROOM, CUTTING_ROOM, type MazeWay } from "./backroomsMaze.js";
export const BACKROOMS_FILE_NAME = "backrooms.json";
export const BACKROOMS_READ_MS = 2000;
export const BOTSCO_BACKDOOR_SPAWN = "backdoor";
export type BackroomsStage = "armed" | "maze" | "cutting" | "rescued" | "carded" | "open" | "done" | "burgers";
const STAGES: readonly BackroomsStage[] = ["armed", "maze", "cutting", "rescued", "carded", "open", "done", "burgers"];
export interface BackroomsState {
    rescuer: string;
    victim: string;
    stage: BackroomsStage;
    node?: string;
    visited?: string[];
    quits?: number;
    run?: number;
    told?: string[];
}
export function backroomsOf(file: unknown): BackroomsState | null {
    if (!file || typeof file !== "object" || Array.isArray(file))
        return null;
    const given = file as Record<string, unknown>;
    if (typeof given.rescuer !== "string" || !given.rescuer || typeof given.victim !== "string" || !given.victim)
        return null;
    const stage = STAGES.includes(given.stage as BackroomsStage) ? (given.stage as BackroomsStage) : "armed";
    return {
        rescuer: given.rescuer, victim: given.victim, stage,
        ...(typeof given.node === "string" ? { node: given.node } : {}),
        ...(Array.isArray(given.visited) ? { visited: given.visited.filter((id): id is string => typeof id === "string") } : {}),
        ...(typeof given.quits === "number" ? { quits: given.quits } : {}),
        ...(typeof given.run === "number" ? { run: given.run } : {}),
        ...(Array.isArray(given.told) ? { told: given.told.filter((key): key is string => typeof key === "string") } : {}),
    };
}
export interface ActorBackrooms {
    role: "rescuer" | "victim";
    stage: BackroomsStage;
    node?: string;
    visited?: string[];
}
export const QUIT_HP = 25;
export const QUIT_COINS = 500;
export const TABLE_HP_EVERY_MS = 15000;
export const TABLE_HP_FLOOR = 5;
export const PRESSURE_SECONDS: readonly [
    number,
    number
] = [25, 45];
export const RESCUE_BEAT_MS = 2600;
export const RESCUE_BEATS = 7;
export const VICTIM_BACK_HP = 100;
export const CUTTING_SPOTS = {
    table: [975, 600], butcher: [790, 880], shot: [790, 1010], entry: [960, 1030], freed: [1560, 760],
} as const satisfies Record<string, readonly [
    number,
    number
]>;
export const CUTTING_ENTRY_SPAWN = "maze";
export const DIE_PLAY_MS = 6000;
export const KEYCARD_ITEM_ID = "botsco-keycard";
registerCollectibles([{ id: KEYCARD_ITEM_ID, name: backroomsText("keycard.name") || "Keycard", kind: "collectible" }]);
export const BACKROOMS_ACTIONS = {
    save: "SAVE_PIP2", quit: "QUIT_MAZE", rescue: "RESCUE PIP2", die: "LET PIP2 DIE", loot: "LOOT_KEYCARD", use: "USE_KEYCARD",
} as const;
export type BackroomsActionKey = keyof typeof BACKROOMS_ACTIONS;
const DO_LEAD = "Do: ";
export function doId(action: string): string {
    return `${DO_LEAD}${action.trim()}`;
}
export function doAsked(id: string): string | undefined {
    return id.startsWith(DO_LEAD) ? id.slice(DO_LEAD.length).trim() : undefined;
}
const plain = (action: string): string => action.toUpperCase().replace(/[^A-Z0-9]+/g, "");
export function backroomsAction(asked: string): BackroomsActionKey | undefined {
    const wanted = plain(asked);
    return (Object.keys(BACKROOMS_ACTIONS) as BackroomsActionKey[]).find((key) => plain(BACKROOMS_ACTIONS[key]) === wanted);
}
export const MAZE_DOORS: Readonly<Record<MazeWay, {
    at: readonly [
        number,
        number
    ];
    inside: readonly [
        number,
        number
    ];
    facing: "up" | "down" | "left" | "right";
}>> = {
    north: { at: [960, 410], inside: [960, 480], facing: "down" },
    east: { at: [1760, 560], inside: [1640, 600], facing: "left" },
    south: { at: [960, 1050], inside: [960, 950], facing: "up" },
    west: { at: [160, 560], inside: [280, 600], facing: "right" },
};
export function mazeDoorId(way: MazeWay): string {
    return `${way}-door`;
}
export { BACKROOMS_ROOM, CUTTING_ROOM };
export interface BackroomsBeatEvent {
    locationId: string;
    instanceId: string;
    kind: "rescue" | "die";
    beat: number;
    rescuerId: string;
    victimId: string;
    sentAt: number;
}
export interface BotscoCleanResponse {
    clean: boolean;
}
