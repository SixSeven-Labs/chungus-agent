import { RATING_MAX, RATING_MIN, RATING_WHY_MAX, RATINGS_PER_TURN_MAX, type AgentEvent, type AgentWho } from "@chungus/protocol";
import { asTradeEvent } from "../trade/trade.js";
import { ringWhoDealt } from "../ring/ring.js";
export { RATING_MAX, RATING_MIN, RATINGS_PER_TURN_MAX };
export const RATING_WHY_MAX_CHARS = RATING_WHY_MAX;
export interface Rating {
    id: string;
    name: string;
    score: number;
    why: string;
}
const ACTOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function whoDealt(event: AgentEvent, myId: string): AgentWho[] {
    const others = (people: Array<AgentWho | undefined>) => people.filter((who): who is AgentWho => who !== undefined && who.id !== myId && ACTOR_ID.test(who.id));
    const deal = asTradeEvent(event);
    if (deal) {
        switch (deal.type) {
            case "offer": return deal.offer.to.id === myId || deal.offer.from.id === myId ? others([deal.offer.from, deal.offer.to]) : [];
            case "offer-closed": return deal.offer.to.id === myId || deal.offer.from.id === myId ? others([deal.by]) : [];
            case "dealt": return deal.role === "seen" ? [] : others([deal.deal.from, deal.deal.to]);
        }
    }
    switch (event.type) {
        case "chat": return event.toYou || !event.to ? others([event.from]) : [];
        case "squeezed": return others([event.by]);
        case "kicked": return event.you ? others([event.by]) : [];
        case "caught": return event.what === "thrown" ? others([event.by]) : [];
        case "boxing": return ringWhoDealt(event, myId);
        default: return [];
    }
}
export class OwedRatings {
    private readonly owed = new Map<string, AgentWho>();
    note(event: AgentEvent, myId: string): void {
        for (const who of whoDealt(event, myId)) {
            this.owed.delete(who.id);
            this.owed.set(who.id, who);
        }
    }
    list(): AgentWho[] {
        return [...this.owed.values()];
    }
    settle(ids: Iterable<string>): void {
        for (const id of ids)
            this.owed.delete(id);
    }
}
function normal(name: string): string {
    return name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}
export interface ReadRatings {
    valid: Rating[];
    missing: AgentWho[];
    strays: string[];
}
function scoreOf(value: unknown): number | null {
    const number = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value.trim().replace(/^\+/, "")) : NaN;
    if (!Number.isFinite(number))
        return null;
    return Math.max(RATING_MIN, Math.min(RATING_MAX, Math.round(number)));
}
function whyOf(value: unknown): string {
    if (typeof value !== "string")
        return "";
    const flat = value.replace(/\s+/g, " ").trim();
    return [...flat].length > RATING_WHY_MAX_CHARS ? [...flat].slice(0, RATING_WHY_MAX_CHARS).join("").trim() : flat;
}
export function ratingEntries(raw: unknown): Array<Record<string, unknown>> {
    let value = raw;
    if (typeof value === "string") {
        try {
            value = JSON.parse(value);
        }
        catch {
            return [];
        }
    }
    const list = Array.isArray(value) ? value : value && typeof value === "object" ? [value] : [];
    return list.filter((entry): entry is Record<string, unknown> => entry !== null && typeof entry === "object" && !Array.isArray(entry));
}
export function readRatings(raw: unknown, owed: readonly AgentWho[]): ReadRatings {
    const byName = new Map(owed.map((who) => [normal(who.name), who]));
    const rated = new Map<string, Rating>();
    const strays: string[] = [];
    for (const entry of ratingEntries(raw)) {
        const said = entry.who ?? entry.name ?? entry.person;
        const name = typeof said === "string" ? said.trim() : "";
        if (!name)
            continue;
        const who = byName.get(normal(name));
        if (!who) {
            strays.push(name);
            continue;
        }
        const score = scoreOf(entry.score ?? entry.rating ?? entry.value);
        const why = whyOf(entry.why ?? entry.reason ?? entry.because);
        if (score === null || !why)
            continue;
        rated.set(who.id, { id: who.id, name: who.name, score, why });
    }
    return { valid: [...rated.values()], missing: owed.filter((who) => !rated.has(who.id)), strays };
}
export function nameList(list: readonly string[]): string {
    return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}
export function exampleDone(people: readonly AgentWho[]): string {
    const entries = people.map((who) => `{"who":${JSON.stringify(who.name)},"score":N,"why":"..."}`);
    return `done {"ratings":[${entries.join(",")}]}`;
}
export const REST_TEXT = "You zone out, daydream, relax and have a nice long rest to collect your thoughts.";
export const REST_SNAP_TEXT = `${REST_TEXT} You snap back to the present moment with sharp mental clarity and remember what you have to do.`;
export const PLANTED_THOUGHT = "Good, I'm fully rested now. I feel focused and alert. I still need to continue on. Let me";
export function nextAskText(plantsThought: boolean): string {
    return plantsThought ? REST_TEXT : REST_SNAP_TEXT;
}
export function owedLine(people: readonly AgentWho[]): string {
    if (people.length === 0)
        return "";
    return `When you call done, give your rating of ${nameList(people.map((who) => who.name))}.`;
}
export function askAgain(missing: readonly AgentWho[], strays: readonly string[]): string {
    const notHere = strays.length > 0 ? ` ${nameList(strays)} ${strays.length === 1 ? "wasn't" : "weren't"} part of this moment, so there is nothing to rate there.` : "";
    return `Before you go: how did this moment with ${nameList(missing.map((who) => who.name))} feel to you? Give each a score N from ${RATING_MIN} to +${RATING_MAX} and a few words of why, then you are done. Call ${exampleDone(missing)} with your own scores and words.${notHere}`;
}
