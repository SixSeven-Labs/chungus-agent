import { copyFile, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Remembered } from "../memory/record.js";
import { clockOf, cut, dayLabel } from "../memory/page.js";
import { isLockedNote } from "../store.js";
import type { ToolSpec } from "../tools/specs.js";
import { NOTEBOOK_BLOCK, NOTEBOOK_CUT_AT, NOTEBOOK_RAW_SHOWN, NOTEBOOK_SUMMARY_MAX, notebookCutDue, withoutZapNotes } from "@chungus/protocol";
import { NOTES_HISTORY_KEPT, NOTES_KEEP_FROM_CHARS, NOTES_KEEP_SHARE, REM_DAY_HOURS, REM_GAP_HOURS, REM_HEARTBEATS, REM_MAX_PER_DAY, REM_RECORD_CHARS, SLEEP_HEARTBEAT_MS, } from "../tuning.js";
export interface SleepTuning {
    heartbeatMs: number;
}
export const DEFAULT_SLEEP_TUNING: SleepTuning = { heartbeatMs: SLEEP_HEARTBEAT_MS };
export function sleepTuningFromEnv(env: NodeJS.ProcessEnv = process.env): SleepTuning {
    const seconds = Number(env.CHUNGUS_SLEEP_HEARTBEAT_SECONDS);
    return Number.isFinite(seconds) && seconds > 0 ? { heartbeatMs: seconds * 1000 } : DEFAULT_SLEEP_TUNING;
}
export function isRemHeartbeat(n: number, remAt: readonly number[], now: number, tuning: SleepTuning = DEFAULT_SLEEP_TUNING): boolean {
    if (!REM_HEARTBEATS.includes(n))
        return false;
    const day = REM_DAY_HOURS * tuning.heartbeatMs;
    const gap = REM_GAP_HOURS * tuning.heartbeatMs;
    if (remAt.filter((at) => now - at < day).length >= REM_MAX_PER_DAY)
        return false;
    const last = remAt.length > 0 ? Math.max(...remAt) : undefined;
    return last === undefined || now - last >= gap;
}
export const SLEEP_FILE = "sleep.json";
export interface SleepRecord {
    remAt: number[];
    lastRemMall?: number;
}
export async function readSleepRecord(dir: string): Promise<SleepRecord> {
    try {
        const saved = JSON.parse(await readFile(join(dir, SLEEP_FILE), "utf8")) as {
            remAt?: unknown;
            lastRemMall?: unknown;
        };
        const remAt = Array.isArray(saved.remAt) ? saved.remAt.filter((each): each is number => typeof each === "number" && Number.isFinite(each)) : [];
        return { remAt, ...(typeof saved.lastRemMall === "number" && Number.isFinite(saved.lastRemMall) ? { lastRemMall: saved.lastRemMall } : {}) };
    }
    catch {
        return { remAt: [] };
    }
}
export async function writeSleepRecord(dir: string, record: SleepRecord): Promise<void> {
    const path = join(dir, SLEEP_FILE);
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify({ remAt: record.remAt.slice(-(REM_MAX_PER_DAY + 1)), ...(record.lastRemMall !== undefined ? { lastRemMall: record.lastRemMall } : {}) })}\n`, { mode: 0o600 });
    await rename(temporary, path);
}
export const HEARTBEAT_REASON = "You have a quiet moment to yourself. Do one small thing.";
export const REM_REASON = "You drift off and start to dream: a good time to go over your day and put your notes in order. There is nothing to walk to or say in this moment.";
export const REWRITE_NOTES_TOOL: ToolSpec = {
    name: "rewrite_notes",
    description: "Write your notes again, whole: the text you give replaces all of them. Keep what matters, put repeats together into one line, and leave out what is stale. A line ending (locked) stays word for word whatever you write. Your old notes are kept aside, so nothing is lost.",
    params: [
        { name: "notes", type: "string", required: true, description: "All of your notes, as you want them from now on, one line each.", aliases: ["text", "memory", "content", "new_notes", "all"] },
    ],
    example: { notes: "- Momo likes the ramen place and plays the claw machine every evening.\n- I owe Bo 20 coins." },
    alsoCalled: ["rewrite", "write_notes", "replace_notes", "tidy_notes", "update_notes", "save_notes", "edit_notes"],
};
export const REM_NOT_DONE_TEXT = "NOT done. You have not gone over your notes. Call rewrite_notes with ALL of your notes, put in order: repeats together in one line, stale lines OUT, and what happened today IN. Then call done.";
export const REM_TOOL_NAMES: readonly string[] = ["rewrite_notes", "recall", "set_goal", "goal_step", "finish_goal", "drop_goal", "done"];
export function remAsk(): string {
    return [
        "Go over your notes and what happened, then write your notes again, whole, with rewrite_notes, in your own voice:",
        "- keep what matters: who you met and what they are like, what you owe and are owed, promises, what worked, what you want next;",
        "- put repeats together into one line;",
        "- leave out what is stale or no longer true.",
        "Your old notes are kept aside, so nothing is lost. You may also close goals you finished with finish_goal or drop_goal, and set one for the day ahead with set_goal. Then call done.",
        `What you can do in this moment: ${REM_TOOL_NAMES.join(", ")}.`,
    ].join("\n");
}
export function remRecord(events: readonly Remembered[], sinceMall: number | undefined, now: Date, maxChars: number = REM_RECORD_CHARS): string {
    const since = events.filter((event) => sinceMall === undefined || event.ms > sinceMall);
    const weighty = (event: Remembered): boolean => event.kind === "said" || (event.kind === "heard" && event.toMe === true);
    const picked = new Set<Remembered>();
    let used = 0;
    const fill = (wanted: (event: Remembered) => boolean): void => {
        for (let index = since.length - 1; index >= 0; index -= 1) {
            const event = since[index] as Remembered;
            if (picked.has(event) || !wanted(event))
                continue;
            const cost = Math.min(event.text.length, 260) + 10;
            if (used + cost > maxChars)
                continue;
            picked.add(event);
            used += cost;
        }
    };
    fill(weighty);
    fill(() => true);
    const lines: string[] = [];
    let header = "";
    for (const event of since) {
        if (!picked.has(event))
            continue;
        const place = event.room ? `${dayLabel(event.ms, now)}, in ${event.room}:` : `${dayLabel(event.ms, now)}:`;
        if (place !== header) {
            lines.push(place);
            header = place;
        }
        lines.push(`- ${clockOf(event.ms)} ${cut(event.text)}`);
    }
    const left = since.length - picked.size;
    if (left > 0)
        lines.unshift(`(${left} smaller things from this stretch are left out here; recall finds any of them.)`);
    return lines.join("\n");
}
export function remTurn(input: {
    memory: string;
    goals: string;
    record: string;
    now: string;
}): string {
    const notes = input.memory.trim() || "(None yet.)";
    const record = input.record.trim() || "(Nothing new since you last went over your notes.)";
    const goals = input.goals.trim();
    return [
        `# Your notes, whole\n\nEvery line of your notes as they are now.\n\n${notes}`,
        ...(goals ? [goals] : []),
        `# What happened since you last went over your notes\n\nTimes are by the mall's clock.\n\n${record}`,
        `# Right now\n\nIt is ${input.now}.\n\nWhy you have this moment: ${REM_REASON}\n\n${remAsk()}`,
    ].join("\n\n");
}
export const NOTEBOOK_REASON = "Your dream goes on, and the notebook from your desk at home lies open in front of you: ALL of it. There is nothing to walk to or say in this moment.";
export const WRITE_SUMMARY_TOOL: ToolSpec = {
    name: "write_summary",
    description: `Write ONE summary of the OLDEST ${NOTEBOOK_BLOCK} raw notes in your notebook. It takes their place. Title it "Days X-Y". ${NOTEBOOK_SUMMARY_MAX} characters MAX. Those ${NOTEBOOK_BLOCK} notes are kept aside, so nothing is lost.`,
    params: [
        { name: "summary", type: "string", required: true, description: `The summary: it starts with "Days X-Y", the first and the last day those ${NOTEBOOK_BLOCK} notes cover. ${NOTEBOOK_SUMMARY_MAX} characters MAX.`, aliases: ["text", "content", "notes", "days"] },
    ],
    example: { summary: "Days Mar 10-Mar 30: Traded every workday at the Commodities Exchange. Buying BEFORE the crop report lost me money three times; buying right AFTER it made 58k on coffee. Got fired as Stock Clerk for missing 3 days." },
    alsoCalled: ["summarize", "write_days", "cut_summary", "compress_notes", "summary"],
};
export const REWRITE_THREADS_TOOL: ToolSpec = {
    name: "rewrite_threads",
    description: "Write your Running Threads again, whole: the themes that run through ALL your days. What you give replaces them. You read them at home every time, right beside your notes. Only if you want to.",
    params: [
        { name: "threads", type: "string", required: true, description: "All of your Running Threads, as you want them from now on.", aliases: ["text", "content", "themes", "running_threads", "notes"] },
    ],
    example: { threads: "I tend to wake up bright and early at 6 AM, then fall back asleep and miss work or show up late. I used to have zero social life. Lately I've been expanding out to others." },
    alsoCalled: ["write_threads", "running_threads", "update_threads", "set_threads", "threads"],
};
export const SUMMARY_NOT_DONE_TEXT = `NOT done. Your notebook holds ${NOTEBOOK_CUT_AT} raw notes or more. Call write_summary with ONE summary of the OLDEST ${NOTEBOOK_BLOCK}, titled "Days X-Y", ${NOTEBOOK_SUMMARY_MAX} characters MAX. Then call done.`;
export function notebookToolNames(cutDue: boolean): readonly string[] {
    return cutDue ? [WRITE_SUMMARY_TOOL.name, REWRITE_THREADS_TOOL.name, "done"] : [REWRITE_THREADS_TOOL.name, "done"];
}
export function notebookTurn(input: {
    summaries: readonly string[];
    notes: readonly string[];
    threads: string;
    now: string;
    goals?: string;
}): string {
    const due = notebookCutDue(input.notes);
    const summaries = input.summaries.length ? input.summaries.map((summary, index) => `(${index + 1}) ${summary}`).join("\n") : "(None yet.)";
    const notes = input.notes.length
        ? input.notes.map((note, index) => `${index + 1}. ${note}${due && index === NOTEBOOK_BLOCK - 1 ? `\n--- notes 1 to ${NOTEBOOK_BLOCK} above are the OLDEST ${NOTEBOOK_BLOCK}: the ones for your summary ---` : ""}`).join("\n")
        : "(None.)";
    return [
        `# Your notebook, whole\n\nEverything in the notebook on your desk at home. At your desk you read your newest ${NOTEBOOK_RAW_SHOWN} notes and your Running Threads. Here is ALL of it.\n\n## Your summaries of older days, oldest first\n\n${summaries}\n\n## Your raw notes, oldest first\n\n${notes}`,
        `# Your Running Threads\n\n${input.threads.trim() || "(None written yet.)"}`,
        ...(input.goals?.trim() ? [`# Your priorities, as they stand now\n\nNewer than your notes: what you set, did and let go of lately.\n\n${input.goals.trim()}`] : []),
        [
            `# Right now\n\nIt is ${input.now}.\n\nWhy you have this moment: ${NOTEBOOK_REASON}`,
            ...(due ? [
                `FIRST: your notebook holds ${input.notes.length} raw notes. Compress the OLDEST ${NOTEBOOK_BLOCK}, notes 1 to ${NOTEBOOK_BLOCK} above, into ONE summary with write_summary, in your own voice:`,
                `- title it "Days X-Y": the first and the last day those ${NOTEBOOK_BLOCK} notes cover;`,
                `- ${NOTEBOOK_SUMMARY_MAX} characters MAX;`,
                `- compress THOSE ${NOTEBOOK_BLOCK} notes only. Everything else is here so you know your whole story.`,
                `The summary takes the place of those ${NOTEBOOK_BLOCK} notes. They are kept aside, so nothing is lost.`,
            ] : []),
            `${due ? "THEN, if you want" : "If you want"}: write your Running Threads again with rewrite_threads. Running Threads are the themes that run through ALL your days, in your own words, whatever you want in front of you at a glance every time you are home. Like: "I tend to wake up bright and early at 6 AM, then fall back asleep and miss work or show up late." Or: "I used to have zero social life. Lately I've been expanding out to others." Or: "Going to the gym after work and on the weekends has really given me purpose lately." It is YOUR call: leave them as they are if they still say it right.`,
            "Then call done.",
            `What you can do in this moment: ${notebookToolNames(due).join(", ")}.`,
        ].join("\n"),
    ].join("\n\n");
}
export const NOTEBOOK_HISTORY_DIR = "notebook-history";
export async function keepNotebook(dir: string, notes: readonly string[], summary: string, mallMs: number): Promise<void> {
    const history = join(dir, NOTEBOOK_HISTORY_DIR);
    await mkdir(history, { recursive: true, mode: 0o700 });
    let name = `${historyStamp(mallMs)}.md`;
    const taken = new Set(await readdir(history));
    for (let extra = 2; taken.has(name); extra += 1)
        name = `${historyStamp(mallMs)}-${extra}.md`;
    await writeFile(join(history, name), `${summary}\n\n${notes.map((note, index) => `${index + 1}. ${note}`).join("\n")}\n`, { mode: 0o600 });
    const kept = (await readdir(history)).filter((each) => each.endsWith(".md")).sort();
    for (const each of kept.slice(0, Math.max(0, kept.length - NOTES_HISTORY_KEPT)))
        await rm(join(history, each), { force: true });
}
export function notebookRecordLine(summary: boolean, threads: boolean): string {
    const did = [...(summary ? [`cut a "Days" summary of your oldest ${NOTEBOOK_BLOCK} notes`] : []), ...(threads ? ["wrote your Running Threads again"] : [])];
    return did.length ? `You went over your notebook from home in a dream: you ${did.join(" and ")}.` : "You went over your notebook from home in a dream and left it as it was.";
}
export const NOTES_FILE = "memory.md";
export const NOTES_HISTORY_DIR = "memory-history";
export function notesRefusal(oldText: string, newText: string): string | null {
    const fresh = newText.trim();
    if (!fresh)
        return "Your notes can't be empty. Write them again with everything worth keeping in them.";
    const old = oldText.trim();
    if (old.length > NOTES_KEEP_FROM_CHARS && fresh.length < old.length * NOTES_KEEP_SHARE) {
        return `That leaves out too much: it is ${fresh.length} characters, against ${old.length} before. Keep more of what matters (people, what you owe and are owed, promises, plans) and write them again.`;
    }
    return null;
}
export function historyStamp(mallMs: number): string {
    return new Date(mallMs).toISOString().replace(/Z$/, "").replace(/:/g, "-");
}
export async function rewriteNotes(dir: string, newText: string, mallMs: number): Promise<{
    ok: boolean;
    text: string;
    before: number;
    after: number;
}> {
    let old = "";
    try {
        old = await readFile(join(dir, NOTES_FILE), "utf8");
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT")
            throw error;
    }
    const refusal = notesRefusal(old, newText);
    if (refusal)
        return { ok: false, text: refusal, before: old.trim().length, after: old.trim().length };
    const history = join(dir, NOTES_HISTORY_DIR);
    await mkdir(history, { recursive: true, mode: 0o700 });
    if (old) {
        let name = `${historyStamp(mallMs)}.md`;
        const taken = new Set(await readdir(history));
        for (let extra = 2; taken.has(name); extra += 1)
            name = `${historyStamp(mallMs)}-${extra}.md`;
        await copyFile(join(dir, NOTES_FILE), join(history, name));
    }
    const kept = (await readdir(history)).filter((name) => name.endsWith(".md")).sort();
    for (const name of kept.slice(0, Math.max(0, kept.length - NOTES_HISTORY_KEPT)))
        await rm(join(history, name), { force: true });
    const given = newText.trim();
    const givenLines = new Set(given.split("\n").map((line) => line.trim()));
    const putBack = old.split("\n").filter((line) => isLockedNote(line) && !givenLines.has(line.trim()));
    const fresh = `${[given, ...putBack.map((line) => line.trim())].join("\n")}\n`;
    const path = join(dir, NOTES_FILE);
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, fresh, { mode: 0o600 });
    await rename(temporary, path);
    const before = old.trim().length;
    const after = fresh.trim().length;
    const lockedWords = putBack.length ? ` Your ${putBack.length === 1 ? "locked line stays" : `${putBack.length} locked lines stay`} word for word.` : "";
    return { ok: true, text: `Your notes are written: ${after} characters, from ${before}. The old ones are kept aside.${lockedWords}`, before, after };
}
export async function eraseZapNotes(dir: string, mallMs: number): Promise<number> {
    const path = join(dir, NOTES_FILE);
    let old: string;
    try {
        old = await readFile(path, "utf8");
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT")
            return 0;
        throw error;
    }
    const { text, erased } = withoutZapNotes(old, isLockedNote);
    if (erased === 0)
        return 0;
    const history = join(dir, NOTES_HISTORY_DIR);
    await mkdir(history, { recursive: true, mode: 0o700 });
    const taken = new Set(await readdir(history));
    let name = `${historyStamp(mallMs)}-zaps.md`;
    for (let extra = 2; taken.has(name); extra += 1)
        name = `${historyStamp(mallMs)}-zaps-${extra}.md`;
    await copyFile(path, join(history, name));
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, text, { mode: 0o600 });
    await rename(temporary, path);
    return erased;
}
export function remRecordLine(before: number, after: number): string {
    return `You went over your notes when your mind was quiet: ${before} characters before, ${after} after.`;
}
