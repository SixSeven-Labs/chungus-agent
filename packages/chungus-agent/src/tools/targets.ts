import { commandWords, useWords, HOME_ALREADY_IN_BED_TEXT, HOME_BED_SEAT, HOME_COUCH_SEATS, CEO_DESK_SEAT } from "@chungus/protocol";
import type { ActVerb, AgentAct, AgentActItem, AgentElevatorButton, AgentExit, AgentLook, AgentPoint, AgentSeat, AgentShop, AgentShopItem, AgentThing, AgentWalkTarget, AgentBagItem } from "@chungus/protocol";
export type Found<T> = {
    ok: true;
    value: T;
    label: string;
} | {
    ok: false;
    message: string;
};
function normal(value: string): string {
    return value.toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");
}
function distanceBetween(a: AgentPoint, b: AgentPoint): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
}
interface Candidate<T> {
    value: T;
    label: string;
    names: string[];
    at?: AgentPoint;
}
function pick<T>(wanted: string, candidates: Candidate<T>[], from: AgentPoint): Candidate<T> | undefined {
    const target = normal(wanted);
    if (!target)
        return undefined;
    const nearest = (found: Candidate<T>[]): Candidate<T> | undefined => [...found].sort((a, b) => ((a.at ? distanceBetween(a.at, from) : 0) - (b.at ? distanceBetween(b.at, from) : 0)))[0];
    const exact = candidates.filter((candidate) => candidate.names.some((name) => normal(name) === target));
    if (exact.length > 0)
        return nearest(exact);
    const holds = candidates.filter((candidate) => candidate.names.some((name) => normal(name).includes(target)));
    if (holds.length > 0)
        return nearest(holds);
    const askedWords = nameWords(wanted);
    const asked = new Set(askedWords);
    const head = askedWords[askedWords.length - 1];
    if (asked.size > 0) {
        const shared = candidates.map((candidate) => {
            const words = new Set(candidate.names.flatMap(nameWords).filter((word) => asked.has(word)));
            return { candidate, count: words.size + (head && words.has(head) ? 0.5 : 0) };
        });
        const most = Math.max(0, ...shared.map((each) => each.count));
        if (most > 0)
            return nearest(shared.filter((each) => each.count === most).map((each) => each.candidate));
    }
    return nearest(candidates.filter((candidate) => candidate.names.some((name) => normal(name).length >= 3 && target.includes(normal(name)))));
}
function list(names: string[], none: string): string {
    const unique = [...new Set(names)];
    return unique.length > 0 ? unique.join(", ") : none;
}
export function doorLabel(exit: AgentExit): string {
    return `${exit.label} (to ${exit.leadsToName})`;
}
function plainName(label: string): string {
    return label.replace(/\s*\([^)]*\)$/, "");
}
export function describeTargets(look: AgentLook): string {
    const sections: [
        string,
        string[]
    ][] = [
        ["Doors", look.exits.map(doorLabel)],
        ["People here", look.people.map((person) => person.name)],
        ["Things to walk up to", [
                ...look.shops.map((shop) => shop.name),
                ...placedActs(look).map((act) => act.target),
                ...look.things.map((thing) => thing.label),
                ...look.landmarks.map((landmark) => plainName(landmark.label)),
            ]],
        ["Seats", look.seats.map((seat) => seat.label)],
    ];
    return sections
        .map(([name, entries]) => [name, [...new Set(entries)]] as const)
        .filter(([, entries]) => entries.length > 0)
        .sort((a, b) => a[1].length - b[1].length)
        .map(([name, entries]) => `${name}: ${entries.join(", ")}.`)
        .join(" ");
}
export function parsePoint(text: string): AgentPoint | null {
    const match = /^\s*\(?\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*\)?\s*$/.exec(text);
    return match ? { x: Number(match[1]), y: Number(match[2]) } : null;
}
export interface WalkChoice {
    target: AgentWalkTarget;
    kind: "door" | "person" | "seat" | "counter" | "thing" | "spot";
    label: string;
    leadsTo?: {
        id: string;
        name: string;
    };
}
export function doorTarget(exit: AgentExit): AgentWalkTarget {
    return { kind: "door", door: exit.id };
}
function withThe(label: string): string {
    return /^(the|a|an)\s/i.test(label) ? label : `the ${label}`;
}
function walkCandidates(look: AgentLook): Candidate<WalkChoice>[] {
    return [
        ...look.people.map((person) => ({
            value: { target: { kind: "actor" as const, actor: person.id }, kind: "person" as const, label: person.name },
            label: person.name, names: [person.name, person.id], at: person.at,
        })),
        ...look.shops.map((shop) => ({
            value: { target: { kind: "thing" as const, thing: shop.id }, kind: "counter" as const, label: shop.name },
            label: shop.name, names: [shop.name, shop.id], at: shop.at,
        })),
        ...placedActs(look).map((act) => ({
            value: { target: { kind: "thing" as const, thing: act.id }, kind: "counter" as const, label: act.target },
            label: act.target, names: [act.target, act.id], at: act.at,
        })),
        ...look.things.map((thing) => ({
            value: { target: { kind: "thing" as const, thing: thing.id }, kind: "thing" as const, label: withThe(thing.label) },
            label: thing.label, names: [thing.label, thing.id], at: thing.at,
        })),
        ...look.seats.map((seat) => ({
            value: { target: { kind: "thing" as const, thing: seat.id }, kind: "seat" as const, label: withThe(seat.label) },
            label: seat.label, names: [seat.label, seat.id], at: seat.at,
        })),
        ...look.landmarks.map((landmark) => ({
            value: { target: { kind: "thing" as const, thing: landmark.id }, kind: "thing" as const, label: withThe(landmark.label) },
            label: landmark.label, names: [landmark.label, plainName(landmark.label), landmark.id], at: landmark.at,
        })),
        ...look.exits.map((exit) => ({
            value: { target: doorTarget(exit), kind: "door" as const, label: withThe(exit.label), leadsTo: { id: exit.leadsTo, name: exit.leadsToName } },
            label: exit.label,
            names: [exit.label, exit.id, exit.leadsToName, exit.leadsTo, `door to ${exit.leadsToName}`, `${exit.label} to ${exit.leadsToName}`],
            at: exit.at,
        })),
    ];
}
export function findWalkTarget(look: AgentLook, to: string): Found<WalkChoice> {
    const point = parsePoint(to);
    if (point) {
        const label = `the spot ${Math.round(point.x)},${Math.round(point.y)}`;
        return { ok: true, value: { target: { kind: "point", ...point }, kind: "spot", label }, label };
    }
    const candidates = walkCandidates(look);
    const usedHere = candidates.some((candidate) => candidate.names.some((name) => normal(name) === normal(to))) ? undefined
        : actsOf(look, ["use"]).find((act) => normal(act.target) === normal(to));
    const found = usedHere ? undefined : pick(to, candidates, look.you.at);
    if (found)
        return { ok: true, value: found.value, label: found.value.label };
    const usable = usedHere ?? usableNamed(look, to);
    if (usable) {
        const item = usable.items.length === 1 ? undefined : usable.items[0]?.name;
        return { ok: false, message: `No walk needed: "${usable.target}" works from where you stand. Call ${useWords(usable.target, item)}${usable.items.length > 1 ? `, or another of its lines: ${usable.items.slice(1, 4).map((each) => `"${each.name}"`).join(", ")}` : ""}.` };
    }
    return {
        ok: false,
        message: `Nothing you can see in ${look.room.name} is called "${to}", and walk_to only reaches what is in the room you are in, so you haven't moved. Pick one of these and walk_to it: ${describeTargets(look)} A spot on the floor also works, as "x,y". For a room further away, walk through the door that leads toward it and read the next room.`,
    };
}
export function walkCallFor(look: AgentLook, id: string, name: string): string {
    return `walk_to ${JSON.stringify({ to: walkNameFor(look, id, name) })}`;
}
export function walkNameFor(look: AgentLook, id: string, name: string): string {
    const sameName = walkCandidates(look).filter((candidate) => candidate.names.some((each) => normal(each) === normal(name)));
    return sameName.length === 1 ? name.replace(/^the\s+/i, "") : id;
}
export type SeatFound = {
    ok: true;
    value: AgentSeat;
    label: string;
    instead?: {
        label: string;
        by: string;
    };
} | {
    ok: false;
    message: string;
};
export function seatInsteadText(sat: string, wanted: string, by: string): string {
    return `You sat at the ${sat} because the ${wanted} was already taken by ${by}.`;
}
const SEAT_PLACE_WORDS = new Set(["left", "right", "back", "front", "top", "bottom", "middle", "near", "far"]);
function freeSeatNear(free: AgentSeat[], wanted: AgentSeat): AgentSeat | undefined {
    const sort = (seat: AgentSeat): string[] => seat.label.toLowerCase().split(/[^a-z]+/).filter((word) => word.length > 2 && !SEAT_PLACE_WORDS.has(word));
    const mine = new Set(sort(wanted));
    const open = free.filter((seat) => seat.id !== wanted.id && seat.id !== CEO_DESK_SEAT && !/pothole/.test(seat.id));
    const alike = open.filter((seat) => sort(seat).some((word) => mine.has(word)));
    return [...(alike.length > 0 ? alike : open)].sort((a, b) => distanceBetween(a.at, wanted.at) - distanceBetween(b.at, wanted.at))[0];
}
export function findSeat(look: AgentLook, wanted: string | undefined): SeatFound {
    const free = look.seats.filter((seat) => seat.takenBy === null);
    const rerouted = (taken: AgentSeat, by: string): SeatFound => {
        const other = freeSeatNear(free, taken);
        if (!other)
            return { ok: false, message: `${by} is sitting on that ${taken.label}, and every other seat in ${look.room.name} is taken.` };
        return { ok: true, value: other, label: other.label, instead: { label: taken.label, by } };
    };
    if (look.seats.length === 0)
        return { ok: false, message: `There is nowhere to sit in ${look.room.name}.` };
    if (wanted === undefined) {
        const nearest = [...free].sort((a, b) => distanceBetween(a.at, look.you.at) - distanceBetween(b.at, look.you.at))[0];
        if (!nearest)
            return { ok: false, message: `Every seat in ${look.room.name} is taken.` };
        return { ok: true, value: nearest, label: nearest.label };
    }
    const candidates = (seats: AgentSeat[]) => seats.map((seat) => ({ value: seat, label: seat.label, names: [seat.label, seat.id], at: seat.at }));
    const exact = look.seats.filter((seat) => [seat.id, seat.label, seat.id.split("/").pop() ?? ""].some((name) => normal(name) === normal(wanted)));
    const only = exact.length === 1 ? exact[0] : undefined;
    if (only?.takenBy && only.takenBy.id !== look.you.id)
        return rerouted(only, only.takenBy.name);
    const named = pick(wanted, candidates(free), look.you.at) ?? pick(wanted, candidates(look.seats), look.you.at);
    const found = named ?? (() => {
        const nearest = [...free].sort((a, b) => distanceBetween(a.at, look.you.at) - distanceBetween(b.at, look.you.at))[0];
        return nearest ? { value: nearest, label: nearest.label, names: [] } : undefined;
    })();
    if (!found)
        return { ok: false, message: `Every seat in ${look.room.name} is taken.` };
    if (found.value.takenBy?.id === look.you.id) {
        if (found.value.id === HOME_BED_SEAT || HOME_COUCH_SEATS.includes(found.value.id))
            return { ok: false, message: HOME_ALREADY_IN_BED_TEXT };
        return { ok: false, message: `You are already sitting on that ${found.label}.` };
    }
    if (found.value.takenBy)
        return rerouted(found.value, found.value.takenBy.name);
    return { ok: true, value: found.value, label: found.label };
}
export function findShopItem(look: AgentLook, wanted: string): Found<{
    shop: AgentShop;
    item: AgentShopItem;
}> {
    const candidates = look.shops.flatMap((shop) => shop.items.map((item) => ({
        value: { shop, item }, label: item.name, names: [item.name, item.itemId], at: shop.at,
    })));
    const found = pick(wanted, candidates, look.you.at);
    const onSale = look.shops.flatMap((shop) => shop.items.filter((item) => item.forAgents && commandWords(item.name).startsWith("buy ")).map((item) => `${item.name} (${item.price} coins, ${shop.name})`));
    const forYou = onSale.length > 0
        ? ` Things here you can buy: ${onSale.join(", ")}.`
        : " The Food Court sells food you can buy; it is reached on foot, one door at a time.";
    if (found && !found.value.item.forAgents) {
        return { ok: false, message: `${found.label} doesn't come in your size: none of the clothes here do.${forYou}` };
    }
    if (found)
        return { ok: true, value: found.value, label: found.label };
    if (look.shops.length === 0)
        return { ok: false, message: `Nothing is sold in ${look.room.name}.${forYou}` };
    return { ok: false, message: `No shop in ${look.room.name} sells "${wanted}".${forYou}` };
}
function placedActs(look: AgentLook): AgentAct[] {
    const seen = new Set<string>();
    return (look.acts ?? []).filter((act) => act.here && !look.shops.some((shop) => shop.id === act.id) && !seen.has(act.id) && seen.add(act.id));
}
function shortNames(name: string): string[] {
    const cut = name.indexOf(": ");
    return cut > 0 ? [name, name.slice(cut + 2)] : [name];
}
export function findAct(look: AgentLook, verbs: readonly ActVerb[], wanted: string, on?: string): {
    act: AgentAct;
    item: AgentActItem;
} | undefined {
    let acts = (look.acts ?? []).filter((act) => verbs.includes(act.verb));
    if (on?.trim()) {
        const target = normal(on);
        const exact = acts.filter((act) => normal(act.target) === target);
        acts = exact.length > 0 ? exact : acts.filter((act) => normal(act.target).includes(target) || (normal(act.target).length >= 3 && target.includes(normal(act.target))));
    }
    const candidates = acts.flatMap((act) => act.items.map((item) => ({
        value: { act, item }, label: item.name, at: act.at,
        names: [...shortNames(item.name), item.itemId, `${act.target} ${item.name}`, ...(item.gives ?? []), ...(act.items.length === 1 ? [act.target] : [])],
    })));
    if (!wanted.trim())
        return candidates.length === 1 ? candidates[0]?.value : undefined;
    return pick(wanted, candidates, look.you.at)?.value;
}
const NAME_FILLER = new Set(["the", "a", "an", "your", "my", "his", "her", "their", "its", "of", "to", "at", "on", "in", "and", "with", "for", "glass", "big", "little", "old", "new"]);
function single(word: string): string {
    if (word.length > 4 && word.endsWith("ies"))
        return `${word.slice(0, -3)}y`;
    if (word.length > 4 && /(ch|sh|x|ss)es$/.test(word))
        return word.slice(0, -2);
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss"))
        return word.slice(0, -1);
    return word;
}
export function nameWords(text: string): string[] {
    return text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !NAME_FILLER.has(word)).map(single);
}
export function sharesWord(a: string, b: string): boolean {
    const words = new Set(nameWords(a));
    return nameWords(b).some((word) => words.has(word));
}
export function usableNamed(look: AgentLook, wanted: string): AgentAct | undefined {
    const asked = new Set(nameWords(wanted));
    if (asked.size === 0)
        return undefined;
    return actsOf(look, ["use"]).find((act) => nameWords(act.target).some((word) => asked.has(word)));
}
export function actsOf(look: AgentLook, verbs: readonly ActVerb[]): AgentAct[] {
    return (look.acts ?? []).filter((act) => verbs.includes(act.verb));
}
export function findBagItem(look: AgentLook, wanted: string): Found<AgentBagItem> {
    const found = pick(wanted, look.you.bag.map((item) => ({ value: item, label: item.name, names: [item.name, item.itemId] })), look.you.at);
    if (found)
        return { ok: true, value: found.value, label: found.label };
    const bag = look.you.bag.map((item) => `${item.name} x${item.quantity}`);
    return { ok: false, message: bag.length > 0
            ? `There is no "${wanted}" in your Bag. You have: ${bag.join(", ")}.`
            : `Your Bag is empty. Buy food at a shop first (buy).` };
}
export function findButton(look: AgentLook, wanted: string): Found<AgentElevatorButton> {
    const buttons = look.elevatorButtons;
    if (buttons.length === 0) {
        return { ok: false, message: `There are no elevator buttons in ${look.room.name}. The buttons are inside the elevator: walk in through its door first.` };
    }
    const target = normal(wanted).replace(/^(floor|button|level)/, "");
    const found = buttons.find((button) => normal(button.button) === target)
        ?? pick(wanted, buttons.map((button) => ({ value: button, label: button.button, names: [button.leadsToName, button.leadsTo] })), look.you.at)?.value;
    if (found)
        return { ok: true, value: found, label: found.button };
    const all = buttons.map((button) => `${button.button} (${button.leadsToName}${button.here ? ", where the elevator is now" : ""})`).join(", ");
    return { ok: false, message: `The elevator panel has no button "${wanted}". Its buttons: ${all}.` };
}
export function findThingFor(look: AgentLook, command: string): AgentThing | undefined {
    return look.things.find((thing) => thing.command === command);
}
