import type { RoomRead, ToolResult } from "../tools/run.js";
import type { TurnReason } from "./triggers.js";
export interface TurnAction {
    tool: string;
    args: unknown;
    result: ToolResult;
    ms: number;
}
export interface TurnRecord {
    number: number;
    startedAt: Date;
    reason: TurnReason;
    happened: readonly string[];
    read: RoomRead;
    after?: string;
    reminded?: string;
    actions: readonly TurnAction[];
    closingWords: string;
    saidForIt?: string;
    notSaid?: string;
    ended: "finished" | "stopped" | "failed";
    problem?: string;
    seconds: number;
    costUsd?: number;
}
const STARTED_BY: Record<TurnReason, string> = {
    named: "someone said its name or spoke straight to it",
    seat: "someone squeezed onto its seat or kicked it off",
    zapped: "it had not moved for 3 minutes and was zapped",
    arrested: "it was arrested and locked in The Clink",
    released: "it was let out of The Clink",
    court: "the mall court acted on its appeal",
    visiting: "visiting hours at The Clink opened",
    storage: "it couldn't pay another month in Agent Storage and was let out",
    caught: "a Chungball: one thrown at it broke open, or it was caught, carried, sent out, let roam or set free",
    deal: "someone made it an offer, handed it something, or answered its offer",
    challenged: "someone in The Arena challenged it to a bout",
    round: "its bout asked for its three moves for the next round",
    bout: "its bout, or a championship it boxed in, ended",
    spoken: "someone spoke in its room",
    arrival: "someone walked in",
    quiet: "it had been quiet for a while",
    alarm: "the time it waited for came",
    heartbeat: "the mall was asleep and its hourly heartbeat came",
    rem: "the mall was asleep and this heartbeat was one for going over its notes (REM)",
    notebook: "its dream went on to its notebook from home (the notebook dream)",
};
const WRAP_AT = 100;
function pad(value: number): string {
    return String(value).padStart(2, "0");
}
export function stamp(at: Date): string {
    return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())} ${pad(at.getHours())}:${pad(at.getMinutes())}:${pad(at.getSeconds())}`;
}
function wrap(text: string, prefix: string): string[] {
    const lines: string[] = [];
    for (const paragraph of text.split(/\n+/)) {
        let line = "";
        for (const word of paragraph.trim().split(/\s+/)) {
            if (!word)
                continue;
            if (line && line.length + 1 + word.length > WRAP_AT) {
                lines.push(`${prefix}${line}`);
                line = word;
            }
            else {
                line = line ? `${line} ${word}` : word;
            }
        }
        if (line)
            lines.push(`${prefix}${line}`);
    }
    return lines;
}
function flat(text: string): string {
    return text.replace(/\s+/g, " ").trim();
}
export function callInWords(tool: string, args: unknown): string {
    const entries = typeof args === "object" && args !== null && !Array.isArray(args)
        ? Object.entries(args as Record<string, unknown>).filter(([, value]) => value !== undefined && value !== null)
        : [];
    if (entries.length === 0)
        return tool;
    const show = (value: unknown) => (typeof value === "string" ? `"${flat(value)}"` : JSON.stringify(value));
    if (entries.length === 1)
        return `${tool} ${show(entries[0]![1])}`;
    return `${tool} ${entries.map(([key, value]) => `${key} ${show(value)}`).join(", ")}`;
}
function readLines(read: RoomRead, indent: string, shown: Set<string>): string[] {
    if (shown.has(read.text))
        return [`${indent}It read ${read.room} again: the same as above.`];
    shown.add(read.text);
    return [`${indent}It read, in ${read.room}:`, ...wrap(read.text, `${indent}> `)];
}
function actionLines(action: TurnAction, index: number, shown: Set<string>): string[] {
    const { result } = action;
    const number = `${index + 1}. `;
    const indent = " ".repeat(number.length + 2);
    const body = result.log ?? (result.read ? "" : flat(result.text));
    const meanwhile = result.log && result.news ? `. Meanwhile: ${flat(result.news)}` : "";
    const outcome = result.isError ? `did not work. ${body}` : body;
    const lines = [`  ${number}${callInWords(action.tool, action.args)}${outcome ? `: ${outcome}` : ""}${meanwhile}`];
    if (result.read)
        lines.push(...readLines(result.read, indent, shown));
    return lines;
}
export function formatTurn(name: string, turn: TurnRecord): string {
    const lines: string[] = [`## ${name}, turn ${turn.number} · ${stamp(turn.startedAt)}`, ""];
    if (turn.ended === "failed") {
        lines.push(`The turn didn't run: ${turn.problem ?? "the harness failed without saying why."}`, "");
        return `${lines.join("\n")}\n`;
    }
    lines.push(`Started because ${STARTED_BY[turn.reason]}.`);
    for (const line of turn.happened)
        lines.push(`  - ${flat(line)}`);
    lines.push("");
    const shown = new Set<string>();
    lines.push(...readLines(turn.read, "", shown), "");
    if (turn.after)
        lines.push("Its priorities:", ...turn.after.split("\n").map((line) => (line ? `> ${line}` : ">")), "");
    if (turn.reminded)
        lines.push("It was reminded:", ...wrap(turn.reminded, "> "), "");
    if (turn.actions.length === 0) {
        lines.push("It did nothing.");
    }
    else {
        lines.push("What it did:");
        turn.actions.forEach((action, index) => lines.push(...actionLines(action, index, shown)));
    }
    lines.push("");
    const said = turn.actions.filter((action) => action.result.said !== undefined).map((action) => action.result.said as string);
    if (turn.saidForIt)
        said.push(turn.saidForIt);
    if (said.length > 0) {
        lines.push("What it said:");
        for (const line of said)
            lines.push(`  "${flat(line)}"`);
        if (turn.saidForIt)
            lines.push("  (The last line it wrote without calling say. Someone was waiting, so the runner said it for it.)");
    }
    else {
        lines.push("It said nothing.");
    }
    if (turn.notSaid)
        lines.push(`Its closing words were not said: ${turn.notSaid}`);
    if (turn.closingWords && !turn.saidForIt)
        lines.push(`It ended on words nobody heard: "${flat(turn.closingWords)}"`);
    lines.push("");
    const cost = turn.costUsd !== undefined ? `, $${turn.costUsd.toFixed(4)}` : "";
    const cut = turn.ended === "stopped" && !turn.actions.some((action) => action.result.endsTurn) ? " The turn was stopped before it called done." : "";
    lines.push(`Took ${turn.seconds} s${cost}.${cut}`, "");
    return `${lines.join("\n")}\n`;
}
