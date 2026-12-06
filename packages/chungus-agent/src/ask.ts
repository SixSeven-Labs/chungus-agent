import { createInterface } from "node:readline";
import { OwnerError } from "./store.js";
let pipedLines: Promise<string[]> | null = null;
function nextPipedLine(): Promise<string | undefined> {
    pipedLines ??= new Promise<string[]>((resolve) => {
        const lines: string[] = [];
        const reader = createInterface({ input: process.stdin });
        reader.on("line", (line) => lines.push(line));
        reader.once("close", () => resolve(lines));
    });
    return pipedLines.then((lines) => lines.shift());
}
export async function ask(question: string): Promise<string> {
    if (!process.stdin.isTTY) {
        const line = await nextPipedLine();
        if (line === undefined)
            throw new OwnerError(`Needed an answer to "${question.trim()}" and there was none. Run the command in a terminal, or pass it as a flag.`);
        return line.trim();
    }
    const reader = createInterface({ input: process.stdin, output: process.stderr });
    try {
        return await new Promise<string>((resolve) => reader.question(question, (answer) => resolve(answer.trim())));
    }
    finally {
        reader.close();
    }
}
export async function askHidden(question: string): Promise<string> {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
        const line = await nextPipedLine();
        if (line === undefined)
            throw new OwnerError(`Needed an answer to "${question.trim()}" and there was none. Run the command in a terminal.`);
        return line;
    }
    process.stderr.write(question);
    const stdin = process.stdin;
    return new Promise<string>((resolve, reject) => {
        let value = "";
        const finish = () => {
            stdin.setRawMode(false);
            stdin.pause();
            stdin.off("data", onData);
            process.stderr.write("\n");
        };
        const onData = (chunk: Buffer) => {
            for (const char of chunk.toString("utf8")) {
                if (char === "\r" || char === "\n" || char === "\u0004") {
                    finish();
                    resolve(value);
                    return;
                }
                if (char === "\u0003") {
                    finish();
                    reject(new OwnerError("Cancelled."));
                    return;
                }
                if (char === "\u007f" || char === "\b")
                    value = [...value].slice(0, -1).join("");
                else if (char >= " ")
                    value += char;
            }
        };
        stdin.setRawMode(true);
        stdin.resume();
        stdin.on("data", onData);
    });
}
