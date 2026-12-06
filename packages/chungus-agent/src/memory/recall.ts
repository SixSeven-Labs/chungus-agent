import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { mallDate } from "../mallClock.js";
import { mentionsZap } from "@chungus/protocol";
import { RECALL_DAYS_LISTED, RECALL_FIRST_LINES, RECALL_LINE_CHARS, RECALL_MAX_CHARS, RECALL_MAX_LINES } from "../tuning.js";
import { cut, whenOf } from "./page.js";
import { DAY_FILE, dayOf, parseRecordLine, type Remembered } from "./record.js";
export interface RecallQuery {
    about: string;
    day?: string;
}
export interface RecallAnswer {
    text: string;
    isError?: boolean;
}
const QUOTES = /^["'“”‘’]+|["'“”‘’]+$/g;
function names(list: readonly string[]): string {
    if (list.length <= 1)
        return list[0] ?? "";
    return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}
function plural(count: number): string {
    return `${count} ${count === 1 ? "line" : "lines"}`;
}
function dayWanted(day: string, now: Date): string | null {
    const word = day.trim().toLowerCase();
    if (word === "today")
        return dayOf(now);
    if (word === "yesterday")
        return dayOf(new Date(now.getTime() - 24 * 60 * 60000));
    return /^\d{4}-\d{2}-\d{2}$/.test(word) ? word : null;
}
function haystack(event: Remembered): string {
    return [event.text, ...(event.who ?? []).map((who) => who.name), ...(event.to ? [event.to.name] : [])].join("\n").toLowerCase();
}
async function dayFiles(dir: string): Promise<string[]> {
    try {
        return (await readdir(dir)).filter((name) => DAY_FILE.test(name)).sort();
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT")
            return [];
        throw error;
    }
}
function covers(days: readonly string[]): string {
    if (days.length <= RECALL_DAYS_LISTED)
        return names(days);
    return `${days.length} days, from ${days[0]} to ${days[days.length - 1]}`;
}
export async function recallFrom(dir: string, query: RecallQuery, now: Date = mallDate()): Promise<RecallAnswer> {
    const words = query.about.split(/\s+/).map((word) => word.replace(QUOTES, "")).filter(Boolean);
    if (words.length === 0)
        return { text: "Say a name or a few words to look for.", isError: true };
    const phrase = words.join(" ");
    const needles = words.map((word) => word.toLowerCase());
    const example = dayOf(now);
    const dayAsked = query.day === undefined || !query.day.trim() ? undefined : query.day.trim();
    let only: string | null = null;
    if (dayAsked !== undefined) {
        only = dayWanted(dayAsked, now);
        if (only === null)
            return { text: `"day" can be today, yesterday or a date like ${example}; you sent "${dayAsked}".`, isError: true };
    }
    const files = await dayFiles(dir);
    const days = files.map((name) => name.slice(0, 10));
    let total = 0;
    const first: Remembered[] = [];
    const newest: Remembered[] = [];
    for (const name of files) {
        if (only !== null && name.slice(0, 10) !== only)
            continue;
        let text: string;
        try {
            text = await readFile(join(dir, name), "utf8");
        }
        catch {
            continue;
        }
        let fallbackMs = new Date(`${name.slice(0, 10)}T00:00:00`).getTime();
        const found: Remembered[] = [];
        for (const line of text.split("\n")) {
            const event = parseRecordLine(line, fallbackMs + 1);
            if (!event)
                continue;
            fallbackMs = Math.max(fallbackMs, event.ms);
            if (mentionsZap(event.text))
                continue;
            const hay = haystack(event);
            if (needles.every((needle) => hay.includes(needle)))
                found.push(event);
        }
        found.sort((a, b) => a.ms - b.ms);
        for (const event of found)
            if (first.length < RECALL_FIRST_LINES)
                first.push(event);
        total += found.length;
        newest.push(...found);
        if (newest.length > RECALL_MAX_LINES)
            newest.splice(0, newest.length - RECALL_MAX_LINES);
    }
    const dayNote = dayAsked === undefined ? "" : dayAsked.toLowerCase();
    if (total === 0) {
        if (days.length === 0)
            return { text: "Your record is empty: nothing is kept yet, so there is nothing to look through." };
        return { text: `Nothing in your record matches "${phrase}"${dayNote ? ` for ${dayNote}` : ""}. Your record covers ${covers(days)}. Try just a name or one word.` };
    }
    const where = dayNote ? ` (${dayNote})` : "";
    const held = [...first, ...newest.filter((event) => !first.includes(event))];
    const all = held.map((event) => `- ${whenOf(event.ms, now)}${event.room ? `, ${event.room}` : ""}: ${cut(event.text, RECALL_LINE_CHARS)}`);
    const whole = `Found ${plural(total)} in your record for "${phrase}"${where}, oldest first:`;
    if (total === held.length) {
        const room = RECALL_MAX_CHARS - whole.length - 1;
        if (all.length <= RECALL_MAX_LINES && all.reduce((sum, line) => sum + line.length + 1, 0) <= room)
            return { text: `${whole}\n${all.join("\n")}` };
    }
    const narrow = `To see fewer, search a more exact word, or give day: today, yesterday or a date like ${example}.`;
    const lead = (head: number, tail: number) => `Found ${plural(total)} in your record for "${phrase}"${where}. Here are the ${head > 0 ? `first ${head} and the ` : ""}newest ${tail}, oldest first:`;
    const gapMost = `(${total} lines left out between ${"Mon 29 Nov 2026 23:59"} and ${"Mon 29 Nov 2026 23:59"}.)`;
    const room = RECALL_MAX_CHARS - lead(RECALL_FIRST_LINES, RECALL_MAX_LINES).length - gapMost.length - narrow.length - 3;
    const lastIndex = all.length - 1;
    let used = (all[lastIndex] as string).length + 1;
    let headEnd = 0;
    while (headEnd < Math.min(RECALL_FIRST_LINES, lastIndex) && used + (all[headEnd] as string).length + 1 <= room) {
        used += (all[headEnd] as string).length + 1;
        headEnd += 1;
    }
    let tailStart = lastIndex;
    while (tailStart - 1 >= headEnd && headEnd + (all.length - tailStart + 1) <= RECALL_MAX_LINES && used + (all[tailStart - 1] as string).length + 1 <= room) {
        tailStart -= 1;
        used += (all[tailStart] as string).length + 1;
    }
    const leftOut = total - headEnd - (all.length - tailStart);
    const tailFirst = held[tailStart] as Remembered;
    const gap = headEnd > 0
        ? `(${plural(leftOut)} left out between ${whenOf((held[headEnd - 1] as Remembered).ms, now)} and ${whenOf(tailFirst.ms, now)}.)`
        : `(${plural(leftOut)} left out before ${whenOf(tailFirst.ms, now)}.)`;
    return { text: `${lead(headEnd, all.length - tailStart)}\n${[...all.slice(0, headEnd), gap, ...all.slice(tailStart)].join("\n")}\n${narrow}` };
}
