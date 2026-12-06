import { looksLikeWrittenCall, TOOL_NAMES } from "../tools/specs.js";
import { CHAT_MAX_LENGTH } from "@chungus/protocol";
import type { TurnOutcome } from "../harness/harness.js";
export function fitChatLine(text: string, max: number = CHAT_MAX_LENGTH): string {
    const flat = text.replace(/\s+/g, " ").trim();
    if ([...flat].length <= max)
        return flat;
    const cut = [...flat].slice(0, max).join("");
    const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    if (sentenceEnd >= max / 3)
        return cut.slice(0, sentenceEnd + 1);
    const wordEnd = cut.lastIndexOf(" ");
    return (wordEnd >= max / 3 ? cut.slice(0, wordEnd) : cut).trim();
}
export function lineToDeliver(outcome: TurnOutcome, saidThisTurn: number, someoneWaiting: boolean): string | null {
    if (outcome.ended !== "finished" || saidThisTurn > 0 || !someoneWaiting)
        return null;
    if (looksLikeWrittenCall(outcome.finalText))
        return null;
    const first = /^\s*([a-z_]+)\s*[,:;\-(]/i.exec(outcome.finalText)?.[1]?.toLowerCase();
    if (first && TOOL_NAMES.includes(first))
        return null;
    const line = fitChatLine(outcome.finalText);
    return line.length > 0 ? line : null;
}
