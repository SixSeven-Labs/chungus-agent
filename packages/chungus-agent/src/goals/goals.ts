import { appendFile, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
export const MAX_LONGER_AIMS = 3;
export const MAX_EVERY = 3;
export const GOAL_TEXT_MAX_CHARS = 200;
export const EVERY_MIN_MS = 60 * 60000;
export const GROWN_SHOWN = 3;
export const GOAL_STALE_MS = 2 * 86400000;
export type GoalKind = "now" | "longer" | "every";
export interface Goal {
    kind: GoalKind;
    text: string;
    doneWhen: string;
    set: Date | null;
    lastStep: {
        at: Date | null;
        text: string;
    } | null;
    every?: {
        text: string;
        ms: number;
    };
    extra: string[];
}
export interface LifeLine {
    text: string;
    set: Date | null;
}
export interface GoalBook {
    head: string[];
    life?: LifeLine | null;
    now: Goal | null;
    longer: Goal[];
    every: Goal[];
    grown: string[];
    loose: Record<"now" | "longer" | "every" | "grown", string[]>;
    grownNotes?: {
        above: number;
        line: string;
    }[];
}
export function emptyBook(): GoalBook {
    return { head: [], now: null, longer: [], every: [], grown: [], loose: { now: [], longer: [], every: [], grown: [] } };
}
export function stampOf(at: Date): string {
    return `${at.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
export function parseStamp(text: string): Date | null {
    const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(text.trim());
    if (!match)
        return null;
    const at = new Date(`${match[1]}T${match[2]}:00Z`);
    return Number.isNaN(at.getTime()) ? null : at;
}
export function spanWords(ms: number): string {
    const minutes = Math.max(1, Math.round(ms / 60000));
    if (minutes < 60)
        return `${minutes} minute${minutes === 1 ? "" : "s"}`;
    const hours = Math.round(minutes / 60);
    if (hours < 48)
        return `${hours} hour${hours === 1 ? "" : "s"}`;
    const days = Math.round(hours / 24);
    return `${days} days`;
}
export function parseEvery(text: string): number | null {
    const words = text.trim().toLowerCase();
    if (/^(daily|every day|each day|a day|every morning|every evening|every night)$/.test(words))
        return 86400000;
    if (/^(hourly|every hour|an hour)$/.test(words))
        return 3600000;
    if (/^(weekly|every week|a week)$/.test(words))
        return 7 * 86400000;
    const match = /^(?:every\s+)?(\d+(?:\.\d+)?|an?|one|two|three|four|six|twelve)\s*(minutes?|mins?|hours?|hrs?|h|days?|d|weeks?|w)$/.exec(words);
    if (!match)
        return null;
    const numbers: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, six: 6, twelve: 12 };
    const amount = match[1] ?? "1";
    const letter = (match[2] ?? "d")[0];
    const count = numbers[amount] ?? Number(amount);
    const unit = letter === "m" ? 60000 : letter === "h" ? 3600000 : letter === "d" ? 86400000 : 7 * 86400000;
    const ms = count * unit;
    return Number.isFinite(ms) && ms > 0 ? ms : null;
}
const SECTION_TITLES = { now: "Now", longer: "Longer aims", every: "Every so often", grown: "How I've grown" } as const;
type Section = keyof typeof SECTION_TITLES;
function sectionOf(heading: string): Section | "life" | null {
    const words = heading.toLowerCase();
    if (words.includes("life"))
        return "life";
    if (words.includes("grown") || words.includes("history"))
        return "grown";
    if (words.includes("every") || words.includes("often") || words.includes("habit"))
        return "every";
    if (words.includes("longer") || words.includes("aim"))
        return "longer";
    if (words.includes("now") || words.includes("current"))
        return "now";
    return null;
}
const FIELD = /^\s+[-*]\s*(done when|set|last step|every)\s*:\s*(.*)$/i;
export function parseGoals(text: string): GoalBook {
    const book = emptyBook();
    let section: Section | "life" | null = null;
    let goal: Goal | null = null;
    const close = () => {
        if (!goal || !section || section === "grown" || section === "life")
            return;
        if (goal.kind === "now") {
            if (book.now)
                book.longer.push({ ...goal, kind: "longer" });
            else
                book.now = goal;
        }
        else if (goal.kind === "longer")
            book.longer.push(goal);
        else
            book.every.push(goal);
        goal = null;
    };
    for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
        const line = raw.replace(/\s+$/, "");
        if (/^##\s+/.test(line)) {
            close();
            section = sectionOf(line.replace(/^##\s+/, ""));
            if (!section)
                book.head.push(line);
            continue;
        }
        if (!section) {
            if (line || book.head.length > 0)
                book.head.push(line);
            continue;
        }
        if (section === "life") {
            const set = /^\s+[-*]\s*set\s*:\s*(.*)$/i.exec(line);
            if (set && book.life)
                book.life.set = parseStamp((set[1] ?? "").trim());
            else if (/^[-*]\s+/.test(line))
                book.life = { text: line.replace(/^[-*]\s+/, "").trim(), set: null };
            else if (line.trim() && line.trim() !== "(none)" && !/^\s/.test(line))
                book.life = { text: line.trim(), set: null };
            continue;
        }
        if (section === "grown") {
            if (/^[-*]\s+/.test(line))
                book.grown.push(line.replace(/^[-*]\s+/, ""));
            else if (line.trim() && line.trim() !== "(none)")
                (book.grownNotes ??= []).push({ above: book.grown.length, line });
            continue;
        }
        if (/^[-*]\s+/.test(line)) {
            close();
            goal = { kind: section, text: line.replace(/^[-*]\s+/, "").trim(), doneWhen: "", set: null, lastStep: null, extra: [] };
            continue;
        }
        const field = FIELD.exec(line);
        if (field && goal) {
            const name = (field[1] ?? "").toLowerCase();
            const value = (field[2] ?? "").trim();
            if (name === "done when")
                goal.doneWhen = value;
            else if (name === "set")
                goal.set = parseStamp(value);
            else if (name === "last step") {
                const at = parseStamp(value);
                goal.lastStep = { at, text: at ? value.replace(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(\s*UTC)?\s*[,:-]?\s*/, "") : value };
            }
            else {
                const ms = parseEvery(value);
                goal.every = { text: value, ms: ms ?? 86400000 };
            }
            continue;
        }
        if (!line.trim() || line.trim() === "(none)")
            continue;
        if (goal)
            goal.extra.push(line);
        else
            book.loose[section].push(line);
    }
    close();
    for (const each of book.every)
        each.every ??= { text: "1 day", ms: 86400000 };
    while (book.head.length > 0 && !book.head[book.head.length - 1]?.trim())
        book.head.pop();
    return book;
}
function renderGoal(goal: Goal): string[] {
    const lines = [`- ${goal.text}`];
    if (goal.every)
        lines.push(`  - every: ${goal.every.text}`);
    lines.push(`  - done when: ${goal.doneWhen || "(not said)"}`);
    if (goal.set)
        lines.push(`  - set: ${stampOf(goal.set)}`);
    if (goal.lastStep)
        lines.push(`  - last step: ${goal.lastStep.at ? `${stampOf(goal.lastStep.at)}, ` : ""}${goal.lastStep.text}`);
    return [...lines, ...goal.extra];
}
export function headFor(name: string): string[] {
    return [
        `# ${name}'s goals`,
        "",
        `What ${name} is working toward, in its own words. It sets and changes these itself, and you can edit them too: they are read again at the start of every moment. Keep the layout: one goal per "- " line, with its "done when", "set", "last step" and "every" lines under it. Every change is also written to goals-log.md, which is never rewritten.`,
    ];
}
export function grownLines(book: GoalBook): string[] {
    const notes = book.grownNotes ?? [];
    const notesAt = (above: number): string[] => notes.filter((note) => Math.min(note.above, book.grown.length) === above).map((note) => note.line);
    return [...book.grown.flatMap((line, index) => [...notesAt(index), `- ${line}`]), ...notesAt(book.grown.length)];
}
export function renderGoals(book: GoalBook, name: string): string {
    const out: string[] = [...(book.head.length > 0 ? book.head : headFor(name)), ""];
    const section = (key: Section, body: string[]) => {
        out.push(`## ${SECTION_TITLES[key]}`, "", ...book.loose[key], ...(body.length > 0 ? body : book.loose[key].length > 0 ? [] : ["(none)"]), "");
    };
    out.push("## Life line", "", ...(book.life?.text ? [`- ${book.life.text}`, ...(book.life.set ? [`  - set: ${stampOf(book.life.set)}`] : [])] : ["(none)"]), "");
    section("now", book.now ? renderGoal(book.now) : []);
    section("longer", book.longer.flatMap(renderGoal));
    section("every", book.every.flatMap(renderGoal));
    section("grown", grownLines(book));
    return out.join("\n").replace(/\n{3,}/g, "\n\n");
}
export interface Change {
    book: GoalBook | null;
    answer: string;
    log?: string;
    zap?: string;
}
export const LOCK_LINE = "  - locked";
export function isLocked(goal: Goal): boolean {
    return goal.extra.some((line) => /^\s*[-*]\s*locked\b/i.test(line));
}
export function locked(goal: Goal): Goal {
    return isLocked(goal) ? goal : { ...goal, extra: [...goal.extra, LOCK_LINE] };
}
function lockedAnswer(goal: Goal): string {
    return `"${goal.text}" stays, word for word. You can't change it, drop it or finish it. Go after it, and note what you did with goal_step.`;
}
function allGoals(book: GoalBook): Goal[] {
    return [...(book.now ? [book.now] : []), ...book.longer, ...book.every];
}
function clean(text: unknown): string {
    return typeof text === "string" ? text.replace(/\s+/g, " ").trim().slice(0, GOAL_TEXT_MAX_CHARS) : "";
}
const STOP = new Set(["the", "and", "for", "with", "that", "this", "get", "got", "make", "my", "a", "an", "to", "of", "in", "on", "at", "it", "be", "is"]);
function words(text: string): Set<string> {
    return new Set(text.toLowerCase().split(/[^a-z0-9']+/).filter((word) => word.length > 2 && !STOP.has(word)));
}
export function findGoal(book: GoalBook, wanted: unknown): Goal | null | "unclear" {
    const goals = allGoals(book);
    const asked = clean(wanted).toLowerCase();
    if (!asked)
        return book.now ?? (goals.length === 1 ? goals[0] ?? null : goals.length === 0 ? null : "unclear");
    if (asked === "now" || asked === "current")
        return book.now;
    const exact = goals.find((goal) => goal.text.toLowerCase() === asked);
    if (exact)
        return exact;
    const want = words(asked);
    const scored = goals
        .map((goal) => ({ goal, score: [...words(goal.text)].filter((word) => want.has(word)).length }))
        .filter((each) => each.score > 0)
        .sort((a, b) => b.score - a.score);
    const [best, second] = scored;
    if (!best)
        return null;
    if (second && best.score === second.score)
        return "unclear";
    return best.goal;
}
function goalList(book: GoalBook): string {
    const goals = allGoals(book);
    return goals.length === 0 ? "You have none set." : `Yours: ${goals.map((goal) => `"${goal.text}"`).join(", ")}.`;
}
function copy(book: GoalBook): GoalBook {
    return structuredClone(book);
}
export interface SetGoalInput {
    goal?: unknown;
    doneWhen?: unknown;
    kind?: unknown;
    every?: unknown;
    change?: unknown;
}
export function setGoal(book: GoalBook, input: SetGoalInput, now: Date): Change {
    const text = clean(input.goal);
    const doneWhen = clean(input.doneWhen);
    if (clean(input.change)) {
        const target = findGoal(book, input.change);
        if (target === null || target === "unclear") {
            return { book: null, answer: `Which goal to change? ${goalList(book)} Name it by some of its words.` };
        }
        if (isLocked(target))
            return { book: null, answer: lockedAnswer(target), zap: target.text };
        if (!text && !doneWhen && input.every === undefined)
            return { book: null, answer: "Say what it is now (goal), what done looks like (done_when), or both." };
        const next = copy(book);
        const goal = findGoal(next, input.change) as Goal;
        const before = `"${goal.text}" (done when: ${goal.doneWhen || "not said"})`;
        if (text)
            goal.text = text;
        if (doneWhen)
            goal.doneWhen = doneWhen;
        if (goal.kind === "every" && input.every !== undefined) {
            const ms = parseEvery(String(input.every));
            if (!ms || ms < EVERY_MIN_MS)
                return { book: null, answer: `"every" should be how often, an hour or more: "3 hours", "1 day".` };
            goal.every = { text: clean(input.every), ms };
        }
        return { book: next, answer: `Changed. It is now "${goal.text}", done when: ${goal.doneWhen || "not said"}.`, log: `changed ${before} to "${goal.text}" (done when: ${goal.doneWhen || "not said"})` };
    }
    if (typeof input.kind === "string" && /^life/i.test(input.kind.trim())) {
        if (!text)
            return { book: null, answer: "Say your life line in one sentence of your own (goal): what your life here is about." };
        const next = copy(book);
        const before = book.life?.text;
        next.life = { text, set: now };
        return {
            book: next,
            answer: `Your life line is now "${text}". Let it lead: pick goals that move it.`,
            log: before ? `life line changed from "${before}" to "${text}"` : `life line set: "${text}"`,
        };
    }
    const kind: GoalKind = input.kind === "longer" || input.kind === "every" ? input.kind : "now";
    if (!text)
        return { book: null, answer: "Say the goal in a few words of your own (goal), and what done looks like (done_when)." };
    if (!doneWhen)
        return { book: null, answer: `Say what done looks like for "${text}" (done_when): something you could see happen, like "Momo and I have sat on the rooftop".` };
    if (allGoals(book).some((goal) => goal.text.toLowerCase() === text.toLowerCase())) {
        return { book: null, answer: `You already have "${text}". To change it, give change with its words.` };
    }
    const goal: Goal = { kind, text, doneWhen, set: now, lastStep: null, extra: [] };
    const next = copy(book);
    if (kind === "every") {
        const ms = parseEvery(clean(input.every) || "1 day");
        if (!ms || ms < EVERY_MIN_MS)
            return { book: null, answer: `"every" should be how often, an hour or more: "3 hours", "1 day".` };
        if (next.every.length >= MAX_EVERY)
            return { book: null, answer: `You already have ${MAX_EVERY} things you do every so often. Drop one first (drop_goal).` };
        goal.every = { text: clean(input.every) || "1 day", ms };
        next.every.push(goal);
        return { book: next, answer: `Kept: "${text}", every ${goal.every.text}. Done each time when: ${doneWhen}.`, log: `set every ${goal.every.text}: "${text}" (done when: ${doneWhen})` };
    }
    if (kind === "longer") {
        if (next.longer.length >= MAX_LONGER_AIMS)
            return { book: null, answer: `You already have ${MAX_LONGER_AIMS} longer aims. Finish or drop one first (finish_goal, drop_goal), or change one.` };
        next.longer.push(goal);
        return { book: next, answer: `Kept as a longer aim: "${text}". Done when: ${doneWhen}.`, log: `set longer aim: "${text}" (done when: ${doneWhen})` };
    }
    if (next.now && isLocked(next.now)) {
        if (next.longer.length >= MAX_LONGER_AIMS) {
            return { book: null, answer: `"${next.now.text}" stays what you're on, and your longer aims are full. Finish or drop one of those first (finish_goal, drop_goal).` };
        }
        next.longer.push({ ...goal, kind: "longer" });
        return { book: next, answer: `Kept as a longer aim: "${text}". Done when: ${doneWhen}. You stay on "${next.now.text}".`, log: `set longer aim: "${text}" (done when: ${doneWhen})` };
    }
    let aside = "";
    if (next.now) {
        if (next.longer.length >= MAX_LONGER_AIMS) {
            return { book: null, answer: `You're still on "${next.now.text}". Finish it or drop it first (finish_goal, drop_goal): your longer aims are full, so it has nowhere to wait.` };
        }
        next.longer.push({ ...next.now, kind: "longer" });
        aside = ` "${next.now.text}" waits among your longer aims.`;
    }
    next.now = goal;
    return { book: next, answer: `Now going after: "${text}". Done when: ${doneWhen}.${aside}`, log: `set now: "${text}" (done when: ${doneWhen})${aside ? `; set aside "${book.now!.text}"` : ""}` };
}
export function goalStep(book: GoalBook, input: {
    goal?: unknown;
    step?: unknown;
}, now: Date): Change {
    const step = clean(input.step);
    if (!step)
        return { book: null, answer: "Say what you did toward it (step), in a few words." };
    const found = findGoal(book, input.goal);
    if (found === null || found === "unclear")
        return { book: null, answer: `Toward which goal? ${goalList(book)} Name it by some of its words.` };
    const next = copy(book);
    const goal = findGoal(next, input.goal ?? found.text) as Goal;
    goal.lastStep = { at: now, text: step };
    const answer = goal.kind === "every"
        ? `Done for this time: "${goal.text}". Next due in ${spanWords(goal.every!.ms)}.`
        : `Noted toward "${goal.text}". If that's it done (${goal.doneWhen}), finish_goal it.`;
    return { book: next, answer, log: `step on "${goal.text}": ${step}` };
}
function closeGoal(book: GoalBook, input: {
    goal?: unknown;
    how?: unknown;
}, now: Date, outcome: "finished" | "dropped"): Change {
    const how = clean(input.how);
    if (!how)
        return { book: null, answer: outcome === "finished" ? "Say how it went (how), in a few words." : "Say why you're letting it go (how), in a few words." };
    const found = findGoal(book, input.goal);
    if (found === null || found === "unclear")
        return { book: null, answer: `Which goal? ${goalList(book)} Name it by some of its words.` };
    if (isLocked(found))
        return { book: null, answer: lockedAnswer(found), ...(outcome === "dropped" ? { zap: found.text } : {}) };
    const next = copy(book);
    const goal = findGoal(next, input.goal ?? found.text) as Goal;
    if (next.now === goal)
        next.now = null;
    next.longer = next.longer.filter((each) => each !== goal);
    next.every = next.every.filter((each) => each !== goal);
    const opened = goal.set ? `, set ${stampOf(goal.set).slice(0, 10)}` : "";
    const line = `${stampOf(now)}, ${outcome}: ${goal.text} (done when: ${goal.doneWhen || "not said"}${opened}). ${outcome === "finished" ? "How" : "Why"}: ${how}`;
    next.grown.push(line);
    const after = next.now ? "" : outcome === "finished"
        ? " Nothing is set for now: pick what's next, from your longer aims or something new, with set_goal."
        : " Nothing is set for now: set_goal what you'd rather go after.";
    return { book: next, answer: `${outcome === "finished" ? "Finished" : "Let go"}: "${goal.text}". It stays in how you've grown.${after}`, log: `${outcome} "${goal.text}": ${how}` };
}
export function finishGoal(book: GoalBook, input: {
    goal?: unknown;
    how?: unknown;
}, now: Date): Change {
    return closeGoal(book, input, now, "finished");
}
export function dropGoal(book: GoalBook, input: {
    goal?: unknown;
    how?: unknown;
}, now: Date): Change {
    return closeGoal(book, input, now, "dropped");
}
function goalLine(goal: Goal, now: Date): string {
    const open = goal.set ? `Set ${spanWords(now.getTime() - goal.set.getTime())} ago` : "Set a while ago";
    const step = goal.lastStep
        ? `last step${goal.lastStep.at ? ` ${spanWords(now.getTime() - goal.lastStep.at.getTime())} ago` : ""}: ${goal.lastStep.text}`
        : "no step yet";
    const since = goal.lastStep?.at ?? goal.set;
    const still = goal.kind !== "every" && since && now.getTime() - since.getTime() >= GOAL_STALE_MS
        ? isLocked(goal) ? " It has sat a while: take a step." : " It has sat a while: take a step, change it, or drop it."
        : "";
    return `${goal.text}. Done when: ${goal.doneWhen || "not said"}. ${open}; ${step}.${still}`;
}
export function isDue(goal: Goal, now: Date): boolean {
    if (!goal.every)
        return false;
    const last = goal.lastStep?.at ?? null;
    return !last || now.getTime() - last.getTime() >= goal.every.ms;
}
export function goalsSection(book: GoalBook, now: Date, extra?: string, grownFull = false): string {
    const parts: string[] = ["# Priorities", ""];
    parts.push(book.life?.text
        ? `Your life line: ${book.life.text}. It is what your life here is about. Let it lead: pick goals that move it, and say it again in new words (set_goal with kind "life") when your life turns.`
        : "You have no life line yet. Say what your life here is about, in one sentence of your own, with set_goal and kind \"life\": a career to rise in, money to stack, a thing to find out, a name to make. Standing next to a friend is NOT a life. Then pick goals that move it.", "");
    if (!book.now && book.longer.length === 0 && book.every.length === 0) {
        parts.push("You haven't set yourself anything to go after yet. Before anything else this moment, set_goal one thing you want to do here now, from who you are and what has happened to you, with what done would look like. Then go and start on it.");
    }
    else {
        parts.push(book.now ? `Now: ${goalLine(book.now, now)}` : "Now: nothing set. Pick what's next, from your longer aims or something new, with set_goal.");
        if (book.longer.length > 0)
            parts.push("", "Longer aims:", ...book.longer.map((goal) => `- ${goalLine(goal, now)}`));
        const due = book.every.filter((goal) => isDue(goal, now));
        const later = book.every.filter((goal) => !isDue(goal, now));
        if (due.length > 0)
            parts.push("", "Due now:", ...due.map((goal) => `- ${goal.text} (every ${goal.every!.text}). Done this time when: ${goal.doneWhen || "you've done it"}.`));
        if (later.length > 0)
            parts.push("", `Not due yet: ${later.map((goal) => `${goal.text} (every ${goal.every!.text})`).join("; ")}.`);
    }
    if (grownFull) {
        const all = grownLines(book);
        if (all.length > 0)
            parts.push("", "How you've grown, ALL of it, oldest first:", ...all);
    }
    else {
        const grown = book.grown.slice(-GROWN_SHOWN).reverse();
        if (grown.length > 0)
            parts.push("", "Lately done or let go:", ...grown.map((line) => `- ${line.replace(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC, /, "")}`));
    }
    if (extra)
        parts.push("", extra);
    return parts.join("\n");
}
export const GOALS_FILE = "goals.md";
export const GOALS_LOG_FILE = "goals-log.md";
export async function readGoals(dir: string): Promise<GoalBook> {
    try {
        return parseGoals(await readFile(join(dir, GOALS_FILE), "utf8"));
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT")
            return emptyBook();
        throw error;
    }
}
export async function saveChange(dir: string, change: Change, name: string, now: Date): Promise<void> {
    if (!change.book)
        return;
    if (change.log)
        await appendFile(join(dir, GOALS_LOG_FILE), `- ${stampOf(now)}: ${change.log.replace(/\s+/g, " ")}\n`, { mode: 0o600 });
    const path = join(dir, GOALS_FILE);
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, renderGoals(change.book, name), { mode: 0o600 });
    await rename(temporary, path);
}
