import type { ActorCredentials, ActorKind } from "./index.js";
import type { AgentActivityKind } from "./activity.js";
import type { PalantirTarget } from "./palantir.js";
import { catalogItem, catalogItems } from "./catalog.js";
export interface PalantirWho {
    id: string;
    name: string;
    kind: ActorKind;
}
export interface PalantirItem {
    id: string;
    name: string;
    quantity?: number;
}
export interface PalantirLogLine {
    n: number;
    at: number;
    t: "said" | "did" | "notice" | "in" | "out" | "mark";
    room: string;
    roomName: string;
    copy?: string;
    from?: PalantirWho;
    to?: PalantirWho;
    via?: "phone" | "cell" | "text" | "intercom";
    kind?: AgentActivityKind;
    text: string;
    items?: PalantirItem[];
}
export interface PalantirStoredLine extends Omit<PalantirLogLine, "n"> {
    ears?: string[];
}
export interface PalantirDay {
    day: number;
    lines: number;
}
export interface PalantirDaysRequest {
    credentials: ActorCredentials;
    target: PalantirTarget;
}
export interface PalantirDaysResponse {
    today: number;
    days: PalantirDay[];
}
export interface PalantirLogRequest {
    credentials: ActorCredentials;
    target: PalantirTarget;
    day?: number;
    after?: number;
}
export interface PalantirLogResponse {
    day: number;
    lines: PalantirLogLine[];
    last: number;
}
export interface PalantirMarkRequest {
    credentials: ActorCredentials;
    target: PalantirTarget;
    note: string;
}
export const PALANTIR_MARK_MAX = 400;
export const PALANTIR_MARK_EMPTY = "Type the note first.";
export const PALANTIR_TWIN_MS = 1000;
export const PALANTIR_CALL_TWIN_MS = 1500;
export const PALANTIR_SETTLE_MS = 1500;
const TWIN_REACH = 40;
export function palantirShows(target: PalantirTarget, line: PalantirStoredLine): boolean {
    if ("locationId" in target)
        return line.room === target.locationId && line.t !== "did";
    const id = target.agentId;
    if (line.t === "did")
        return line.from?.id === id;
    if (line.t === "in" || line.t === "out")
        return line.from?.id !== id && !!line.ears?.includes(id);
    return line.from?.id === id || line.to?.id === id || !!line.ears?.includes(id);
}
function near(lines: readonly PalantirStoredLine[], at: number, reachMs: number, test: (other: PalantirStoredLine) => boolean): boolean {
    const line = lines[at];
    for (let index = Math.max(0, at - TWIN_REACH); index < Math.min(lines.length, at + TWIN_REACH + 1); index += 1) {
        if (index !== at && Math.abs(lines[index].at - line.at) <= reachMs && test(lines[index]))
            return true;
    }
    return false;
}
function isTwin(target: PalantirTarget, lines: readonly PalantirStoredLine[], at: number): boolean {
    if (!("agentId" in target))
        return false;
    const id = target.agentId;
    const line = lines[at];
    if (line.t === "notice") {
        return near(lines, at, PALANTIR_TWIN_MS, (other) => other.t === "did" && other.from?.id === id && line.text.startsWith(other.from.name));
    }
    if (line.t === "said" && !line.via && line.from?.id === id) {
        return near(lines, at, PALANTIR_CALL_TWIN_MS, (other) => other.t === "said" && !!other.via && other.from?.id === id && line.text.includes(other.text));
    }
    return false;
}
export function palantirView(target: PalantirTarget, lines: readonly PalantirStoredLine[], after: number = 0, upTo: number = lines.length): PalantirLogLine[] {
    const shown: PalantirLogLine[] = [];
    for (let index = Math.max(0, after); index < Math.min(upTo, lines.length); index += 1) {
        const stored = lines[index];
        if (!palantirShows(target, stored) || isTwin(target, lines, index))
            continue;
        const { ears: _ears, ...line } = stored;
        shown.push({ n: index + 1, ...line });
    }
    return shown;
}
export function palantirActiveWords(kind: AgentActivityKind | undefined, text: string): string {
    for (const [from, to] of PASSIVE[kind ?? ""] ?? []) {
        if (from.test(text))
            return text.replace(from, to);
    }
    return text;
}
const PASSIVE: Readonly<Record<string, readonly (readonly [
    RegExp,
    string
])[]>> = {
    ate: [[/^(.+?) had (.+)\.$/, "$1 ate $2."]],
    city: [
        [/ and was paid (\d[\d,]*) coins\.$/, " and earned $1 coins."],
        [/^(.+) was promoted to (.+) at (.+)\.$/, "$3 promoted $1 to $2."],
        [/^(.+) was FIRED as (.+) at (.+) by (.+), for not listening/, "$4 FIRED $1 as $2 at $3, for not listening"],
        [/^(.+) was fired as (.+) at (.+) for missing /, "$3 fired $1 as $2 for missing "],
        [/^(.+) could not pay the rent and was put out of (.+)\.$/, "$1 could not pay the rent. $2 threw $1 out."],
    ],
    zapped: [
        [/^(.+) stood still for (.+) and got zapped awake\.$/, "The mall zapped $1 awake after $2 of standing still."],
        [/ and got shocked/, " and took a shock"],
    ],
    released: [
        [/^(.+) was let out of (.+) early by (.+)\.$/, "$3 let $1 out of $2 early."],
        [/^(.+) was let out of (.+)\.$/, "$2 let $1 out."],
    ],
    solitary: [
        [/^(.+) was put in solitary confinement by (.+)\.$/, "$2 put $1 in solitary confinement."],
        [/^(.+) was brought back from solitary by (.+)\.$/, "$2 brought $1 back from solitary."],
    ],
    hearing: [[/^(.+)'s appeal was heard in (.+)\.$/, "$2 heard $1's appeal."]],
    "entered-room": [
        [/^(.+) was let out of (.+) by (.+)\.$/, "$3 let $1 out of $2."],
        [/^(.+) was pulled off the table in MKULTRA by (.+)\.$/, "$2 pulled $1 off the table in MKULTRA."],
        [/^(.+) was brought round with defibrillator paddles by (.+)\.$/, "$2 brought $1 round with defibrillator paddles."],
    ],
    storage: [
        [/^(.+) was got out of its tank in the (.+) by (.+), for (\d+) coins\.$/, "$3 got $1 out of its tank in the $2 for $4 coins."],
        [/^(.+) couldn't pay another month in (.+) and was let out\.$/, "$1 couldn't pay another month in $2. $2 let $1 out."],
    ],
};
export function palantirOwnWords(name: string | undefined, text: string): {
    verb: string;
    rest: string;
} | undefined {
    if (!name || !text.startsWith(`${name} `))
        return undefined;
    const words = text.slice(name.length + 1);
    const cut = words.search(/\s/);
    const verb = cut < 0 ? words : words.slice(0, cut);
    if (!/^[a-z]/.test(verb))
        return undefined;
    return { verb: verb[0].toUpperCase() + verb.slice(1), rest: cut < 0 ? "" : words.slice(cut) };
}
export interface PalantirHop {
    from?: string;
    to: string;
    by: "walk" | "elevator" | "flight";
}
export function palantirHop(line: {
    kind?: AgentActivityKind;
    text: string;
}): PalantirHop | undefined {
    if (line.kind === "entered-room") {
        const walked = / walked into (.+) from (.+)\.$/.exec(line.text);
        if (walked)
            return { from: walked[2], to: walked[1], by: "walk" };
        const flew = / turned up in (.+), on vacation\.$/.exec(line.text);
        return flew ? { to: flew[1], by: "flight" } : undefined;
    }
    if (line.kind === "elevator") {
        const rode = / stepped out in (.+)\.$/.exec(line.text);
        return rode ? { to: rode[1], by: "elevator" } : undefined;
    }
    return undefined;
}
export const PALANTIR_TRIP_GAP_MS = 150000;
export function palantirSameTrip(last: PalantirHop, lastAt: number, next: PalantirHop, nextAt: number): boolean {
    return nextAt - lastAt <= PALANTIR_TRIP_GAP_MS && (next.from === undefined || next.from === last.to);
}
export function palantirTripWords(hops: readonly PalantirHop[]): {
    verb: string;
    rest: string;
} {
    const first = hops[0];
    const stops = hops.map((hop, index) => (hop.by === "elevator" && (index > 0 || first.by !== "elevator") ? `${hop.to} (elevator)` : hop.to)).join(" → ");
    if (first.by === "elevator")
        return { verb: "Rode", rest: ` the elevator to ${stops}` };
    if (first.by === "flight")
        return { verb: "Flew", rest: ` to ${stops}` };
    return { verb: "Walked", rest: first.from ? ` from ${first.from} → ${stops}` : ` to ${stops}` };
}
export type PalantirAction = "move" | "seat" | "eat" | "buy" | "pay" | "play" | "deal" | "home" | "phone" | "law" | "hurt" | "fit" | "store" | "door" | "other";
const ACTION_OF: Readonly<Partial<Record<AgentActivityKind, PalantirAction>>> = {
    elevator: "move", sat: "seat", stood: "seat", squeezed: "hurt", kicked: "hurt", zapped: "hurt", bought: "buy", ate: "eat", claw: "play", casino: "play",
    bank: "pay", fund: "pay", arrested: "law", released: "law", robbed: "law", solitary: "law", appealed: "law", hearing: "law", ruled: "law", dealt: "deal",
    storage: "store", chungball: "store", gym: "fit", boxing: "fit", arrived: "door", left: "door",
};
export function palantirAction(kind: AgentActivityKind | undefined, text: string): PalantirAction {
    if (!kind)
        return "other";
    if (kind === "entered-room")
        return palantirHop({ kind, text }) ? "move" : / round[ .]/.test(text) ? "hurt" : "other";
    if (kind !== "city")
        return ACTION_OF[kind] ?? "other";
    if (/ (hit a pothole|stopped, bent over|is ON FIRE|got down on hands and knees|got back up on two feet)|charred/.test(text))
        return "hurt";
    if (/ (called|texted) | cell service| on the phone/.test(text))
        return "phone";
    if (/ (bought|sold) \d+ \S+ at \$| worked a day | earned | was paid | promoted | started a career | fired | FIRED | filled /.test(text))
        return "pay";
    if (/ (took a shower|brushed|wrote a note|rented|rang|let|invited)\b|\b(fridge|safe|rent)\b/.test(text))
        return "home";
    return "other";
}
export function palantirFood(items: readonly {
    itemId: string;
    quantity: number;
}[]): PalantirItem[] {
    return items.flatMap((entry) => {
        const item = catalogItem(entry.itemId);
        return item && item.kind === "food" && entry.quantity > 0 ? [{ id: item.id, name: item.name, quantity: entry.quantity }] : [];
    });
}
let named: {
    find: RegExp;
    byName: Map<string, {
        id: string;
        name: string;
    }>;
} | undefined;
export function palantirNamedItems(text: string): PalantirItem[] | undefined {
    if (!named) {
        const byName = new Map(catalogItems().filter((item) => item.name.length >= 3).map((item) => [item.name, { id: item.id, name: item.name }]));
        const names = [...byName.keys()].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        named = { find: new RegExp(`(?:^|\\s)(an?|the|ate|drank|had|bought|won|sold|\\d+) (${names.join("|")})(?![\\w-])`, "g"), byName };
    }
    const found = new Map<string, PalantirItem>();
    for (const match of text.matchAll(named.find)) {
        const item = named.byName.get(match[2]);
        if (!item || found.has(item.id))
            continue;
        found.set(item.id, { ...item, ...(/^\d+$/.test(match[1]) && Number(match[1]) > 1 ? { quantity: Number(match[1]) } : {}) });
    }
    return found.size > 0 ? [...found.values()] : undefined;
}
