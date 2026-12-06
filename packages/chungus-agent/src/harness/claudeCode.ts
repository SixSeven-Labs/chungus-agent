import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { DEFAULT_CLAUDE_MODEL } from "../tuning.js";
import type { Harness, TurnOutcome, TurnRequest, TurnContext } from "./harness.js";
const CLAUDE_COMMAND = process.env.CHUNGUS_CLAUDE_COMMAND?.trim() || "claude";
const CLAUDE_EFFORTS = ["low", "medium", "high", "xhigh", "max"];
export function claudeEffort(env: NodeJS.ProcessEnv = process.env): string | undefined {
    const wanted = env.CHUNGUS_CLAUDE_EFFORT?.trim().toLowerCase();
    return wanted && CLAUDE_EFFORTS.includes(wanted) ? wanted : undefined;
}
const KILL_AFTER_MS = 2000;
export type ClaudeRun = {
    kind: "alone";
} | {
    kind: "start";
    id: string;
} | {
    kind: "resume";
    id: string;
};
export function runOf(request: TurnRequest): ClaudeRun {
    const session = request.session;
    if (!session)
        return { kind: "alone" };
    return session.resume ? { kind: "resume", id: session.id } : { kind: "start", id: session.id };
}
export function claudeArgs(request: TurnRequest, run: ClaudeRun = runOf(request)): string[] {
    const mcpConfig = {
        mcpServers: {
            [request.tools.serverName]: {
                type: "stdio",
                command: request.tools.command,
                args: request.tools.args,
                env: request.tools.env,
            },
        },
    };
    return [
        "-p",
        "--output-format", "stream-json",
        "--verbose",
        ...(run.kind === "alone" ? ["--no-session-persistence"] : run.kind === "start" ? ["--session-id", run.id] : ["--resume", run.id]),
        "--disable-slash-commands",
        "--strict-mcp-config",
        "--permission-mode", "dontAsk",
        "--setting-sources", "",
        "--model", request.model ?? DEFAULT_CLAUDE_MODEL,
        ...(claudeEffort() ? ["--effort", claudeEffort() as string] : []),
        "--system-prompt", claudePage(run.kind === "resume" && request.session ? request.session.opening : request.prompt).system,
        "--mcp-config", JSON.stringify(mcpConfig),
        "--tools", "",
        "--allowedTools", request.tools.names.map((name) => `mcp__${request.tools.serverName}__${name}`).join(","),
    ];
}
export function claudePage(prompt: {
    system: string;
    turn: string;
    turnPieces?: string[];
}): {
    system: string;
    stdin: string;
} {
    const pieces = prompt.turnPieces ?? [];
    if (pieces.length < 2 || pieces.join("") !== prompt.turn)
        return { system: prompt.system, stdin: prompt.turn };
    return { system: `${prompt.system}\n\n${pieces.slice(0, -1).join("")}`, stdin: pieces[pieces.length - 1] as string };
}
export function claudeEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
    const child: NodeJS.ProcessEnv = { ...env, CLAUDE_CODE_PROMPT_CACHE_TTL: "1h" };
    delete child.CLAUDECODE;
    delete child.CLAUDE_CODE_ENTRYPOINT;
    delete child.CLAUDE_CODE_SSE_PORT;
    return child;
}
export interface StreamState {
    finalText: string;
    result: {
        isError: boolean;
        text: string;
        costUsd?: number;
    } | null;
    model?: string;
    usageLine?: string;
    replies: Map<string, Record<string, unknown>>;
    toolsProblem: string | null;
    toolsMissing: boolean;
    toolAnswered: boolean;
}
export function newStreamState(): StreamState {
    return { finalText: "", result: null, replies: new Map(), toolsProblem: null, toolsMissing: false, toolAnswered: false };
}
function short(value: unknown, max = 120): string {
    const text = typeof value === "string" ? value : JSON.stringify(value) ?? "";
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
export function readStreamLine(line: string, state: StreamState, serverName: string): string[] {
    let message: unknown;
    try {
        message = JSON.parse(line);
    }
    catch {
        return [];
    }
    if (typeof message !== "object" || message === null)
        return [];
    const fields = message as Record<string, unknown>;
    const trace: string[] = [];
    if (fields.type === "system" && fields.subtype === "init") {
        if (typeof fields.model === "string")
            state.model = fields.model;
        const servers = Array.isArray(fields.mcp_servers) ? fields.mcp_servers as Array<{
            name?: string;
            status?: string;
        }> : [];
        const ours = servers.find((server) => server.name === serverName);
        if (!ours || (ours.status !== "connected" && ours.status !== "pending")) {
            state.toolsProblem = `Claude Code started, but the agent's tools didn't attach (MCP server "${serverName}": ${ours?.status ?? "missing"}).`;
        }
        return trace;
    }
    if (fields.type === "assistant") {
        const message = fields.message as {
            id?: unknown;
            usage?: unknown;
        } | undefined;
        if (message && message.usage && typeof message.usage === "object") {
            state.replies.set(typeof message.id === "string" ? message.id : `reply-${state.replies.size}`, message.usage as Record<string, unknown>);
        }
        const content = (fields.message as {
            content?: unknown;
        } | undefined)?.content;
        if (!Array.isArray(content))
            return trace;
        let text = "";
        let calledTool = false;
        for (const block of content as Array<Record<string, unknown>>) {
            if (block.type === "text" && typeof block.text === "string") {
                text += block.text;
            }
            else if (block.type === "tool_use" && typeof block.name === "string") {
                calledTool = true;
                const name = block.name.replace(`mcp__${serverName}__`, "");
                const input = block.input && typeof block.input === "object" && Object.keys(block.input).length > 0 ? ` ${short(block.input)}` : "";
                trace.push(`${name}${input}`);
            }
        }
        state.finalText = calledTool ? "" : text.trim();
        return trace;
    }
    if (fields.type === "user") {
        const content = (fields.message as {
            content?: unknown;
        } | undefined)?.content;
        if (!Array.isArray(content))
            return trace;
        for (const block of content as Array<Record<string, unknown>>) {
            if (block.type !== "tool_result")
                continue;
            if (/No such tool available/i.test(JSON.stringify(block.content ?? "")))
                state.toolsMissing = true;
            else
                state.toolAnswered = true;
        }
        return trace;
    }
    if (fields.type === "result") {
        state.result = {
            isError: fields.is_error === true || (typeof fields.subtype === "string" && fields.subtype.startsWith("error")),
            text: typeof fields.result === "string" ? fields.result : "",
            costUsd: typeof fields.total_cost_usd === "number" ? fields.total_cost_usd : undefined,
        };
        state.usageLine = claudeUsageLine(state.model ?? "claude", fields);
    }
    return trace;
}
export function claudeUsageLine(model: string, fields: Record<string, unknown>): string | undefined {
    const usage = fields.usage as Record<string, unknown> | undefined;
    if (!usage || typeof usage !== "object")
        return undefined;
    const n = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);
    const fresh = n(usage.input_tokens);
    const read = n(usage.cache_read_input_tokens);
    const written = n(usage.cache_creation_input_tokens);
    const input = fresh + read + written;
    const steps = n(fields.num_turns);
    const ms = n(fields.duration_ms);
    const rate = input > 0 ? ` = ${((read / input) * 100).toFixed(1)}% cached` : "";
    return `claude ${model}: ${steps} request${steps === 1 ? "" : "s"}, ${input} tokens in (${read} cached, ${written} written, ${fresh} not${rate}), ${n(usage.output_tokens)} out, ${(ms / 1000).toFixed(1)} s`;
}
export function claudeContext(replies: ReadonlyMap<string, Record<string, unknown>>): TurnContext | undefined {
    const n = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);
    const sizes = [...replies.values()].map((usage) => n(usage.input_tokens) + n(usage.cache_read_input_tokens) + n(usage.cache_creation_input_tokens));
    const seen = sizes.filter((size) => size > 0);
    return seen.length ? { first: seen[0] ?? 0, peak: Math.max(...seen) } : undefined;
}
export const CLAUDE_CONTEXT_TOKENS = 160000;
export function claudeContextTokens(env: NodeJS.ProcessEnv = process.env): number {
    const wanted = Math.floor(Number(env.CHUNGUS_CLAUDE_CONTEXT?.trim()));
    return Number.isFinite(wanted) && wanted > 0 && wanted <= CLAUDE_CONTEXT_TOKENS ? wanted : CLAUDE_CONTEXT_TOKENS;
}
export function claudeRepliesUsageLine(model: string, replies: Map<string, Record<string, unknown>>, ms: number): string | undefined {
    if (replies.size === 0)
        return undefined;
    const sum: Record<string, number> = {};
    for (const usage of replies.values()) {
        for (const key of ["input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "output_tokens"]) {
            const value = usage[key];
            sum[key] = (sum[key] ?? 0) + (typeof value === "number" && Number.isFinite(value) ? value : 0);
        }
    }
    return claudeUsageLine(model, { usage: sum, num_turns: replies.size, duration_ms: ms });
}
function runOnce(command: string, args: string[]): Promise<{
    code: number | null;
    error?: NodeJS.ErrnoException;
}> {
    return new Promise((resolve) => {
        let child;
        try {
            child = spawn(command, args, { stdio: "ignore" });
        }
        catch (error) {
            resolve({ code: null, error: error as NodeJS.ErrnoException });
            return;
        }
        child.once("error", (error: NodeJS.ErrnoException) => resolve({ code: null, error }));
        child.once("close", (code) => resolve({ code }));
    });
}
const NOT_INSTALLED = `Claude Code isn't installed, or "claude" isn't on your PATH. Install it from https://claude.com/claude-code, run "claude" once to log in, then start the agent again.`;
export function sessionFile(workDir: string, id: string): string {
    return join(process.env.CLAUDE_CONFIG_DIR?.trim() || join(homedir(), ".claude"), "projects", workDir.replace(/[^a-zA-Z0-9]/g, "-"), `${id}.jsonl`);
}
export const claudeCodeHarness: Harness = {
    name: "claude-code",
    contextWindow(): number {
        return claudeContextTokens();
    },
    sessions: true,
    async check(): Promise<string | null> {
        const { code, error } = await runOnce(CLAUDE_COMMAND, ["--version"]);
        if (error)
            return error.code === "ENOENT" ? NOT_INSTALLED : `Claude Code couldn't be started (${error.code ?? error.message}). Run "claude --version" yourself to see what is wrong.`;
        return code === 0 ? null : `"claude --version" failed (exit ${code}). Run it yourself to see what is wrong.`;
    },
    async runTurn(request: TurnRequest): Promise<TurnOutcome> {
        const session = request.session;
        if (session?.previous)
            await rm(sessionFile(request.workDir, session.previous), { force: true }).catch(() => undefined);
        let run = runOf(request);
        let first = await runAttempt(request, run);
        if (session && run.kind === "resume" && first.outcome.ended === "failed" && !first.answered && !request.stop.aborted) {
            request.trace("The day's conversation would not go on. Starting it again.");
            await rm(sessionFile(request.workDir, run.id), { force: true }).catch(() => undefined);
            run = { kind: "start", id: session.restart() };
            first = await runAttempt(request, run);
        }
        if (!first.toolless || request.stop.aborted)
            return first.outcome;
        request.trace("The tools had not loaded. Running the turn again.");
        if (session && run.kind !== "alone") {
            await rm(sessionFile(request.workDir, run.id), { force: true }).catch(() => undefined);
            run = { kind: "start", id: session.restart() };
        }
        const second = await runAttempt(request, run);
        const costUsd = (first.outcome.costUsd ?? 0) + (second.outcome.costUsd ?? 0);
        return { ...second.outcome, ...(second.toolless ? { finalText: "" } : {}), ...(costUsd > 0 ? { costUsd } : {}) };
    },
};
function runAttempt(request: TurnRequest, run: ClaudeRun): Promise<{
    outcome: TurnOutcome;
    toolless: boolean;
    answered: boolean;
}> {
    return new Promise<{
        outcome: TurnOutcome;
        toolless: boolean;
        answered: boolean;
    }>((resolveAttempt) => {
        const state = newStreamState();
        const startedAt = Date.now();
        const resolve = (outcome: TurnOutcome) => resolveAttempt({ outcome, toolless: outcome.ended === "finished" && state.toolsMissing && !state.toolAnswered, answered: state.replies.size > 0 });
        let stderr = "";
        let stoppedByRunner = false;
        let settled = false;
        let killTimer: NodeJS.Timeout | null = null;
        const settle = (given: TurnOutcome) => {
            if (settled)
                return;
            const context = claudeContext(state.replies);
            const outcome = context ? { ...given, context } : given;
            settled = true;
            if (killTimer)
                clearTimeout(killTimer);
            request.stop.removeEventListener("abort", onStop);
            resolve(outcome);
        };
        let child: ReturnType<typeof spawn>;
        try {
            child = spawn(CLAUDE_COMMAND, claudeArgs(request, run), {
                cwd: request.workDir,
                env: claudeEnv(process.env),
                stdio: ["pipe", "pipe", "pipe"],
            });
        }
        catch (error) {
            const code = (error as NodeJS.ErrnoException).code;
            settle({ ended: "failed", finalText: "", problem: code === "ENOENT" ? NOT_INSTALLED : `Claude Code couldn't be started (${code ?? String(error)}).` });
            return;
        }
        const onStop = () => {
            stoppedByRunner = true;
            child.kill("SIGTERM");
            killTimer = setTimeout(() => child.kill("SIGKILL"), KILL_AFTER_MS);
        };
        if (request.stop.aborted)
            onStop();
        else
            request.stop.addEventListener("abort", onStop, { once: true });
        child.once("error", (error: NodeJS.ErrnoException) => {
            settle({ ended: "failed", finalText: "", problem: error.code === "ENOENT" ? NOT_INSTALLED : `Claude Code couldn't be started (${error.code ?? error.message}).` });
        });
        let buffer = "";
        let told = 0;
        child.stdout?.setEncoding("utf8");
        child.stdout?.on("data", (chunk: string) => {
            buffer += chunk;
            let end = buffer.indexOf("\n");
            while (end !== -1) {
                const line = buffer.slice(0, end).trim();
                buffer = buffer.slice(end + 1);
                if (line)
                    for (const traced of readStreamLine(line, state, request.tools.serverName))
                        request.trace(traced);
                if (request.onContext && state.replies.size > told) {
                    told = state.replies.size;
                    const size = claudeContext(new Map([...state.replies].slice(-1)))?.peak ?? 0;
                    if (size > 0)
                        request.onContext(size);
                }
                end = buffer.indexOf("\n");
            }
        });
        child.stderr?.setEncoding("utf8");
        child.stderr?.on("data", (chunk: string) => {
            stderr = (stderr + chunk).slice(-2000);
        });
        child.stdin?.on("error", () => undefined);
        child.stdin?.end(run.kind === "resume" && request.session ? request.session.message : claudePage(request.prompt).stdin);
        child.once("close", (code) => {
            const usageLine = state.usageLine ?? claudeRepliesUsageLine(state.model ?? "claude", state.replies, Date.now() - startedAt);
            if (usageLine)
                process.stderr.write(`${usageLine}\n`);
            if (stoppedByRunner) {
                settle({ ended: "stopped", finalText: "", costUsd: state.result?.costUsd });
                return;
            }
            if (state.toolsProblem) {
                settle({ ended: "failed", finalText: "", problem: `${state.toolsProblem} Run the agent again; if it keeps happening, update chungus-agent.` });
                return;
            }
            if (state.result && !state.result.isError) {
                const closing = state.finalText || state.result.text.trim();
                settle({ ended: "finished", finalText: /No such tool available/i.test(closing) ? "" : closing, costUsd: state.result.costUsd });
                return;
            }
            const said = state.result?.text.trim() || stderr.trim().split("\n").slice(-2).join(" ") || `it exited with code ${code}`;
            settle({
                ended: "failed",
                finalText: "",
                problem: `Claude Code couldn't run the turn: ${short(said, 300)} Run "claude" once by hand to check that it is logged in and has usage left.`,
                costUsd: state.result?.costUsd,
            });
        });
    });
}
