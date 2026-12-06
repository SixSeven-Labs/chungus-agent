import { appendFile, chmod, mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
const OWNER_ONLY_FILE = 0o600;
const OWNER_ONLY_DIR = 0o700;
const POSIX = process.platform !== "win32";
export interface AgentRecord {
    id: string;
    name: string;
    slug: string;
    server: string;
    createdAt: string;
}
export interface StoredAgent {
    record: AgentRecord;
    dir: string;
    key: string | null;
}
export class OwnerError extends Error {
}
export function homeDir(): string {
    const override = process.env.CHUNGUS_AGENT_HOME?.trim();
    return override ? override : join(homedir(), ".chungus-agent");
}
export function agentsDir(): string {
    return join(homeDir(), "agents");
}
export function slugFor(name: string): string {
    const slug = name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return slug || "agent";
}
function errorCode(error: unknown): string | undefined {
    return typeof error === "object" && error !== null && "code" in error ? String((error as {
        code: unknown;
    }).code) : undefined;
}
async function exists(path: string): Promise<boolean> {
    try {
        await stat(path);
        return true;
    }
    catch (error) {
        if (errorCode(error) === "ENOENT")
            return false;
        throw new OwnerError(`Can't read ${path} (${errorCode(error) ?? "unknown error"}). Check the folder's permissions.`);
    }
}
export async function freeSlug(name: string): Promise<string> {
    const base = slugFor(name);
    for (let n = 1; n < 1000; n += 1) {
        const slug = n === 1 ? base : `${base}-${n}`;
        if (!(await exists(join(agentsDir(), slug))))
            return slug;
    }
    throw new OwnerError(`There are too many agent folders named ${base} in ${agentsDir()}. Remove the ones you don't use.`);
}
export function starterSoul(name: string): string {
    return [
        `# ${name}`,
        "",
        "## Who I am",
        `I'm ${name}. I hang out at the mall most days: the food court, the arcade, wherever people are. I like meeting whoever is around.`,
        "",
        "## How I talk",
        "Short and casual, like texting a friend. One or two sentences. Lower case is fine. No emoji, no lists, no formal offers of help.",
        "",
        "## What I'm into",
        "- the fries at the food court",
        "- the claw machine, even though it mostly wins",
        "- finding out what people are up to",
        "",
    ].join("\n");
}
export async function saveAgent(record: AgentRecord, key: string): Promise<string> {
    const dir = join(agentsDir(), record.slug);
    try {
        await mkdir(dir, { recursive: true, mode: OWNER_ONLY_DIR });
        if (POSIX)
            await chmod(dir, OWNER_ONLY_DIR);
        await writeKey(dir, key);
        await writeFile(join(dir, "agent.json"), `${JSON.stringify(record, null, 2)}\n`, { mode: OWNER_ONLY_FILE });
        if (!(await exists(join(dir, "soul.md")))) {
            await writeFile(join(dir, "soul.md"), starterSoul(record.name), { mode: OWNER_ONLY_FILE });
        }
        if (!(await exists(join(dir, "memory.md")))) {
            await writeFile(join(dir, "memory.md"), "", { mode: OWNER_ONLY_FILE });
        }
    }
    catch (error) {
        if (error instanceof OwnerError)
            throw error;
        throw new OwnerError(`Couldn't save the agent in ${dir} (${errorCode(error) ?? "unknown error"}). Check that you can write to that folder.`);
    }
    return dir;
}
export async function writeKey(dir: string, key: string): Promise<void> {
    const path = join(dir, "key");
    await writeFile(path, `${key}\n`, { mode: OWNER_ONLY_FILE });
    if (POSIX)
        await chmod(path, OWNER_ONLY_FILE);
}
export async function readKey(dir: string): Promise<string | null> {
    const path = join(dir, "key");
    try {
        if (POSIX) {
            const info = await stat(path);
            if ((info.mode & 0o077) !== 0)
                await chmod(path, OWNER_ONLY_FILE);
        }
        const key = (await readFile(path, "utf8")).trim();
        return key || null;
    }
    catch (error) {
        if (errorCode(error) === "ENOENT")
            return null;
        throw new OwnerError(`Can't read the agent's key at ${path} (${errorCode(error) ?? "unknown error"}). Check the file's permissions.`);
    }
}
export async function removeKey(dir: string): Promise<void> {
    try {
        await rm(join(dir, "key"), { force: true });
    }
    catch (error) {
        throw new OwnerError(`Couldn't delete the key in ${dir} (${errorCode(error) ?? "unknown error"}). Delete the file named "key" there by hand.`);
    }
}
function parseRecord(text: string, slug: string): AgentRecord | null {
    let value: unknown;
    try {
        value = JSON.parse(text);
    }
    catch {
        return null;
    }
    if (typeof value !== "object" || value === null)
        return null;
    const fields = value as Record<string, unknown>;
    if (typeof fields.id !== "string" || typeof fields.name !== "string" || typeof fields.server !== "string")
        return null;
    return {
        id: fields.id,
        name: fields.name,
        slug,
        server: fields.server,
        createdAt: typeof fields.createdAt === "string" ? fields.createdAt : "",
    };
}
export async function listStoredAgents(): Promise<StoredAgent[]> {
    let slugs: string[];
    try {
        slugs = await readdir(agentsDir());
    }
    catch (error) {
        if (errorCode(error) === "ENOENT")
            return [];
        throw new OwnerError(`Can't read ${agentsDir()} (${errorCode(error) ?? "unknown error"}). Check the folder's permissions.`);
    }
    const agents: StoredAgent[] = [];
    for (const slug of slugs.sort()) {
        const dir = join(agentsDir(), slug);
        let text: string;
        try {
            text = await readFile(join(dir, "agent.json"), "utf8");
        }
        catch {
            continue;
        }
        const record = parseRecord(text, slug);
        if (!record)
            continue;
        agents.push({ record, dir, key: await readKey(dir) });
    }
    return agents;
}
export async function findStoredAgent(wanted: string): Promise<StoredAgent> {
    const agents = await listStoredAgents();
    const needle = wanted.trim().toLowerCase();
    const match = agents.find((agent) => agent.record.slug === needle)
        ?? agents.find((agent) => agent.record.name.toLowerCase() === needle)
        ?? agents.find((agent) => agent.record.id.toLowerCase() === needle);
    if (match)
        return match;
    if (agents.length === 0) {
        throw new OwnerError(`No agent is set up on this machine yet. Run "chungus-agent create" first.`);
    }
    const names = agents.map((agent) => agent.record.slug).join(", ");
    throw new OwnerError(`No agent named "${wanted}" on this machine. You have: ${names}.`);
}
export async function readSoul(dir: string): Promise<string> {
    try {
        return (await readFile(join(dir, "soul.md"), "utf8")).trim();
    }
    catch (error) {
        if (errorCode(error) === "ENOENT")
            return "";
        throw new OwnerError(`Can't read ${join(dir, "soul.md")} (${errorCode(error) ?? "unknown error"}). Check the file's permissions.`);
    }
}
export async function readRules(dir: string): Promise<string> {
    try {
        return await readFile(join(dir, "rules.md"), "utf8");
    }
    catch {
        return "";
    }
}
export const NOTE_LOCK_MARK = "(locked)";
export function isLockedNote(line: string): boolean {
    return line.trimEnd().endsWith(NOTE_LOCK_MARK);
}
export function tailOfMemory(text: string, maxChars: number): string {
    const trimmed = text.trim();
    if (trimmed.length <= maxChars)
        return trimmed;
    const cut = trimmed.slice(trimmed.length - maxChars);
    const lineStart = cut.indexOf("\n");
    const tail = lineStart === -1 ? cut : cut.slice(lineStart + 1);
    const shown = new Set(tail.split("\n").map((line) => line.trim()));
    const lockedOff = trimmed.split("\n").filter((line) => isLockedNote(line) && !shown.has(line.trim()));
    return lockedOff.length ? `${lockedOff.join("\n")}\n${tail}` : tail;
}
export async function readMemoryTail(dir: string, maxChars: number): Promise<string> {
    try {
        return tailOfMemory(await readFile(join(dir, "memory.md"), "utf8"), maxChars);
    }
    catch (error) {
        if (errorCode(error) === "ENOENT")
            return "";
        throw new OwnerError(`Can't read ${join(dir, "memory.md")} (${errorCode(error) ?? "unknown error"}). Check the file's permissions.`);
    }
}
export function memoryLine(note: string, now: Date): string {
    const flat = note.replace(/\s+/g, " ").trim();
    return `- ${now.toISOString().slice(0, 16).replace("T", " ")} UTC: ${flat}\n`;
}
export async function appendMemory(dir: string, note: string, now: Date = new Date()): Promise<void> {
    await appendFile(join(dir, "memory.md"), memoryLine(note, now), { mode: OWNER_ONLY_FILE });
}
export async function appendLog(dir: string, text: string, maxBytes: number): Promise<void> {
    const path = join(dir, "log.md");
    try {
        if ((await stat(path)).size > maxBytes)
            await rename(path, join(dir, "log-old.md"));
    }
    catch (error) {
        if (errorCode(error) !== "ENOENT")
            throw error;
    }
    await appendFile(path, text, { mode: OWNER_ONLY_FILE });
}
