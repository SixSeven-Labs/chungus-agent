import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { PLANTED_THOUGHT, REST_SNAP_TEXT, REST_TEXT } from "../friends/ratings.js";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { DEFAULT_LOCAL_EFFORT, LOCAL_MAX_STEPS, NO_TOOL_CLOCK_MS } from "../tuning.js";
import type { Harness, TurnOutcome, TurnRequest, TurnContext } from "./harness.js";
import { writtenCalls } from "../tools/specs.js";
export interface LocalLogin {
    baseUrl: string;
    apiKey: string;
}
export function findLogin(env: NodeJS.ProcessEnv = process.env): LocalLogin | null {
    const baseUrl = env.CHUNGUS_LOCAL_URL?.trim().replace(/\/+$/, "");
    if (!baseUrl)
        return null;
    return { baseUrl, apiKey: env.CHUNGUS_LOCAL_KEY?.trim() || "none" };
}
const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
export function boostedEffort(own: string, boost: string | undefined): string {
    if (!boost)
        return own;
    return own === "medium" || own === "xhigh" ? "xhigh" : "high";
}
export function localSettings(env: NodeJS.ProcessEnv = process.env): {
    effort: string;
    maxSteps: number;
    problem?: string;
} {
    const effort = env.CHUNGUS_LOCAL_EFFORT?.trim().toLowerCase() || DEFAULT_LOCAL_EFFORT;
    const stepsText = env.CHUNGUS_LOCAL_MAX_STEPS?.trim();
    const maxSteps = stepsText ? Number(stepsText) : LOCAL_MAX_STEPS;
    const badSteps = stepsText !== undefined && stepsText !== "" && (!Number.isInteger(maxSteps) || maxSteps < 1);
    if (!(EFFORTS as readonly string[]).includes(effort)) {
        return { effort: DEFAULT_LOCAL_EFFORT, maxSteps: LOCAL_MAX_STEPS, problem: `CHUNGUS_LOCAL_EFFORT is "${effort}"; it can be low, medium, high, xhigh or max. Fix it and start the agent again.` };
    }
    if (badSteps) {
        return { effort, maxSteps: LOCAL_MAX_STEPS, problem: `CHUNGUS_LOCAL_MAX_STEPS is "${stepsText}"; it must be a whole number of 1 or more. Fix it and start the agent again.` };
    }
    return { effort, maxSteps };
}
const NO_LOGIN = `No model server is set. Set CHUNGUS_LOCAL_URL to your model server's address (it ends in /v1), then start the agent again.`;
const NO_MODEL = `No model is named. Start the agent with --model and the model's name on your model server.`;
export interface ToolCall {
    id: string;
    type: "function";
    function: {
        name: string;
        arguments: string;
    };
}
export type ChatMessage = {
    role: "system" | "user";
    content: string;
} | {
    role: "assistant";
    content: string;
    reasoning_content?: string;
    tool_calls?: ToolCall[];
} | {
    role: "tool";
    tool_call_id: string;
    content: string;
};
export interface ChatTool {
    type: "function";
    function: {
        name: string;
        description: string;
        parameters: unknown;
    };
}
export interface Usage {
    prompt_tokens?: number;
    completion_tokens?: number;
    cached_tokens?: number;
    prompt_tokens_details?: {
        cached_tokens?: number;
    };
}
export interface ChatReply {
    message: {
        content?: string | null;
        reasoning_content?: string | null;
        tool_calls?: ToolCall[] | null;
    };
    finishReason: string;
    usage?: Usage;
}
export function firstMessages(request: TurnRequest): ChatMessage[] {
    return [
        { role: "system", content: request.prompt.system },
        { role: "user", content: request.prompt.turn },
    ];
}
export function chatTools(listed: ReadonlyArray<{
    name: string;
    description?: string;
    inputSchema: unknown;
}>, allowed: readonly string[]): ChatTool[] {
    return listed
        .filter((tool) => allowed.includes(tool.name))
        .map((tool) => ({ type: "function", function: { name: tool.name, description: tool.description ?? "", parameters: tool.inputSchema } }));
}
export function parseArguments(text: string): Record<string, unknown> | null {
    if (!text.trim())
        return {};
    try {
        const value: unknown = JSON.parse(text);
        return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
    }
    catch {
        return null;
    }
}
export function resultContent(result: {
    content?: unknown;
}): string {
    const content = Array.isArray(result.content) ? result.content as Array<{
        type?: string;
        text?: unknown;
    }> : [];
    const text = content.filter((part) => part.type === "text" && typeof part.text === "string").map((part) => part.text as string).join("\n");
    return text || "OK.";
}
export const DONE_ANSWER = "You are done for now. You stay where you are until something happens.";
export function assistantMessage(reply: ChatReply): ChatMessage {
    const message: ChatMessage = { role: "assistant", content: reply.message.content ?? "" };
    if (reply.message.reasoning_content)
        message.reasoning_content = reply.message.reasoning_content;
    if (reply.message.tool_calls?.length)
        message.tool_calls = reply.message.tool_calls;
    return message;
}
export function readReply(body: unknown): ChatReply | null {
    const choices = (body as {
        choices?: unknown;
    })?.choices;
    if (!Array.isArray(choices) || choices.length === 0)
        return null;
    const first = choices[0] as {
        message?: ChatReply["message"];
        finish_reason?: string;
    };
    if (!first.message || typeof first.message !== "object")
        return null;
    return { message: first.message, finishReason: first.finish_reason ?? "", usage: (body as {
            usage?: Usage;
        }).usage };
}
export function problemForStatus(status: number, detail: string): string {
    if (status === 401 || status === 403)
        return `The model server refused the key (HTTP ${status}). Set CHUNGUS_LOCAL_KEY to its key, then start the agent again.`;
    if (status === 429)
        return `The model server says it is busy or at its limit (HTTP 429). Start the agent again when it has room.`;
    if (status === 400 && /model/i.test(detail))
        return `The model server doesn't know that model (HTTP 400: ${short(detail)}). Start the agent with --model and a model the server lists.`;
    return `The model server couldn't run the turn (HTTP ${status}: ${short(detail)}). Check that it is still up, then try again.`;
}
function short(value: unknown, max = 200): string {
    const text = typeof value === "string" ? value : JSON.stringify(value) ?? "";
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
class LocalRefused extends Error {
    constructor(readonly problem: string, readonly retry: boolean, readonly full = false) {
        super(problem);
    }
}
interface Ask {
    login: LocalLogin;
    model: string;
    effort: string;
}
export function localSlot(env: NodeJS.ProcessEnv = process.env): number | undefined {
    const text = env.CHUNGUS_LOCAL_SLOT?.trim();
    const slot = text ? Number(text) : NaN;
    return Number.isInteger(slot) && slot >= 0 ? slot : undefined;
}
export function localContext(env: NodeJS.ProcessEnv = process.env): number | undefined {
    const text = env.CHUNGUS_LOCAL_CONTEXT?.trim();
    const tokens = text ? Number(text) : NaN;
    return Number.isInteger(tokens) && tokens > 0 ? tokens : undefined;
}
export function contextFull(status: number, detail: string): boolean {
    return status === 400 && /context/i.test(detail);
}
async function complete({ login, model, effort }: Ask, messages: ChatMessage[], tools: ChatTool[], stop: AbortSignal): Promise<ChatReply> {
    const slot = localSlot();
    const response = await fetch(`${login.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${login.apiKey}` },
        body: JSON.stringify({ model, messages, tools, tool_choice: "auto", reasoning_effort: effort, ...(slot === undefined ? {} : { id_slot: slot, cache_prompt: true }) }),
        signal: stop,
    });
    const text = await response.text();
    if (!response.ok)
        throw new LocalRefused(problemForStatus(response.status, text), response.status >= 500, contextFull(response.status, text));
    let body: unknown;
    try {
        body = JSON.parse(text);
    }
    catch {
        throw new LocalRefused(`The model server answered with something that isn't JSON (${short(text)}).`, true);
    }
    const reply = readReply(body);
    if (!reply)
        throw new LocalRefused(`The model server answered without a message (${short(text)}).`, true);
    return reply;
}
async function completeWithRetry(ask: Ask, messages: ChatMessage[], tools: ChatTool[], stop: AbortSignal): Promise<ChatReply> {
    try {
        return await complete(ask, messages, tools, stop);
    }
    catch (error) {
        if (stop.aborted || (error instanceof LocalRefused && !error.retry))
            throw error;
        await new Promise((resolve) => setTimeout(resolve, 2000));
        if (stop.aborted)
            throw error;
        return complete(ask, messages, tools, stop);
    }
}
function describeError(error: unknown): string {
    if (error instanceof LocalRefused)
        return error.problem;
    const cause = (error as {
        cause?: {
            code?: string;
        };
    })?.cause?.code;
    return `The model server couldn't be reached (${cause ?? (error instanceof Error ? error.message : String(error))}). Check that it is up and that CHUNGUS_LOCAL_URL is its address.`;
}
export function usageLine(steps: number, totals: {
    prompt: number;
    cached: number;
    completion: number;
}, ms: number): string {
    return `local: ${steps} request${steps === 1 ? "" : "s"}, ${totals.prompt} tokens in (${totals.cached} cached, ${totals.prompt - totals.cached} not), ${totals.completion} out, ${(ms / 1000).toFixed(1)} s`;
}
const conversations = new Map<string, {
    messages: ChatMessage[];
    at: number;
}>();
const LOCAL_CONVERSATION_KEPT_MS = 2 * 3600000;
export function closeToolCalls(messages: ChatMessage[]): ChatMessage[] {
    const answered = new Set(messages.flatMap((message) => (message.role === "tool" ? [message.tool_call_id] : [])));
    const closed: ChatMessage[] = [];
    for (const message of messages) {
        closed.push(message);
        if (message.role !== "assistant")
            continue;
        for (const call of message.tool_calls ?? [])
            if (!answered.has(call.id))
                closed.push({ role: "tool", tool_call_id: call.id, content: "Done." });
    }
    return closed;
}
export const localHarness: Harness = {
    name: "local",
    sessions: true,
    momentRoom: "request",
    contextWindow(): number | undefined {
        return localContext();
    },
    async check(): Promise<string | null> {
        const settings = localSettings();
        if (settings.problem)
            return settings.problem;
        return findLogin() ? null : NO_LOGIN;
    },
    async runTurn(request: TurnRequest): Promise<TurnOutcome> {
        const context: TurnContext = { first: 0, peak: 0 };
        const outcome = await localTurn(request, context);
        return context.peak > 0 || context.full ? { ...outcome, context } : outcome;
    },
};
async function localTurn(request: TurnRequest, context: TurnContext): Promise<TurnOutcome> {
    const startedAt = Date.now();
    const settings = localSettings();
    if (settings.problem)
        return { ended: "failed", finalText: "", problem: settings.problem };
    const login = findLogin();
    if (!login)
        return { ended: "failed", finalText: "", problem: NO_LOGIN };
    if (!request.model)
        return { ended: "failed", finalText: "", problem: NO_MODEL };
    const ask: Ask = { login, model: request.model, effort: boostedEffort(settings.effort, request.effort) };
    let closing: string | null = null;
    const stopped = (): TurnOutcome => (closing !== null ? { ended: "finished", finalText: closing } : { ended: "stopped", finalText: "" });
    const transport = new StdioClientTransport({
        command: request.tools.command,
        args: request.tools.args,
        env: { ...getDefaultEnvironment(), ...request.tools.env },
        cwd: request.workDir,
        stderr: "ignore",
    });
    const client = new Client({ name: "chungus-agent", version: "0.1.0" });
    const totals = { prompt: 0, cached: 0, completion: 0 };
    let steps = 0;
    const session = request.session;
    let conversation = session?.id;
    let messages: ChatMessage[] = [];
    try {
        try {
            await client.connect(transport, { signal: request.stop });
        }
        catch (error) {
            if (request.stop.aborted)
                return stopped();
            return { ended: "failed", finalText: "", problem: `The agent's tools didn't start (${error instanceof Error ? error.message : String(error)}). Run the agent again; if it keeps happening, update chungus-agent.` };
        }
        const listed = await client.listTools(undefined, { signal: request.stop });
        const tools = chatTools(listed.tools, request.tools.names);
        if (tools.length === 0)
            return { ended: "failed", finalText: "", problem: `The agent's tools started but listed none of ${request.tools.names.join(", ")}. Update chungus-agent.` };
        if (session?.previous)
            conversations.delete(session.previous);
        for (const [id, kept] of conversations)
            if (Date.now() - kept.at > LOCAL_CONVERSATION_KEPT_MS)
                conversations.delete(id);
        const kept = session?.resume ? conversations.get(session.id) : undefined;
        const fresh = (): ChatMessage[] => {
            if (session?.resume) {
                if (conversation)
                    conversations.delete(conversation);
                conversation = session.restart();
            }
            return firstMessages(request);
        };
        let resumed = !!(session?.resume && kept);
        messages = resumed && kept ? [...kept.messages, { role: "user", content: (session as {
                    message: string;
                }).message }] : fresh();
        while (steps < settings.maxSteps) {
            if (request.stop.aborted)
                return stopped();
            steps += 1;
            let reply: ChatReply;
            const lastSent = messages[messages.length - 1];
            const planted: ChatMessage[] = lastSent?.role === "tool" && lastSent.content.startsWith(REST_TEXT) && !lastSent.content.startsWith(REST_SNAP_TEXT)
                ? [...messages, { role: "assistant", content: "", reasoning_content: PLANTED_THOUGHT }] : messages;
            try {
                reply = await completeWithRetry(ask, planted, tools, request.stop);
            }
            catch (error) {
                if (error instanceof LocalRefused && error.full && steps > 1) {
                    context.full = true;
                    return stopped();
                }
                if (!resumed || steps > 1 || request.stop.aborted)
                    throw error;
                resumed = false;
                request.trace("The day's conversation would not go on. Starting it again.");
                messages = fresh();
                reply = await completeWithRetry(ask, messages, tools, request.stop);
            }
            const size = reply.usage?.prompt_tokens ?? 0;
            if (size > 0) {
                if (context.first === 0)
                    context.first = size;
                context.peak = Math.max(context.peak, size + (reply.usage?.completion_tokens ?? 0));
                request.onContext?.(size);
            }
            totals.prompt += reply.usage?.prompt_tokens ?? 0;
            totals.cached += reply.usage?.prompt_tokens_details?.cached_tokens ?? reply.usage?.cached_tokens ?? 0;
            totals.completion += reply.usage?.completion_tokens ?? 0;
            const written = (reply.message.tool_calls ?? []).length === 0 ? writtenCalls(reply.message.content ?? "", request.tools.names) : null;
            if (written) {
                reply.message.tool_calls = written.map((call, index) => ({ id: `written-${steps}-${index}`, type: "function" as const, function: { name: call.name, arguments: JSON.stringify(call.args) } }));
                reply.message.content = "";
            }
            messages.push(assistantMessage(reply));
            const calls = reply.message.tool_calls ?? [];
            if (calls.length === 0) {
                const words = (reply.message.content ?? "").trim();
                const nudge = closing === null ? request.beforeFinish?.() ?? null : null;
                const id = `kit-done-${steps}`;
                const last = messages[messages.length - 1] as Extract<ChatMessage, {
                    role: "assistant";
                }>;
                last.tool_calls = [{ id, type: "function", function: { name: "done", arguments: "{}" } }];
                messages.push({ role: "tool", tool_call_id: id, content: nudge ?? DONE_ANSWER });
                if (!nudge)
                    return { ended: "finished", finalText: words || (closing ?? "") };
                closing = words;
                continue;
            }
            for (const call of calls) {
                if (request.stop.aborted)
                    return stopped();
                const name = call.function?.name ?? "";
                const args = parseArguments(call.function?.arguments ?? "");
                request.trace(`${name}${args && Object.keys(args).length > 0 ? ` ${short(args, 120)}` : ""}`);
                let content: string;
                if (!request.tools.names.includes(name)) {
                    content = `There is no "${name}" here. What you can do: ${tools.map((tool) => tool.function.name).join(", ")}.`;
                }
                else if (!args) {
                    content = `That didn't go through: the details for ${name} weren't readable JSON. Try again.`;
                }
                else {
                    const result = await client.callTool({ name, arguments: args }, undefined, { signal: request.stop, timeout: NO_TOOL_CLOCK_MS });
                    content = resultContent(result as {
                        content?: unknown;
                    });
                }
                messages.push({ role: "tool", tool_call_id: call.id, content });
            }
        }
        return stopped();
    }
    catch (error) {
        if (request.stop.aborted)
            return stopped();
        return { ended: "failed", finalText: "", problem: describeError(error) };
    }
    finally {
        request.trace(usageLine(steps, totals, Date.now() - startedAt));
        if (process.env.CHUNGUS_LOCAL_USAGE)
            process.stderr.write(`${usageLine(steps, totals, Date.now() - startedAt)}\n`);
        if (conversation && messages.length > 0)
            conversations.set(conversation, { messages: closeToolCalls(messages), at: Date.now() });
        await client.close().catch(() => undefined);
    }
}
