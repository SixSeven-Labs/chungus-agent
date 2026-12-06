import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { OwnerError } from "../store.js";
import { IMPORT_FILENAME, IMPORT_MAX_FILE_BYTES, IMPORT_MAX_FILES, IMPORT_MAX_TOTAL_BYTES, type ImportDoneResponse, type ImportUploadResponse, } from "./wire.js";
export interface PickedFile {
    name: string;
    path: string;
    bytes: number;
}
export interface Picked {
    files: PickedFile[];
    leftOut: string[];
}
const CARRIED = /\.(md|json|txt)$/i;
function kb(bytes: number): string {
    return `${Math.round(bytes / 1024)} KB`;
}
export async function pickFiles(dir: string): Promise<Picked> {
    let names: string[];
    try {
        names = (await readdir(dir)).sort();
    }
    catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        throw new OwnerError(code === "ENOENT" ? `There is no folder ${dir}.` : `Can't read the folder ${dir} (${code ?? String(error)}). Check its permissions.`);
    }
    const files: PickedFile[] = [];
    const leftOut: string[] = [];
    const taken = new Set<string>();
    for (const original of names) {
        const path = join(dir, original);
        const info = await stat(path).catch(() => null);
        if (!info?.isFile())
            continue;
        if (!CARRIED.test(original)) {
            leftOut.push(`${original}: left out, only .md, .json and .txt files are carried.`);
            continue;
        }
        const name = original.toLowerCase();
        if (!IMPORT_FILENAME.test(name)) {
            leftOut.push(`${original}: left out, its name can't be sent. A name may have only letters, digits, dots, dashes and underscores (no spaces), and at most 64 characters before the ending. Rename it and run this again.`);
            continue;
        }
        if (taken.has(name)) {
            leftOut.push(`${original}: left out, another file here has the same name in lower case.`);
            continue;
        }
        if (info.size > IMPORT_MAX_FILE_BYTES) {
            leftOut.push(`${original}: left out, it is ${kb(info.size)} and a file can be at most ${kb(IMPORT_MAX_FILE_BYTES)}.`);
            continue;
        }
        taken.add(name);
        files.push({ name, path, bytes: info.size });
    }
    if (files.length > IMPORT_MAX_FILES) {
        throw new OwnerError(`${dir} has ${files.length} files to send, and one import takes at most ${IMPORT_MAX_FILES}. Move the ones that don't matter out of the folder and run this again.`);
    }
    const total = files.reduce((sum, file) => sum + file.bytes, 0);
    if (total > IMPORT_MAX_TOTAL_BYTES) {
        throw new OwnerError(`The files in ${dir} come to ${kb(total)}, and one import takes at most ${kb(IMPORT_MAX_TOTAL_BYTES)}. Move the biggest ones out of the folder and run this again.`);
    }
    return { files, leftOut };
}
export function nameFromDocs(texts: Record<string, string>): string | null {
    for (const file of ["self.md", "soul.md"]) {
        const title = /^#\s+(.+?)\s*$/m.exec(texts[file] ?? "")?.[1]?.trim();
        if (title && !/^your agent\b/i.test(title) && !/^about\b/i.test(title))
            return title;
    }
    return null;
}
type Fetch = typeof fetch;
async function send(fetcher: Fetch, url: string, init: RequestInit, what: string): Promise<unknown> {
    let response: Response;
    try {
        response = await fetcher(url, init);
    }
    catch {
        throw new OwnerError(`Couldn't reach Chungus City to send ${what}. Check your internet connection and try again.`);
    }
    let body: unknown = null;
    try {
        body = await response.json();
    }
    catch {
    }
    const message = typeof body === "object" && body !== null && typeof (body as {
        message?: unknown;
    }).message === "string"
        ? (body as {
            message: string;
        }).message
        : "";
    if (response.ok && typeof body === "object" && body !== null && (body as {
        ok?: unknown;
    }).ok === true)
        return body;
    if (response.status === 404 || response.status === 410) {
        throw new OwnerError(`The import code stopped working while sending ${what}${message ? ` (${message})` : ""}. Run this again for a fresh code.`);
    }
    if (response.status === 429)
        throw new OwnerError(`Chungus City asked to slow down while sending ${what}. Wait ten minutes and run this again.`);
    throw new OwnerError(`Chungus City refused ${what}: ${message || `it answered ${response.status}`}.`);
}
export async function uploadFiles(uploadBase: string, files: readonly PickedFile[], agentName: string, say: (line: string) => void, fetcher: Fetch = fetch): Promise<ImportDoneResponse> {
    const base = uploadBase.replace(/\/+$/, "");
    for (const file of files) {
        let text: string;
        try {
            text = await readFile(file.path, "utf8");
        }
        catch (error) {
            throw new OwnerError(`Can't read ${file.path} (${(error as NodeJS.ErrnoException).code ?? String(error)}). Nothing was finished; run this again once it can be read.`);
        }
        const sent = await send(fetcher, `${base}/${file.name}`, {
            method: "PUT",
            headers: { "Content-Type": "text/plain; charset=utf-8" },
            body: text,
        }, file.name) as ImportUploadResponse;
        say(`  sent ${sent.name} (${sent.bytes} bytes)`);
    }
    return await send(fetcher, `${base}/done`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "ilands", agentName }),
    }, "the last step") as ImportDoneResponse;
}
