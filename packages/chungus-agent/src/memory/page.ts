import { cityWall, type CityWall } from "@chungus/protocol";
import { PAGE_EARLIER_CHARS, PAGE_GAP_MARK_MS, PAGE_LINE_CHARS, PAGE_PEOPLE_CHARS, PAGE_PEOPLE_DETAILED, PAGE_PEOPLE_LISTED, PAGE_PERSON_LINES, PAGE_RECALL_CHARS, PAGE_RECALL_LINES, PAGE_RECALL_RARE_MIN, PAGE_RECALL_RARE_SHARE, PAGE_RECENT_BLOCK, PAGE_RECENT_CHARS, PAGE_RECENT_PIECE, PAGE_RECENT_EVENTS, PAGE_STAY_GAP_MS, PAGE_STAY_QUOTES, PAGE_STAYS_ONE_QUOTE, PAGE_STAYS_QUOTED, } from "../tuning.js";
import { dayOf, isWeighty, wordsIn, type RecordStore, type Remembered, type Who } from "./record.js";
import { ownWords } from "./selfLabel.js";
import { ORDERS_LISTED, ORDERS_NOTE, quietLog } from "./quiet.js";
import type { PageBudget } from "../runner/turnClass.js";
export interface PageInput {
    now: Date;
    present: readonly Who[];
    justSaid: readonly string[];
    myName: string;
    budget?: PageBudget;
    keep?: (event: Remembered) => boolean;
}
export interface MemoryPage {
    earlier: string;
    people: string;
    recall: string;
    recent: string;
    text: string;
    pieces: string[];
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 24 * 60 * 60000;
function pad(value: number): string {
    return String(value).padStart(2, "0");
}
export function clockOf(ms: number): string {
    const wall = cityWall(ms);
    return `${pad(wall.hour)}:${pad(wall.minute)}`;
}
export function dayLabel(ms: number, now: Date): string {
    const at = cityWall(ms);
    const today = cityWall(now.getTime());
    const midnight = (wall: CityWall) => Date.UTC(wall.year, wall.month - 1, wall.day);
    const daysAgo = Math.round((midnight(today) - midnight(at)) / DAY_MS);
    if (daysAgo === 0)
        return "today";
    if (daysAgo === 1)
        return "yesterday";
    const date = `${at.day} ${MONTHS[at.month - 1]}`;
    if (daysAgo > 1 && daysAgo < 7)
        return `${WEEKDAYS[at.weekday]} ${date}`;
    return at.year === today.year ? date : `${date} ${at.year}`;
}
export function whenOf(ms: number, now: Date): string {
    return `${dayLabel(ms, now)} ${clockOf(ms)}`;
}
export function nowLine(now: Date): string {
    const wall = cityWall(now.getTime());
    return `${WEEKDAYS[wall.weekday]} ${wall.day} ${MONTHS[wall.month - 1]} ${wall.year}, ${clockOf(now.getTime())}`;
}
export function cut(text: string, max: number = PAGE_LINE_CHARS): string {
    if (text.length <= max)
        return text;
    const short = text.slice(0, max - 1);
    const space = short.lastIndexOf(" ");
    return `${(space > max / 2 ? short.slice(0, space) : short).trimEnd()}…`;
}
function span(ms: number): string {
    const minutes = Math.round(ms / 60000);
    if (minutes < 90)
        return `${minutes} minutes`;
    const hours = Math.round(minutes / 60);
    if (hours < 36)
        return `${hours} hours`;
    return `${Math.round(hours / 24)} days`;
}
function names(list: readonly string[]): string {
    if (list.length <= 1)
        return list[0] ?? "";
    return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}
function fitTail(lines: readonly string[], maxChars: number): string[] {
    let used = 0;
    let from = lines.length;
    while (from > 0 && used + (lines[from - 1] ?? "").length + 1 <= maxChars) {
        from -= 1;
        used += (lines[from] ?? "").length + 1;
    }
    return lines.slice(from);
}
function isBlockEdge(event: Remembered): boolean {
    return edgeNumber(event) % PAGE_RECENT_BLOCK === 0;
}
function isPieceEdge(event: Remembered): boolean {
    return edgeNumber(event) % PAGE_RECENT_PIECE === 0;
}
function edgeNumber(event: Remembered): number {
    return Math.imul(Math.floor(event.ms) % 2147483647, 0x9e3779b1) >>> 8;
}
function recentStart(events: readonly Remembered[], budget: PageBudget): number {
    const from = slidingStart(events, budget.recentChars);
    if (!budget.snapToBlock)
        return from;
    for (let index = from; index >= 0 && from - index <= PAGE_RECENT_BLOCK * 4; index -= 1) {
        if (isBlockEdge(events[index] as Remembered))
            return index;
    }
    return from;
}
function slidingStart(events: readonly Remembered[], recentChars: number): number {
    let from = events.length;
    let used = 0;
    while (from > 0 && events.length - from < PAGE_RECENT_EVENTS) {
        const cost = Math.min((events[from - 1] as Remembered).text.length, PAGE_LINE_CHARS) + 12;
        if (used + cost > recentChars * 0.9)
            break;
        used += cost;
        from -= 1;
    }
    return from;
}
function renderRecent(events: readonly Remembered[], now: Date): string[][] {
    const pieces: string[][] = [[]];
    let lines = pieces[0] as string[];
    let header = "";
    let last: Remembered | undefined;
    for (const event of events) {
        if (last && isPieceEdge(event)) {
            lines = [];
            pieces.push(lines);
        }
        const place = event.room ? `${dayLabel(event.ms, now)}, in ${event.room}:` : `${dayLabel(event.ms, now)}:`;
        if (last && event.ms - last.ms >= PAGE_GAP_MARK_MS)
            lines.push(`(${span(event.ms - last.ms)} with nothing in between)`);
        if (place !== header) {
            lines.push(place);
            header = place;
        }
        lines.push(`- ${clockOf(event.ms)} ${cut(event.text)}`);
        last = event;
    }
    return pieces;
}
const DEEDS: ReadonlySet<string> = new Set(["bought", "used", "won", "missed", "bank", "renamed", "squeezed", "kicked", "arrested", "released", "appealed", "court", "storage", "gym", "boxing", "note"]);
const PROMISE = /\b(i'?ll|i will|promise|tomorrow|tonight|later|next time|see you|meet you|i owe|remind me)\b/i;
function quoteWeight(event: Remembered): number {
    if (event.kind === "heard")
        return event.toMe ? 3 : 1;
    return PROMISE.test(event.text) ? 3 : 2;
}
function renderStay(stay: readonly Remembered[], rank: number, now: Date): string | null {
    const deeds = new Map<string, number>();
    const lines: Remembered[] = [];
    const talkers = new Set<string>();
    for (const event of stay) {
        if (DEEDS.has(event.kind))
            deeds.set(event.text, (deeds.get(event.text) ?? 0) + 1);
        if (event.kind === "said" || event.kind === "heard")
            lines.push(event);
        if (event.kind === "heard")
            for (const who of event.who ?? [])
                talkers.add(who.name);
        if (event.kind === "said" && event.to)
            talkers.add(event.to.name);
    }
    if (deeds.size === 0 && lines.length === 0)
        return null;
    const first = stay[0] as Remembered;
    const last = stay[stay.length - 1] as Remembered;
    const until = clockOf(last.ms) === clockOf(first.ms) ? "" : `–${clockOf(last.ms)}`;
    const where = first.room ? `, ${first.room}` : "";
    const parts: string[] = [];
    const done = [...deeds].slice(0, 6).map(([text, times]) => (times > 1 ? `${cut(text, 160)} (${times} times)` : cut(text, 160)));
    if (done.length > 0)
        parts.push(done.join(" "));
    if (deeds.size > 6)
        parts.push(`And ${deeds.size - 6} more things.`);
    if (lines.length > 0) {
        const quotes = rank < PAGE_STAYS_QUOTED ? PAGE_STAY_QUOTES : rank < PAGE_STAYS_QUOTED + PAGE_STAYS_ONE_QUOTE ? 1 : 0;
        const chosen = lines
            .map((event, index) => ({ event, index, weight: quoteWeight(event) }))
            .sort((a, b) => b.weight - a.weight || b.index - a.index)
            .slice(0, quotes)
            .sort((a, b) => a.index - b.index)
            .map((each) => cut(each.event.text, 170));
        const withWhom = talkers.size > 0 ? `Talk with ${names([...talkers].slice(0, 4))}` : "You talked";
        const count = `${lines.length} ${lines.length === 1 ? "line" : "lines"}`;
        parts.push(chosen.length > 0 ? `${withWhom} (${count}), from it: ${chosen.join(" ")}` : `${withWhom} (${count}).`);
    }
    return `- ${whenOf(first.ms, now)}${until}${where}: ${parts.join(" ")}`;
}
const OLDER_NOTE = "(Older than this is not listed. It comes back when someone or something brings it up, or when you look for it with recall.)";
function renderEarlier(events: readonly Remembered[], before: number, now: Date, earlierChars: number): string {
    const out: string[] = [];
    let used = OLDER_NOTE.length + 1;
    let rank = 0;
    let end = before;
    let full = false;
    while (end > 0 && !full) {
        let start = end - 1;
        while (start > 0) {
            const event = events[start] as Remembered;
            const older = events[start - 1] as Remembered;
            const sameRoom = !older.room || !event.room || older.room === event.room;
            if (!sameRoom || event.ms - older.ms >= PAGE_STAY_GAP_MS || dayOf(new Date(older.ms)) !== dayOf(new Date(event.ms)))
                break;
            start -= 1;
        }
        const line = renderStay(events.slice(start, end), rank, now);
        end = start;
        if (!line)
            continue;
        if (used + line.length + 1 > earlierChars) {
            full = true;
            break;
        }
        out.push(line);
        used += line.length + 1;
        rank += 1;
    }
    if (out.length === 0)
        return "";
    out.reverse();
    return full ? `${OLDER_NOTE}\n${out.join("\n")}` : out.join("\n");
}
function mentionsOf(store: RecordStore, who: Who, events: readonly Remembered[], before: number): Remembered[] {
    const words = wordsIn(who.name).filter((word) => store.timesSeen(word) > 0);
    if (words.length === 0)
        return [];
    const rarest = words.reduce((best, word) => (store.timesSeen(word) < store.timesSeen(best) ? word : best));
    if (store.timesSeen(rarest) > rareLimit(events.length))
        return [];
    const found: Remembered[] = [];
    for (let index = before - 1; index >= 0 && found.length < 3; index -= 1) {
        const event = events[index] as Remembered;
        if (isWeighty(event) && store.wordsOf(event).includes(rarest))
            found.push(event);
    }
    return found.reverse();
}
function renderPeople(store: RecordStore, input: PageInput, events: readonly Remembered[], before: number): string {
    if (input.present.length === 0)
        return "Nobody else is here.";
    const startMs = events[before]?.ms ?? Infinity;
    const lines: string[] = [];
    input.present.slice(0, PAGE_PEOPLE_LISTED).forEach((who, index) => {
        const memory = store.person(who);
        const detailed = index < PAGE_PEOPLE_DETAILED;
        if (!memory || memory.firstMs >= startMs) {
            const mentions = mentionsOf(store, who, events, before);
            const seen = memory ? ` The first you have of them is ${whenOf(memory.firstMs, input.now)}${memory.firstRoom ? ` in ${memory.firstRoom}` : ""}, in the last while below.` : "";
            if (mentions.length === 0) {
                lines.push(`- ${who.name}: you have never met before now.${seen} Nothing earlier than that has them in it.`);
            }
            else {
                lines.push(`- ${who.name}: nothing earlier has them in a room with you.${seen} But the name comes up:`);
                for (const event of mentions)
                    lines.push(`    ${whenOf(event.ms, input.now)}${event.room ? `, ${event.room}` : ""}: ${cut(event.text, 200)}`);
            }
            return;
        }
        const past = shownOf(memory.events.filter((event) => event.ms < startMs && (!input.keep || input.keep(event))));
        const lastPast = past[past.length - 1];
        const first = `you first met ${whenOf(memory.firstMs, input.now)}${memory.firstRoom ? ` in ${memory.firstRoom}` : ""}`;
        const lastSeen = lastPast && lastPast.ms > memory.firstMs ? `; before now, the last you have of them is ${whenOf(lastPast.ms, input.now)}${lastPast.room ? ` in ${lastPast.room}` : ""}` : "";
        const days = memory.days.size > 1 ? ` You have been around each other on ${memory.days.size} days.` : "";
        const count = memory.lines > 0 ? ` ${memory.lines} ${memory.lines === 1 ? "line has" : "lines have"} passed between you.` : "";
        if (past.length === 0) {
            lines.push(`- ${who.name}: ${first}. You were in the same room; nothing was said between you then.${days}`);
            return;
        }
        lines.push(`- ${who.name}: ${first}${lastSeen}.${days}${count}${detailed ? " The latest with them in it:" : ""}`);
        if (detailed) {
            for (const event of past.slice(-PAGE_PERSON_LINES)) {
                lines.push(`    ${whenOf(event.ms, input.now)}${event.room ? `, ${event.room}` : ""}: ${cut(event.text, 200)}`);
            }
        }
    });
    if (input.present.length > PAGE_PEOPLE_LISTED)
        lines.push(`- And ${input.present.length - PAGE_PEOPLE_LISTED} more are here.`);
    const kept: string[] = [];
    let used = 0;
    for (const line of lines) {
        if (used + line.length + 1 > PAGE_PEOPLE_CHARS)
            break;
        kept.push(line);
        used += line.length + 1;
    }
    return kept.join("\n");
}
function rareLimit(held: number): number {
    return Math.max(PAGE_RECALL_RARE_MIN, held * PAGE_RECALL_RARE_SHARE);
}
const KIND_WEIGHT: Readonly<Record<string, number>> = { bought: 1.6, used: 1.6, won: 1.6, missed: 1.2, bank: 1.2, kicked: 1.6, arrested: 1.6, released: 1.2, appealed: 1.4, court: 1.6, squeezed: 1.4, note: 1.6, renamed: 1.2, said: 1, heard: 0.7 };
function renderRecall(store: RecordStore, input: PageInput, events: readonly Remembered[], before: number): string {
    if (before === 0)
        return "";
    const weights = new Map<string, number>();
    const skip = new Set([...wordsIn(input.myName), ...input.present.flatMap((who) => wordsIn(who.name))]);
    const add = (text: string, weight: number) => {
        for (const word of wordsIn(text)) {
            if (!skip.has(word))
                weights.set(word, Math.max(weights.get(word) ?? 0, weight));
        }
    };
    for (const text of input.justSaid)
        add(text, 2);
    const held = events.length;
    const limit = rareLimit(held);
    const wanted = new Map<string, number>();
    for (const [word, weight] of weights) {
        const seen = store.timesSeen(word);
        if (seen > 0 && seen <= limit)
            wanted.set(word, weight * Math.log(1 + held / seen));
    }
    if (wanted.size === 0)
        return "";
    const best = new Map<string, {
        event: Remembered;
        score: number;
        times: number;
    }>();
    for (let index = 0; index < before; index += 1) {
        const event = events[index] as Remembered;
        if (!isWeighty(event))
            continue;
        let score = 0;
        for (const word of store.wordsOf(event))
            score += wanted.get(word) ?? 0;
        if (score === 0)
            continue;
        score *= event.kind === "heard" && event.toMe ? 1 : KIND_WEIGHT[event.kind] ?? 1;
        const same = best.get(event.text);
        best.set(event.text, { event, score: Math.max(score, same?.score ?? 0), times: (same?.times ?? 0) + 1 });
    }
    const top = [...best.values()].sort((a, b) => b.score - a.score || b.event.ms - a.event.ms).slice(0, PAGE_RECALL_LINES);
    top.sort((a, b) => a.event.ms - b.event.ms);
    const lines = top.map(({ event, times }) => (`- ${whenOf(event.ms, input.now)}${event.room ? `, ${event.room}` : ""}: ${cut(event.text, 200)}${times > 1 ? ` (${times} times in all; this was the latest)` : ""}`));
    return fitTail(lines, PAGE_RECALL_CHARS).join("\n");
}
function isChungus(who: Who | undefined): boolean {
    return who !== undefined && ((who.kind === "human" && /^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(who.id ?? "")) || who.name === "The room");
}
function shown(event: Remembered): Remembered | null {
    if (event.kind !== "said")
        return event;
    const text = ownWords(event.text);
    if (text === null)
        return null;
    return text === event.text ? event : { ...event, text, tokens: undefined };
}
function shownOf(events: readonly Remembered[]): Remembered[] {
    return events.flatMap((event) => shown(event) ?? []);
}
export function buildMemoryPage(store: RecordStore, input: PageInput): MemoryPage {
    const events = quietLog(shownOf(input.keep ? store.events.filter(input.keep) : store.events));
    const budget = input.budget ?? { recentChars: PAGE_RECENT_CHARS, earlierChars: PAGE_EARLIER_CHARS, snapToBlock: true };
    const from = recentStart(events, budget);
    const recentPieces = renderRecent(events.slice(from), input.now);
    const recent = recentPieces.flat().join("\n");
    const earlier = renderEarlier(events, from, input.now, budget.earlierChars);
    const orders = events.slice(from).filter((event) => event.kind === "heard" && event.toMe === true && isChungus(event.who?.[0])).slice(-ORDERS_LISTED)
        .map((event) => `- ${whenOf(event.ms, input.now)}${event.room ? `, ${event.room}` : ""}: ${cut(event.text, 200)}`).join("\n");
    const people = renderPeople(store, input, events, from);
    const recall = renderRecall(store, input, events, from);
    const sections = [
        `## Before the last while\n\n${earlier || "(Nothing before the last while.)"}`,
        `## The last while, in order\n\n${recent || "(Nothing yet. This is your first moment here.)"}`,
        ...(orders ? [`## What a chungus told you, newest last\n\n${ORDERS_NOTE}\n${orders}`] : []),
        `## Who is here, and what you have of them\n\n${people}`,
        ...(recall ? [`## Brought back by what was just said\n\n${recall}`] : []),
    ];
    const text = sections.join("\n\n");
    const pieces: string[] = [];
    let at = text.indexOf(recent);
    let done = 0;
    if (recent && at >= 0) {
        for (const piece of recentPieces.slice(0, -1)) {
            at += piece.join("\n").length + 1;
            pieces.push(text.slice(done, at));
            done = at;
        }
    }
    pieces.push(text.slice(done));
    return { earlier, people, recall, recent, text, pieces };
}
