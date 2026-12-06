export class SaidOnce {
    private readonly said = new Set<string>();
    clear(): void {
        this.said.clear();
    }
    mark(text: string): void {
        for (const sentence of sentencesOf(text))
            this.said.add(sentence);
    }
    markLines(text: string): void {
        for (const line of linesOf(text))
            this.said.add(line);
    }
    strip(text: string): string {
        const sentences = sentencesOf(text);
        const fresh = sentences.map((sentence) => !this.said.has(sentence));
        const kept = sentences.filter((_, index) => index === 0 || fresh[index] || fresh[index + 1] === true);
        for (const sentence of sentences)
            this.said.add(sentence);
        return kept.join(" ");
    }
    newLines(text: string): string[] {
        const fresh = linesOf(text).filter((line) => !this.said.has(line));
        for (const line of fresh)
            this.said.add(line);
        return fresh;
    }
}
export function sentencesOf(text: string): string[] {
    return text
        .split(/(?<=[.!?])\s+(?=["“'(\[A-Z0-9])/)
        .map((sentence) => sentence.trim())
        .filter(Boolean);
}
function linesOf(text: string): string[] {
    return text.split("\n").map((line) => line.trim()).filter(Boolean);
}
