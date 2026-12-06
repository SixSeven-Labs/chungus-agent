const SENTENCE_END = new Set([".", "!", "?", "…"]);
const CLAUSE_END = new Set([",", ";", ":", "—", "–"]);
export function splitLine(text: string, max: number): string[] {
    const parts: string[] = [];
    let rest = [...text.trim()];
    while (rest.length > max) {
        let cut = -1;
        for (let index = max; index >= Math.ceil(max / 2); index--) {
            if (SENTENCE_END.has(rest[index - 1] ?? "") && /\s/.test(rest[index] ?? "")) {
                cut = index;
                break;
            }
        }
        if (cut < 0) {
            for (let index = max; index >= Math.ceil(max / 2); index--) {
                if (CLAUSE_END.has(rest[index - 1] ?? "") && /\s/.test(rest[index] ?? "")) {
                    cut = index;
                    break;
                }
            }
        }
        if (cut < 0) {
            for (let index = max; index > 0; index--) {
                if (/\s/.test(rest[index] ?? "")) {
                    cut = index;
                    break;
                }
            }
        }
        if (cut <= 0)
            cut = max;
        parts.push(rest.slice(0, cut).join("").trim());
        rest = [...rest.slice(cut).join("").trim()];
    }
    if (rest.length > 0)
        parts.push(rest.join(""));
    return parts;
}
