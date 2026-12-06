import { readdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { mentionsZap, withoutZapNotes } from "@chungus/protocol";
import { isLockedNote } from "../store.js";
export interface SweptFile {
    size: number;
    mtimeMs: number;
}
export function isZapRecordLine(line: string): boolean {
    if (!line.trim())
        return false;
    try {
        const fields = JSON.parse(line) as {
            kind?: unknown;
            text?: unknown;
            item?: unknown;
        } | null;
        if (typeof fields !== "object" || fields === null)
            return mentionsZap(line);
        return fields.kind === "zapped" || (typeof fields.text === "string" && mentionsZap(fields.text)) || (typeof fields.item === "string" && mentionsZap(fields.item));
    }
    catch {
        return mentionsZap(line);
    }
}
export async function eraseZapRecordLines(recordDir: string, swept: Map<string, SweptFile> = new Map()): Promise<number> {
    let names: string[];
    try {
        names = (await readdir(recordDir)).filter((name) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(name));
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT")
            return 0;
        throw error;
    }
    let erased = 0;
    for (const name of names) {
        const path = join(recordDir, name);
        try {
            const before = await stat(path);
            const known = swept.get(name);
            if (known && known.size === before.size && known.mtimeMs === before.mtimeMs)
                continue;
            const lines = (await readFile(path, "utf8")).split("\n");
            const kept = lines.filter((line) => !isZapRecordLine(line));
            if (kept.length !== lines.length) {
                const temporary = `${path}.${process.pid}.tmp`;
                await writeFile(temporary, kept.join("\n"), { mode: before.mode & 0o777 });
                await rename(temporary, path);
                erased += lines.length - kept.length;
            }
            const after = await stat(path);
            swept.set(name, { size: after.size, mtimeMs: after.mtimeMs });
        }
        catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT")
                continue;
            throw error;
        }
    }
    return erased;
}
export function notesWithoutZaps(notes: string): string {
    return withoutZapNotes(notes, isLockedNote).text;
}
