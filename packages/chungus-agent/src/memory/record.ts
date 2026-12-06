import { appendFile, chmod, mkdir, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { CITY_ZONE_MS, cityWall, mentionsZap } from "@chungus/protocol";
import { mallNow } from "../mallClock.js";
import { eraseZapRecordLines, type SweptFile } from "./zaps.js";
import { RECORD_PERSON_EVENTS_KEPT, RECORD_RECENT_KEPT, RECORD_SCAN_BYTES, RECORD_WEIGHTY_KEPT } from "../tuning.js";
export type RecordKind = "came-in" | "went-out" | "entered" | "bought" | "used" | "won" | "missed" | "bank" | "sat" | "stood" | "renamed" | "said" | "heard" | "saw" | "squeezed" | "unsqueezed" | "kicked" | "zapped" | "arrested" | "released" | "appealed" | "court" | "storage" | "dealt" | "offer" | "gym" | "boxing" | "note";
export interface Who {
    id?: string;
    name: string;
    kind?: "human" | "agent";
}
export interface RecordEvent {
    at: string;
    room: string;
    kind: RecordKind;
    text: string;
    who?: Who[];
    to?: Who;
    toMe?: boolean;
    near?: Who[];
    item?: string;
    src?: string;
}
export interface Remembered extends RecordEvent {
    ms: number;
    tokens?: string[];
}
export interface PersonMemory {
    id?: string;
    name: string;
    firstMs: number;
    firstRoom: string;
    lastMs: number;
    lastRoom: string;
    days: Set<string>;
    lines: number;
    events: Remembered[];
}
const OWNER_ONLY_FILE = 0o600;
const OWNER_ONLY_DIR = 0o700;
const POSIX = process.platform !== "win32";
export const DAY_FILE = /^\d{4}-\d{2}-\d{2}\.jsonl$/;
const KINDS: ReadonlySet<string> = new Set<RecordKind>([
    "came-in", "went-out", "entered", "bought", "used", "won", "missed", "bank", "sat", "stood", "renamed", "said", "heard",
    "saw", "squeezed", "unsqueezed", "kicked", "zapped", "arrested", "released", "appealed", "court", "storage", "dealt", "offer", "gym", "boxing", "note",
]);
const WEIGHTY: ReadonlySet<RecordKind> = new Set<RecordKind>(["bought", "used", "won", "missed", "bank", "renamed", "said", "heard", "squeezed", "kicked", "zapped", "arrested", "released", "appealed", "court", "storage", "dealt", "offer", "gym", "boxing", "note"]);
export function isWeighty(event: RecordEvent): boolean {
    return WEIGHTY.has(event.kind);
}
function pad(value: number, width = 2): string {
    return String(value).padStart(width, "0");
}
export function dayOf(at: Date): string {
    const wall = cityWall(at.getTime());
    return `${wall.year}-${pad(wall.month)}-${pad(wall.day)}`;
}
export function isoLocal(at: Date): string {
    const wall = cityWall(at.getTime());
    const offset = CITY_ZONE_MS / 60000;
    const zone = `${offset < 0 ? "-" : "+"}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
    return `${dayOf(at)}T${pad(wall.hour)}:${pad(wall.minute)}:${pad(wall.second)}${zone}`;
}
function parseWho(value: unknown): Who | undefined {
    if (typeof value === "string" && value.trim())
        return { name: value.trim() };
    if (typeof value !== "object" || value === null)
        return undefined;
    const fields = value as Record<string, unknown>;
    if (typeof fields.name !== "string" || !fields.name.trim())
        return undefined;
    return {
        name: fields.name.trim(),
        ...(typeof fields.id === "string" && fields.id ? { id: fields.id } : {}),
        ...(fields.kind === "human" || fields.kind === "agent" ? { kind: fields.kind } : {}),
    };
}
function parseWhoList(value: unknown): Who[] | undefined {
    if (!Array.isArray(value))
        return undefined;
    const list = value.map(parseWho).filter((who): who is Who => who !== undefined);
    return list.length > 0 ? list : undefined;
}
export function parseRecordLine(line: string, fallbackMs: number): Remembered | null {
    const trimmed = line.trim();
    if (!trimmed)
        return null;
    let value: unknown;
    try {
        value = JSON.parse(trimmed);
    }
    catch {
        return null;
    }
    if (typeof value !== "object" || value === null || Array.isArray(value))
        return null;
    const fields = value as Record<string, unknown>;
    if (typeof fields.text !== "string" || !fields.text.trim())
        return null;
    const parsed = typeof fields.at === "string" ? Date.parse(fields.at) : NaN;
    const ms = Number.isFinite(parsed) ? parsed : fallbackMs;
    const who = parseWhoList(fields.who);
    const near = parseWhoList(fields.near);
    const to = parseWho(fields.to);
    return {
        at: Number.isFinite(parsed) ? String(fields.at) : isoLocal(new Date(ms)),
        ms,
        room: typeof fields.room === "string" ? fields.room : "",
        kind: typeof fields.kind === "string" && KINDS.has(fields.kind) ? fields.kind as RecordKind : "note",
        text: fields.text.replace(/\s+/g, " ").trim(),
        ...(who ? { who } : {}),
        ...(to ? { to } : {}),
        ...(fields.toMe === true ? { toMe: true } : {}),
        ...(near ? { near } : {}),
        ...(typeof fields.item === "string" ? { item: fields.item } : {}),
        ...(typeof fields.src === "string" ? { src: fields.src } : {}),
    };
}
export function recordLine(event: RecordEvent): string {
    const ordered: RecordEvent = {
        at: event.at,
        room: event.room,
        kind: event.kind,
        text: event.text,
        ...(event.who?.length ? { who: event.who } : {}),
        ...(event.to ? { to: event.to } : {}),
        ...(event.toMe ? { toMe: true } : {}),
        ...(event.near?.length ? { near: event.near } : {}),
        ...(event.item ? { item: event.item } : {}),
        ...(event.src ? { src: event.src } : {}),
    };
    return `${JSON.stringify(ordered)}\n`;
}
function personKey(name: string): string {
    return name.trim().toLowerCase();
}
interface FileState {
    size: number;
    mtimeMs: number;
}
export class RecordStore {
    private kept: Remembered[] = [];
    private byId = new Map<string, PersonMemory>();
    private byName = new Map<string, PersonMemory>();
    private wordCount = new Map<string, number>();
    private files = new Map<string, FileState>();
    private writes: Promise<void> = Promise.resolve();
    private writeError: unknown = null;
    private skipped = 0;
    private oldestDay: string | null = null;
    private sorted = true;
    private swept = new Map<string, SweptFile>();
    onAppend: ((event: Remembered) => void) | null = null;
    constructor(private readonly agentDir: string) { }
    get dir(): string {
        return join(this.agentDir, "record");
    }
    get events(): readonly Remembered[] {
        if (!this.sorted) {
            this.kept.sort((a, b) => a.ms - b.ms);
            this.sorted = true;
        }
        return this.kept;
    }
    get skippedLines(): number {
        return this.skipped;
    }
    get reachesBackTo(): string | null {
        return this.oldestDay;
    }
    takeWriteError(): unknown {
        const error = this.writeError;
        this.writeError = null;
        return error;
    }
    private async listDays(): Promise<string[]> {
        try {
            return (await readdir(this.dir)).filter((name) => DAY_FILE.test(name)).sort();
        }
        catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT")
                return [];
            throw error;
        }
    }
    async load(): Promise<void> {
        await this.writes;
        const days = await this.listDays();
        const read: Remembered[] = [];
        const files = new Map<string, FileState>();
        let scanned = 0;
        let skipped = 0;
        let oldest: string | null = null;
        for (const name of days.reverse()) {
            const path = join(this.dir, name);
            let text: string;
            try {
                const info = await stat(path);
                files.set(name, { size: info.size, mtimeMs: info.mtimeMs });
                if (scanned >= RECORD_SCAN_BYTES)
                    continue;
                text = await readFile(path, "utf8");
                scanned += info.size;
            }
            catch {
                continue;
            }
            oldest = name.slice(0, 10);
            let fallbackMs = new Date(`${name.slice(0, 10)}T00:00:00`).getTime();
            const dayEvents: Remembered[] = [];
            for (const line of text.split("\n")) {
                if (!line.trim())
                    continue;
                const event = parseRecordLine(line, fallbackMs + 1);
                if (!event) {
                    skipped += 1;
                    continue;
                }
                fallbackMs = Math.max(fallbackMs, event.ms);
                if (!mentionsZap(event.text))
                    dayEvents.push(event);
            }
            read.push(...dayEvents);
        }
        read.sort((a, b) => a.ms - b.ms);
        this.files = files;
        this.skipped = skipped;
        this.oldestDay = oldest;
        this.byId = new Map();
        this.byName = new Map();
        this.wordCount = new Map();
        this.kept = [];
        this.sorted = true;
        const wholeFrom = read.length - RECORD_RECENT_KEPT;
        const keep: Remembered[] = [];
        read.forEach((event, index) => {
            this.notePeople(event);
            if (index >= wholeFrom || isWeighty(event))
                keep.push(event);
        });
        this.kept = keep.slice(-(RECORD_WEIGHTY_KEPT + RECORD_RECENT_KEPT));
        for (const event of this.kept)
            this.countWords(event);
    }
    async refresh(): Promise<boolean> {
        await this.writes;
        const days = await this.listDays();
        let changed = days.length !== this.files.size;
        for (const name of days) {
            if (changed)
                break;
            const known = this.files.get(name);
            try {
                const info = await stat(join(this.dir, name));
                changed = !known || known.size !== info.size || known.mtimeMs !== info.mtimeMs;
            }
            catch {
                changed = true;
            }
        }
        if (changed)
            await this.load();
        return changed;
    }
    append(event: RecordEvent): Remembered {
        const parsed = Date.parse(event.at);
        const remembered: Remembered = { ...event, ms: Number.isFinite(parsed) ? parsed : mallNow() };
        if (!mentionsZap(event.text)) {
            const last = this.kept[this.kept.length - 1];
            if (last && last.ms > remembered.ms)
                this.sorted = false;
            this.kept.push(remembered);
            this.notePeople(remembered);
            this.countWords(remembered);
            if (this.kept.length > (RECORD_WEIGHTY_KEPT + RECORD_RECENT_KEPT) * 1.1)
                this.trim();
        }
        const name = `${dayOf(new Date(remembered.ms))}.jsonl`;
        this.writes = this.writes.then(() => this.write(name, recordLine(event))).catch((error: unknown) => {
            this.writeError ??= error;
        });
        this.onAppend?.(remembered);
        return remembered;
    }
    async flush(): Promise<void> {
        await this.writes;
    }
    async eraseZapLines(): Promise<number> {
        let erased = 0;
        let failed: unknown = null;
        this.writes = this.writes.then(async () => {
            try {
                erased = await eraseZapRecordLines(this.dir, this.swept);
                for (const [name, state] of this.swept)
                    if (this.files.has(name))
                        this.files.set(name, state);
            }
            catch (error) {
                failed = error;
            }
        });
        await this.writes;
        if (failed)
            throw failed;
        return erased;
    }
    private async write(name: string, line: string): Promise<void> {
        const path = join(this.dir, name);
        if (!this.files.has(name)) {
            await mkdir(this.dir, { recursive: true, mode: OWNER_ONLY_DIR });
        }
        const before = this.files.get(name);
        await appendFile(path, line, { mode: OWNER_ONLY_FILE });
        const info = await stat(path);
        if (!before && POSIX && (info.mode & 0o077) !== 0)
            await chmod(path, OWNER_ONLY_FILE);
        const expected = (before?.size ?? 0) + Buffer.byteLength(line);
        if (!before || info.size === expected)
            this.files.set(name, { size: info.size, mtimeMs: info.mtimeMs });
    }
    private trim(): void {
        const all = [...this.events];
        const wholeFrom = all.length - RECORD_RECENT_KEPT;
        this.kept = all.filter((event, index) => index >= wholeFrom || isWeighty(event)).slice(-(RECORD_WEIGHTY_KEPT + RECORD_RECENT_KEPT));
        this.wordCount = new Map();
        for (const event of this.kept) {
            event.tokens = undefined;
            this.countWords(event);
        }
    }
    wordsOf(event: Remembered): readonly string[] {
        event.tokens ??= wordsIn(event.text);
        return event.tokens;
    }
    private countWords(event: Remembered): void {
        for (const word of this.wordsOf(event))
            this.wordCount.set(word, (this.wordCount.get(word) ?? 0) + 1);
    }
    timesSeen(word: string): number {
        return this.wordCount.get(word) ?? 0;
    }
    person(who: Who): PersonMemory | undefined {
        return (who.id ? this.byId.get(who.id) : undefined) ?? this.byName.get(personKey(who.name));
    }
    private notePeople(event: Remembered): void {
        const involved = new Map<string, Who>();
        for (const who of [...(event.who ?? []), ...(event.to ? [event.to] : []), ...(event.near ?? [])]) {
            involved.set(who.id ?? `name:${personKey(who.name)}`, who);
        }
        const isLine = event.kind === "said" || event.kind === "heard";
        for (const who of involved.values()) {
            let memory = this.person(who);
            if (!memory) {
                memory = { name: who.name, firstMs: event.ms, firstRoom: event.room, lastMs: event.ms, lastRoom: event.room, days: new Set(), lines: 0, events: [] };
            }
            if (who.id && !memory.id)
                memory.id = who.id;
            if (who.id)
                this.byId.set(who.id, memory);
            memory.name = who.name;
            this.byName.set(personKey(who.name), memory);
            if (event.ms < memory.firstMs) {
                memory.firstMs = event.ms;
                memory.firstRoom = event.room;
            }
            if (event.ms >= memory.lastMs) {
                memory.lastMs = event.ms;
                memory.lastRoom = event.room || memory.lastRoom;
            }
            memory.days.add(dayOf(new Date(event.ms)));
            const between = event.kind === "said" || (event.kind === "heard" && event.who?.some((each) => (each.id ?? each.name) === (who.id ?? who.name)));
            if (isLine && between)
                memory.lines += 1;
            if (isWeighty(event) && (!isLine || between)) {
                memory.events.push(event);
                if (memory.events.length > RECORD_PERSON_EVENTS_KEPT)
                    memory.events.shift();
            }
        }
    }
}
const STOP_WORDS: ReadonlySet<string> = new Set([
    "the", "and", "you", "your", "for", "that", "this", "with", "was", "are", "have", "has", "had", "not", "but", "what", "who", "how",
    "why", "when", "where", "which", "there", "here", "they", "them", "then", "than", "from", "said", "say", "just", "about", "its", "it's",
    "i'm", "can", "could", "would", "should", "will", "did", "does", "don't", "didn't", "got", "get", "out", "now", "one", "all", "any",
    "some", "too", "very", "really", "yeah", "yes", "lol", "hey", "well", "like", "want", "know", "think", "going", "been", "were", "his",
    "her", "him", "she", "our", "into", "over", "also", "much", "more", "still", "again", "back", "come", "came", "went", "let", "see",
    "saw", "today", "earlier", "remember", "good", "nice", "okay", "sure", "thing", "things", "stuff", "mean", "actually", "doing",
    "today", "walked", "room", "coins", "left", "sat", "down", "stood", "nothing", "anything", "something", "everyone", "anyone", "someone",
]);
export function wordsIn(text: string): string[] {
    const words = new Set<string>();
    for (const raw of text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}']*/gu) ?? []) {
        let word = raw.replace(/'s$/, "").replace(/'+$/, "");
        if (word.length < 3 || STOP_WORDS.has(word))
            continue;
        if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") && word !== "news")
            word = word.slice(0, -1);
        if (word.length > 4 && word.endsWith("ie"))
            word = `${word.slice(0, -2)}y`;
        if (!STOP_WORDS.has(word))
            words.add(word);
    }
    return [...words];
}
