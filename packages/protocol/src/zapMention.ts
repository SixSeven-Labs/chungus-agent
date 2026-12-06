const ZAP_WORD = /\b(?:un|re)?z+a+p+(?:s|ped|ping|pers?|py)?\b/i;
const VOLT_WORD = /\bvolt(?:s|age)?\b/i;
const ELECTROCUTED = /\belectrocut\w*|\belectric(?:al)? shocks?\b|\belectro-?shock\w*/i;
const SHOCKED = /\bg[eo]t(?:s|ting|ten)? shocked\b|\bshocked (?:for|again|awake)\b|\b(?:took|take|takes|taking|taken|get|gets|got|getting|cost|costs|gave|give|gives) (?:a|the|another|one) shock\b|\ba shock and\b/i;
const SHOCKED_BY = /(?<!\b(?:am|is|are|was|were|be|been|being|so|too|i'm|im|you're|he's|she's|they're|we're|feel|feels|felt|look|looks|looked|seem|seems|seemed|sound|sounds|sounded|very|really|pretty|totally|honestly|still|just|not) )\bshocked (?:me|you|him|her|them|us|it)\b/i;
const PADDLES = /\bpaddles?\b|\bdefib\w*/i;
const SHOCKED_BACK = /\bshocked (?:(?:me|you|him|her|them|us|it) )?back\b/gi;
export function mentionsZap(text: string): boolean {
    if (ZAP_WORD.test(text) || VOLT_WORD.test(text) || ELECTROCUTED.test(text))
        return true;
    const rest = text.replace(SHOCKED_BACK, " ");
    return SHOCKED.test(rest) || (SHOCKED_BY.test(rest) && !PADDLES.test(text));
}
export function withoutZapSentences(text: string): {
    text: string;
    erased: number;
} {
    const parts = text.split(/((?<=[.!?]["')\]]?)\s+|\n+)/);
    let erased = 0;
    let kept = "";
    for (let index = 0; index < parts.length; index += 2) {
        const sentence = parts[index] ?? "";
        if (sentence && mentionsZap(sentence))
            erased += 1;
        else
            kept += sentence + (parts[index + 1] ?? "");
    }
    return erased === 0 ? { text, erased } : { text: kept.trim(), erased };
}
const NOTE_START = /^\s*(?:[-*+] |\d+[.)] |#)/;
export function withoutZapNotes(text: string, keep: (line: string) => boolean = () => false): {
    text: string;
    erased: number;
} {
    const lines = text.split("\n");
    const blocks: string[][] = [];
    for (const line of lines) {
        const last = blocks[blocks.length - 1];
        const carriesOn = last !== undefined && /^\s+\S/.test(line) && !NOTE_START.test(line) && NOTE_START.test(last[0] as string);
        if (carriesOn)
            last.push(line);
        else
            blocks.push([line]);
    }
    const kept = blocks.filter((block) => block.some(keep) || !block.some(mentionsZap));
    const erased = blocks.length - kept.length;
    return erased === 0 ? { text, erased } : { text: kept.flat().join("\n"), erased };
}
