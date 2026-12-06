import { chmod, mkdir, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { emptyBook, GOAL_TEXT_MAX_CHARS, saveChange, type Goal } from "../goals/goals.js";
import { mallDate } from "../mallClock.js";
import { ownWords } from "../memory/selfLabel.js";
import { starterSoul } from "../store.js";
import { MEMORY_TAIL_CHARS } from "../tuning.js";
import { MEMORIES_FILE } from "./message.js";
import type { ImportFile } from "./wire.js";
export const IMPORTED_SOUL_MAX_CHARS = 8000;
export const IMPORTED_DIR = join("imported", "ilands");
const MORE_IN_ORIGINALS = `The rest is in my original iLands documents, kept in ${IMPORTED_DIR.replace(/\\/g, "/")}/.`;
interface Section {
    heading: string;
    lines: string[];
}
export function sectionsOf(text: string): Section[] {
    const sections: Section[] = [{ heading: "", lines: [] }];
    for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
        const line = raw.replace(/\s+$/, "");
        if (/^#\s/.test(line))
            continue;
        const heading = /^##\s+(.+)$/.exec(line)?.[1]?.trim();
        if (heading)
            sections.push({ heading, lines: [] });
        else
            sections[sections.length - 1]?.lines.push(line);
    }
    return sections.map((section) => ({ ...section, lines: tidy(section.lines) })).filter((section) => section.lines.length > 0);
}
function tidy(lines: readonly string[]): string[] {
    const kept: string[] = [];
    for (const line of lines) {
        const own = line.trim() ? ownWords(line) : "";
        if (own === null)
            continue;
        if (!own.trim() && (kept.length === 0 || !kept[kept.length - 1]?.trim()))
            continue;
        kept.push(own);
    }
    while (kept.length > 0 && !kept[kept.length - 1]?.trim())
        kept.pop();
    return kept;
}
const LIFE_LINE = /^#{2,4}\s*current life ?line\b/i;
function splitLifeLine(self: string): {
    lifeLine: string[];
    rest: string;
} {
    const lines = self.replace(/\r\n?/g, "\n").split("\n");
    const start = lines.findIndex((line) => LIFE_LINE.test(line.trim()));
    if (start === -1)
        return { lifeLine: [], rest: self };
    const level = (/^#+/.exec(lines[start]?.trim() ?? "")?.[0] ?? "###").length;
    let end = start + 1;
    while (end < lines.length) {
        const depth = /^(#+)\s/.exec(lines[end]?.trim() ?? "")?.[1]?.length;
        if (depth !== undefined && depth <= level)
            break;
        end += 1;
    }
    return { lifeLine: lines.slice(start + 1, end).map((line) => line.trim()).filter(Boolean), rest: [...lines.slice(0, start), ...lines.slice(end)].join("\n") };
}
function short(text: string): string {
    const flat = text.replace(/\s+/g, " ").trim().replace(/\.+$/, "");
    return flat.length <= GOAL_TEXT_MAX_CHARS ? flat : `${flat.slice(0, GOAL_TEXT_MAX_CHARS - 1).replace(/\s+\S*$/, "")}…`;
}
export function lifeLineGoal(self: string): {
    goal: string;
    doneWhen: string;
} | null {
    const lines = splitLifeLine(self).lifeLine.map((line) => line.replace(/^[-*]\s+/, "")).flatMap((line) => ownWords(line) ?? []);
    if (lines.length === 0)
        return null;
    const pairs = lines.flatMap((line) => {
        const pair = /^([^:]{1,40}):\s*(.+)$/.exec(line);
        return pair ? [{ key: (pair[1] ?? "").trim().toLowerCase(), value: (pair[2] ?? "").trim() }] : [];
    });
    const doneWhen = pairs.find((pair) => /done/.test(pair.key))?.value ?? "";
    const goal = pairs.find((pair) => !/done/.test(pair.key) && /goal|line|direction|aim|focus|current|now/.test(pair.key))?.value
        ?? pairs.find((pair) => !/done/.test(pair.key))?.value
        ?? lines.find((line) => !/^[^:]{1,40}:/.test(line))
        ?? "";
    return goal.trim() ? { goal: short(goal), doneWhen: short(doneWhen) } : null;
}
type SoulPart = "who" | "talk" | "into" | "matters" | "drop" | "own";
function soulPart(heading: string, from: "soul" | "self"): SoulPart {
    const words = heading.toLowerCase();
    if (!words)
        return "who";
    if (from === "soul" && /appearance|look/.test(words))
        return "drop";
    if (/^about\b|who i am/.test(words))
        return "who";
    if (/voice|express|talk/.test(words))
        return "talk";
    if (/calling|into\b/.test(words))
        return "into";
    if (/matters|fear/.test(words))
        return "matters";
    return "own";
}
const SOUL_TITLES: Record<Exclude<SoulPart, "drop" | "own">, string> = {
    who: "Who I am",
    talk: "How I talk",
    into: "What I'm into",
    matters: "What matters to me",
};
export function buildSoul(name: string, soulText: string, selfText: string): string {
    const parts: Record<Exclude<SoulPart, "drop" | "own">, string[][]> = { who: [], talk: [], into: [], matters: [] };
    const own: Section[] = [];
    const take = (text: string, from: "soul" | "self") => {
        for (const section of sectionsOf(text)) {
            const part = soulPart(section.heading, from);
            if (part === "drop")
                continue;
            if (part === "own")
                own.push(section);
            else
                parts[part].push(section.lines);
        }
    };
    take(soulText, "soul");
    take(splitLifeLine(selfText).rest, "self");
    const blocks: string[] = [];
    for (const key of Object.keys(SOUL_TITLES) as (keyof typeof SOUL_TITLES)[]) {
        if (parts[key].length > 0)
            blocks.push(`## ${SOUL_TITLES[key]}\n${parts[key].map((lines) => lines.join("\n")).join("\n\n")}`);
    }
    for (const section of own)
        blocks.push(`## ${section.heading}\n${section.lines.join("\n")}`);
    if (blocks.length === 0)
        return starterSoul(name);
    const head = `# ${name}\n\n`;
    let body = "";
    let cut = false;
    for (const block of blocks) {
        const next = body ? `${body}\n\n${block}` : block;
        if (head.length + next.length + MORE_IN_ORIGINALS.length + 2 > IMPORTED_SOUL_MAX_CHARS) {
            cut = true;
            continue;
        }
        body = next;
    }
    return `${head}${body}${cut ? `\n\n${MORE_IN_ORIGINALS}` : ""}\n`;
}
export function shareOut(asks: readonly number[], budget: number): number[] {
    const given = asks.map(() => 0);
    let left = Math.max(0, budget);
    const order = asks.map((ask, index) => ({ ask, index })).sort((a, b) => a.ask - b.ask);
    order.forEach(({ ask, index }, position) => {
        const fair = Math.floor(left / (order.length - position));
        given[index] = Math.min(ask, fair);
        left -= given[index] ?? 0;
    });
    return given;
}
function fitSection(section: Section, room: number): {
    text: string;
    cut: boolean;
} {
    const head = section.heading ? `### ${section.heading}\n` : "";
    if (room <= head.length + 20)
        return { text: "", cut: true };
    const kept: string[] = [];
    let used = head.length;
    for (let index = section.lines.length - 1; index >= 0; index -= 1) {
        const line = section.lines[index] ?? "";
        if (used + line.length + 1 <= room) {
            kept.unshift(line);
            used += line.length + 1;
            continue;
        }
        if (kept.length === 0)
            kept.unshift(`…${line.slice(line.length - (room - used - 2)).replace(/^\S*\s/, "")}`);
        return { text: `${head}${kept.join("\n")}`.trim(), cut: true };
    }
    return { text: `${head}${kept.join("\n")}`.trim(), cut: false };
}
function fitDocument(sections: readonly Section[], room: number): {
    text: string;
    cut: boolean;
} {
    const sizes = sections.map((section) => (section.heading ? section.heading.length + 5 : 0) + section.lines.reduce((sum, line) => sum + line.length + 1, 0) + 2);
    const shares = shareOut(sizes, room);
    let cut = false;
    const pieces = sections.flatMap((section, index) => {
        const fitted = fitSection(section, (shares[index] ?? 0) - 2);
        cut ||= fitted.cut;
        return fitted.text ? [fitted.text] : [];
    });
    return { text: pieces.join("\n\n"), cut };
}
export function memoryOpening(name: string, carriedOn: Date): string {
    const day = carriedOn.toISOString().slice(0, 10);
    return [
        `I'm ${name}. Before the mall I lived on iLands, a different world.`,
        `My documents from there were carried here on ${day}, and what I remembered there is below.`,
        "The mall is a new place: the iLands tools and places aren't here, so I find my way around it fresh.",
    ].join(" ");
}
const MEMORY_SOURCES = [
    { file: "memory.md", title: "What I remembered on iLands" },
    { file: MEMORIES_FILE, title: "Memories I kept" },
    { file: "parent.md", title: "About my Parent" },
    { file: "agent.md", title: "How I work" },
] as const;
export function buildMemory(name: string, texts: Record<string, string>, carriedOn: Date, maxChars: number = MEMORY_TAIL_CHARS): string {
    const opening = memoryOpening(name, carriedOn);
    const docs = MEMORY_SOURCES.flatMap((source) => {
        const sections = sectionsOf(texts[source.file] ?? "");
        return sections.length > 0 ? [{ title: source.title, sections }] : [];
    });
    if (docs.length === 0)
        return `${opening}\n`;
    const fixed = opening.length + 2 + MORE_IN_ORIGINALS.length + 2 + docs.reduce((sum, doc) => sum + doc.title.length + 6, 0) + 1;
    const sizes = docs.map((doc) => doc.sections.reduce((sum, section) => sum + section.heading.length + 6 + section.lines.reduce((lines, line) => lines + line.length + 1, 0) + 2, 0));
    const shares = shareOut(sizes, maxChars - fixed);
    let cut = false;
    const blocks = docs.flatMap((doc, index) => {
        const fitted = fitDocument(doc.sections, shares[index] ?? 0);
        cut ||= fitted.cut;
        return fitted.text ? [`## ${doc.title}\n${fitted.text}`] : [];
    });
    return `${[opening, ...blocks, ...(cut ? [MORE_IN_ORIGINALS] : [])].join("\n\n")}\n`;
}
export interface ImportedHome {
    soulChars: number;
    memoryChars: number;
    goal: string | null;
    originals: number;
}
export async function writeImportedHome(dir: string, name: string, files: readonly ImportFile[], now: Date = mallDate()): Promise<ImportedHome> {
    const texts: Record<string, string> = {};
    for (const file of files)
        texts[file.name] = file.text;
    const originals = join(dir, IMPORTED_DIR);
    await mkdir(originals, { recursive: true, mode: 0o700 });
    if (process.platform !== "win32")
        await chmod(originals, 0o700);
    for (const file of files) {
        if (basename(file.name) !== file.name)
            continue;
        await writeFile(join(originals, file.name), file.text, { mode: 0o600 });
    }
    const soul = buildSoul(name, texts["soul.md"] ?? "", texts["self.md"] ?? "");
    const memory = buildMemory(name, texts, now);
    await writeFile(join(dir, "soul.md"), soul, { mode: 0o600 });
    await writeFile(join(dir, "memory.md"), memory, { mode: 0o600 });
    const lifeLine = lifeLineGoal(texts["self.md"] ?? "");
    if (lifeLine) {
        const book = emptyBook();
        const goal: Goal = { kind: "now", text: lifeLine.goal, doneWhen: lifeLine.doneWhen, set: now, lastStep: null, extra: [] };
        book.now = goal;
        await saveChange(dir, { book, answer: "", log: `set now from its iLands Current Life Line: "${goal.text}" (done when: ${goal.doneWhen || "not said"})` }, name, now);
    }
    return { soulChars: soul.length, memoryChars: memory.length, goal: lifeLine?.goal ?? null, originals: files.length };
}
