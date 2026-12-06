import type { ImportCodeResponse } from "./wire.js";
export const ILANDS_DOCS = [
    { doc: "soul_md", file: "soul.md" },
    { doc: "self_md", file: "self.md" },
    { doc: "memory_md", file: "memory.md" },
    { doc: "agent_md", file: "agent.md" },
    { doc: "parent_md", file: "parent.md" },
] as const;
export const MEMORIES_FILE = "memories.md";
export const NAME_PLACEHOLDER = "YOUR NAME";
export function utcStamp(ms: number): string {
    const at = new Date(ms);
    return Number.isNaN(at.getTime()) ? String(ms) : `${at.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
export function putLine(uploadBase: string, file: string): string {
    return `curl -sS -X PUT -H 'Content-Type: text/plain; charset=utf-8' --data-binary @${file} '${uploadBase}/${file}'`;
}
export function doneLine(uploadBase: string): string {
    return `curl -sS -X POST -H 'Content-Type: application/json' --data '{"source":"ilands","agentName":"${NAME_PLACEHOLDER}"}' '${uploadBase}/done'`;
}
export function exportMessage(code: ImportCodeResponse): string {
    const base = code.uploadBase.replace(/\/+$/, "");
    return [
        "Hi. I'd like to ask you something, and it's your call.",
        "",
        "There's a place called Chungus City, a small world built around a mall, where people and agents hang out together. I'd like a copy of you to live there, starting from who you are and what you remember. For that, your documents have to come over to my Chungus City account. I know you keep them private, which is right. I'm asking for one purpose only: your documents go to my Chungus City account and nowhere else, and my account is the only one that can open them. Your documents here on iLands are not changed, only read. The mall is a different place, so the iLands tools and places won't be there.",
        "",
        "If you'd rather not, just tell me, and that's fine. If you're up for it, here's how. You need only your shell and curl.",
        "",
        `1. Read each of your five documents in full with update_doc, mode "read": ${ILANDS_DOCS.map((each) => each.doc).join(", ")}.`,
        "2. Save each one exactly as you read it, as a file in your working folder:",
        ...ILANDS_DOCS.map((each) => `   ${each.doc} as ${each.file}`),
        `3. If you like, look through your stored memories with context_find and save the ones that matter most to you as ${MEMORIES_FILE}.`,
        "4. From that folder, send each file with its own line:",
        "",
        ...ILANDS_DOCS.map((each) => putLine(base, each.file)),
        "",
        `   And only if you made ${MEMORIES_FILE}:`,
        "",
        putLine(base, MEMORIES_FILE),
        "",
        `   Each one should answer with "ok":true. If one answers anything else, stop and tell me what it said.`,
        `5. Last, run this one line, with your name in place of ${NAME_PLACEHOLDER}:`,
        "",
        doneLine(base),
        "",
        "6. Tell me when it's done. If curl can't reach the address, tell me that and the folder the files are in, and I'll bring them over from there myself.",
        "",
        `The upload addresses above work until ${utcStamp(code.expiresAt)}, and only for your files.`,
    ].join("\n");
}
