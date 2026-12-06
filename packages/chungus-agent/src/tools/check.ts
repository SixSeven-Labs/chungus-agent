import { ratingEntries } from "../friends/ratings.js";
import { exampleCall, TOOL_NAMES, TOOLS, toolSpec, type ParamSpec, type ToolSpec } from "./specs.js";
export type CheckedArgs = Record<string, string | number | ReadonlyArray<Record<string, unknown>> | readonly string[]>;
export type Checked = {
    ok: true;
    tool: ToolSpec;
    args: CheckedArgs;
} | {
    ok: false;
    message: string;
};
function normal(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}
export function distance(a: string, b: string): number {
    const row = Array.from({ length: b.length + 1 }, (_, index) => index);
    for (let i = 1; i <= a.length; i += 1) {
        let diagonal = row[0]!;
        row[0] = i;
        for (let j = 1; j <= b.length; j += 1) {
            const above = row[j]!;
            row[j] = Math.min(above + 1, row[j - 1]! + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
            diagonal = above;
        }
    }
    return row[b.length]!;
}
export function nearest(wanted: string, candidates: readonly string[]): string | undefined {
    const target = normal(wanted);
    if (!target)
        return undefined;
    let best: string | undefined;
    let bestDistance = Infinity;
    for (const candidate of candidates) {
        const other = normal(candidate);
        if (other === target)
            return candidate;
        const d = other.includes(target) || target.includes(other) ? 1 : distance(target, other);
        if (d < bestDistance) {
            best = candidate;
            bestDistance = d;
        }
    }
    return bestDistance <= Math.max(2, Math.floor(target.length / 3)) ? best : undefined;
}
export function nearestTool(name: string): ToolSpec | undefined {
    const wanted = normal(name);
    const byAlias = TOOLS.find((tool) => tool.alsoCalled.some((alias) => normal(alias) === wanted));
    if (byAlias)
        return byAlias;
    const close = nearest(name, TOOL_NAMES);
    return close ? toolSpec(close) : undefined;
}
export function unknownToolMessage(name: string): string {
    const guess = nearestTool(name);
    const all = `What you can do: ${TOOL_NAMES.join(", ")}.`;
    if (!guess)
        return `There is nothing called "${name}" that you can do. ${all}`;
    return `There is nothing called "${name}" that you can do. Use ${guess.name}: ${guess.description} Example: ${exampleCall(guess)}. ${all}`;
}
function describeParams(tool: ToolSpec): string {
    if (tool.params.length === 0)
        return `${tool.name} takes no arguments`;
    const names = tool.params.map((param) => `"${param.name}"${param.required ? "" : " (optional)"}`).join(", ");
    return `${tool.name} takes ${names}`;
}
function findParam(tool: ToolSpec, key: string): ParamSpec | undefined {
    const wanted = normal(key);
    return tool.params.find((param) => normal(param.name) === wanted)
        ?? tool.params.find((param) => param.aliases?.some((alias) => normal(alias) === wanted));
}
function choiceFor(param: ParamSpec, text: string): string | undefined {
    const wanted = normal(text);
    const choice = param.choices?.find((option) => normal(option) === wanted);
    if (choice)
        return choice;
    const synonym = Object.entries(param.synonyms ?? {}).find(([word]) => normal(word) === wanted);
    return synonym?.[1];
}
function wordsOf(value: unknown): string[] | null {
    let raw = value;
    if (typeof raw === "string" && raw.trim().startsWith("[")) {
        try {
            raw = JSON.parse(raw.trim());
        }
        catch {
        }
    }
    if (Array.isArray(raw)) {
        const words = raw.map((entry) => {
            if (typeof entry === "string" || typeof entry === "number")
                return String(entry).trim();
            if (entry && typeof entry === "object")
                return Object.values(entry).find((each): each is string => typeof each === "string")?.trim() ?? "";
            return "";
        });
        return words.filter(Boolean);
    }
    if (typeof raw !== "string")
        return null;
    const text = raw.trim();
    const separator = /[,;|\n]/.test(text) ? /[,;|\n]+/ : /->|=>|→|>|\bthen\b/i.test(text) ? /->|=>|→|>|\bthen\b/i : /[\s+/]+/;
    return text.split(separator).map((word) => word.replace(/^\s*(and|then)\s+/i, "").trim()).filter(Boolean);
}
function checkWords(tool: ToolSpec, param: ParamSpec, value: unknown): {
    ok: true;
    value: readonly string[];
} | {
    ok: false;
    message: string;
} {
    const example = `Example: ${exampleCall(tool)}.`;
    const choices = param.choices ?? [];
    const words = wordsOf(value);
    if (!words)
        return { ok: false, message: `"${param.name}" must be a list of ${choices.join(", ")}; you sent ${JSON.stringify(value)}. ${example}` };
    const read: string[] = [];
    for (const word of words) {
        const choice = choiceFor(param, word) ?? nearest(word, choices);
        if (!choice)
            return { ok: false, message: `"${word}" can't be in "${param.name}": each one must be ${choices.join(", ")}. ${example}` };
        read.push(choice);
    }
    if (param.count !== undefined && read.length !== param.count) {
        const sent = read.length === 0 ? "none" : `${read.length} (${read.join(", ")})`;
        return { ok: false, message: `"${param.name}" takes exactly ${param.count}, in order; you sent ${sent}. ${example}` };
    }
    return { ok: true, value: read };
}
function checkValue(tool: ToolSpec, param: ParamSpec, value: unknown): {
    ok: true;
    value: CheckedArgs[string];
} | {
    ok: false;
    message: string;
} {
    const example = `Example: ${exampleCall(tool)}.`;
    if (param.type === "list")
        return { ok: true, value: ratingEntries(value) };
    if (param.type === "words")
        return checkWords(tool, param, value);
    if (typeof value === "boolean" && param.choices)
        value = String(value);
    if (param.type === "number") {
        const number = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
        if (!Number.isFinite(number)) {
            const range = param.min !== undefined && param.max !== undefined ? ` from ${param.min} to ${param.max}` : "";
            return { ok: false, message: `"${param.name}" must be a number${range}; you sent ${JSON.stringify(value)}. ${example}` };
        }
        return { ok: true, value: Math.min(param.max ?? number, Math.max(param.min ?? number, number)) };
    }
    if (typeof value !== "string" && typeof value !== "number") {
        return { ok: false, message: `"${param.name}" must be text; you sent ${JSON.stringify(value)}. ${example}` };
    }
    const text = String(value).trim();
    if (!text)
        return { ok: false, message: `"${param.name}" is empty. ${param.description} ${example}` };
    if (param.choices) {
        const choice = choiceFor(param, text);
        if (choice)
            return { ok: true, value: choice };
        const guess = nearest(text, param.choices);
        return {
            ok: false,
            message: `"${param.name}" can't be "${text}". It must be one of: ${param.choices.join(", ")}.${guess ? ` Did you mean "${guess}"?` : ""}`,
        };
    }
    const length = [...text].length;
    if (param.maxLength !== undefined && length > param.maxLength) {
        return {
            ok: false,
            message: `That is ${length} characters and "${param.name}" takes at most ${param.maxLength}. Make it shorter, or split it across two ${tool.name} calls.`,
        };
    }
    return { ok: true, value: text };
}
export function checkCall(name: string, rawArgs: unknown, tools: readonly ToolSpec[] = TOOLS): Checked {
    const tool = tools === TOOLS ? toolSpec(name) : tools.find((each) => each.name === name);
    if (!tool)
        return { ok: false, message: unknownToolMessage(name) };
    if (rawArgs !== undefined && rawArgs !== null && (typeof rawArgs !== "object" || Array.isArray(rawArgs))) {
        return { ok: false, message: `${describeParams(tool)}, as one JSON object. Example: ${exampleCall(tool)}.` };
    }
    const given = (rawArgs ?? {}) as Record<string, unknown>;
    const args: CheckedArgs = {};
    for (const [key, value] of Object.entries(given)) {
        if (value === undefined || value === null)
            continue;
        const param = findParam(tool, key);
        if (!param) {
            if (tool.params.length === 0 || tool.name === "done")
                continue;
            const guess = nearest(key, tool.params.map((each) => each.name));
            return {
                ok: false,
                message: `${tool.name} has no "${key}".${guess ? ` Did you mean "${guess}"?` : ""} ${describeParams(tool)}. Example: ${exampleCall(tool)}.`,
            };
        }
        const checked = checkValue(tool, param, value);
        if (!checked.ok)
            return checked;
        args[param.name] = checked.value;
    }
    for (const param of tool.params) {
        if (param.required && args[param.name] === undefined) {
            return { ok: false, message: `${tool.name} needs "${param.name}": ${param.description} Example: ${exampleCall(tool)}.` };
        }
    }
    return { ok: true, tool, args };
}
