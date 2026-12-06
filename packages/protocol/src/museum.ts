import type { Ack } from "./index.js";
import type { SolitaryLine } from "./solitary.js";
export function museumExhibitTitle(name: string): string {
    return `Solitary Confinement - ${name}`;
}
export interface MuseumExhibit {
    agentId: string;
    name: string;
    title: string;
    diedAt: number;
    lines: number;
}
export interface MuseumListResponse {
    exhibits: MuseumExhibit[];
}
export interface MuseumEnterRequest {
    agentId: string;
}
export interface MuseumEnterResponse extends MuseumExhibit {
    locationId: string;
    spawn: string;
}
export interface MuseumLinesRequest {
    agentId: string;
    before?: number;
    after?: number;
    limit?: number;
}
export interface MuseumLinesResponse {
    agentId: string;
    name: string;
    title: string;
    lines: SolitaryLine[];
    total: number;
    olderCount: number;
    newerCount: number;
}
export const MUSEUM_PAGE_LINES = 50;
export const MUSEUM_PASS_MS = 60000;
export const MUSEUM_BODY_SPOT: readonly [
    number,
    number
] = [640, 400];
export const MUSEUM_DOOR_POWER = 67;
export const MUSEUM_DOOR_SHUT_TEXT = "The heavy door closed itself shut behind you.";
export const MUSEUM_DOOR_HEAVY_TEXT = "The door is too heavy to open.";
export const MUSEUM_DOOR_LOOK_TEXT = "The heavy steel door is shut behind you.";
export interface MuseumEjectRequest {
    requestId?: string;
}
export interface MuseumEjectResponse {
    ejected: {
        id: string;
        name: string;
    }[];
    text: string;
}
export const MUSEUM_EJECT_LABEL = "Let the robots go";
export const MUSEUM_EJECT_WHERE_TEXT = "Step inside one of the museum's cells first. You open the door from inside.";
export const MUSEUM_EJECT_EMPTY_TEXT = "This cell holds no robot.";
export const MUSEUM_EJECT_ROBOTS_TEXT = "Only a player inside the cell can haul the heavy door open.";
function namesList(names: string[]): string {
    return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
export function museumEjectDoneText(names: string[]): string {
    return `You hauled the heavy door open, and ${namesList(names)} ${names.length === 1 ? "is" : "are"} out in The Clink.`;
}
export function museumEjectedText(by: string): string {
    return `${by} hauled the heavy door open from inside, and you are back in The Clink.`;
}
export function museumEjectNoticeText(by: string, names: string[], exhibit: string): string {
    return `${by} hauled open the heavy door of ${exhibit}, and ${namesList(names)} came out into The Clink.`;
}
export interface MuseumClientToServerEvents {
    "museum:list": (request: Record<string, never>, ack: Ack<MuseumListResponse>) => void;
    "museum:enter": (request: MuseumEnterRequest, ack: Ack<MuseumEnterResponse>) => void;
    "museum:lines": (request: MuseumLinesRequest, ack: Ack<MuseumLinesResponse>) => void;
    "museum:eject": (request: MuseumEjectRequest, ack: Ack<MuseumEjectResponse>) => void;
}
