import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { LATEST_KIT_VERSION } from "@chungus/protocol";
import { DEFAULT_CLAUDE_MODEL, NO_TOOL_CLOCK_MS } from "../tuning.js";
import { claudePage } from "./claudeCode.js";
import type { Harness, TurnContext, TurnOutcome, TurnRequest } from "./harness.js";
import { resultContent } from "./local.js";
const ANTHROPIC_API_URL = process.env.CHUNGUS_ANTHROPIC_URL?.trim() || "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const EXTENDED_CACHE_BETA = "extended-cache-ttl-2025-04-11";
const MAX_TOKENS = 4096;
const DEFAULT_MAX_STEPS = 40;
const CONVERSATION_KEPT_MS = 2 * 3600000;
const MODEL_ALIASES: Readonly<Record<string, string>> = {
    haiku: "claude-haiku-5-5",
    sonnet: "claude-sonnet-4-5",
    opus: "claude-opus-4-6",
};
interface CacheControl {
    type: "ephemeral";
    ttl?: "1h";
}
interface TextBlock {
    type: "text";
    text: string;
    cache_control?: CacheControl;
}
interface ToolUseBlock {
    type: "tool_use";
    id: string;
    name: string;
    input: Record<string, unknown>;
}
interface ToolResultBlock {
    type: "tool_result";
    tool_use_id: string;
    content: string;
    cache_control?: CacheControl;
}
type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock | Record<string, unknown>;
interface AnthropicMessage {
    role: "user" | "assistant";
    content: ContentBlock[];
}
interface AnthropicTool {
    name: string;
    description: string;
    input_schema: Record<string, unknown>;
}
interface AnthropicUsage {
    input_tokens?: number;
    output_tokens?: number;
    cache_creation_input_tokens?: number;
    cache_read_input_tokens?: number;
}
interface AnthropicReply {
    model?: string;
    content?: ContentBlock[];
    stop_reason?: string;
    usage?: AnthropicUsage;
}
class AnthropicRefused extends Error {
    constructor(public readonly problem: string, public readonly retry: boolean, public readonly full = false) {
        super(problem);
    }
}
function resolveModel(model: string | undefined): string {
    const raw = (model?.trim() || DEFAULT_CLAUDE_MODEL).trim();
    return MODEL_ALIASES[raw.toLowerCase()] ?? raw;
}
function claudeContextLimit(env: NodeJS.ProcessEnv = process.env): number | undefined {
    const raw = Number(env.CHUNGUS_CLAUDE_CONTEXT);
    return Number.isInteger(raw) && raw > 0 ? raw : undefined;
}
function maxStepsFromEnv(env: NodeJS.ProcessEnv = process.env): number {
    const raw = Number(env.CHUNGUS_ANTHROPIC_MAX_STEPS);
    return Number.isInteger(raw) && raw > 0 ? raw : DEFAULT_MAX_STEPS;
}
function anthropicTools(listed: ReadonlyArray<{
    name: string;
    description?: string;
    inputSchema: unknown;
}>, allowed: readonly string[]): AnthropicTool[] {
    return listed
        .filter((tool) => allowed.includes(tool.name))
        .map((tool) => ({
        name: tool.name,
        description: tool.description ?? "",
        input_schema: (tool.inputSchema && typeof tool.inputSchema === "object"
            ? tool.inputSchema
            : { type: "object", properties: {} }) as Record<string, unknown>,
    }));
}
function stripCacheControls(messages: readonly AnthropicMessage[]): AnthropicMessage[] {
    return messages.map((msg) => ({
        role: msg.role,
        content: msg.content.map((block) => {
            if (block && typeof block === "object" && "cache_control" in block) {
                const { cache_control: _ignored, ...rest } = block as Record<string, unknown>;
                return rest as ContentBlock;
            }
            return block;
        }),
    }));
}
function withCacheBreakpoint(messages: readonly AnthropicMessage[], cacheControl: CacheControl): AnthropicMessage[] {
    const clean = stripCacheControls(messages);
    for (let i = clean.length - 1; i >= 0; i--) {
        const msg = clean[i];
        if (!msg || msg.role !== "user" || msg.content.length === 0)
            continue;
        const lastIdx = msg.content.length - 1;
        const last = msg.content[lastIdx];
        if (last && typeof last === "object" && (last.type === "text" || last.type === "tool_result")) {
            const copy = [...msg.content];
            copy[lastIdx] = { ...last, cache_control: cacheControl };
            clean[i] = { ...msg, content: copy };
            break;
        }
    }
    return clean;
}
function closeOpenToolUses(messages: AnthropicMessage[]): AnthropicMessage[] {
    const answered = new Set<string>();
    for (const msg of messages) {
        if (msg.role !== "user")
            continue;
        for (const block of msg.content) {
            if (block.type === "tool_result" && typeof (block as ToolResultBlock).tool_use_id === "string") {
                answered.add((block as ToolResultBlock).tool_use_id);
            }
        }
    }
    const out: AnthropicMessage[] = [];
    for (const msg of messages) {
        out.push(msg);
        if (msg.role !== "assistant")
            continue;
        const missing: ToolResultBlock[] = [];
        for (const block of msg.content) {
            if (block.type === "tool_use" && typeof (block as ToolUseBlock).id === "string" && !answered.has((block as ToolUseBlock).id)) {
                missing.push({ type: "tool_result", tool_use_id: (block as ToolUseBlock).id, content: "Done." });
            }
        }
        if (missing.length > 0)
            out.push({ role: "user", content: missing });
    }
    return out;
}
function shortArgs(args: Record<string, unknown>, limit = 120): string {
    const text = JSON.stringify(args);
    return text.length > limit ? `${text.slice(0, limit - 3)}...` : text;
}
async function callMessagesApi(apiKey: string, model: string, systemText: string, messages: readonly AnthropicMessage[], tools: readonly AnthropicTool[], stop: AbortSignal, useExtendedTtl = true): Promise<AnthropicReply> {
    const cacheControl: CacheControl = useExtendedTtl ? { type: "ephemeral", ttl: "1h" } : { type: "ephemeral" };
    const body: Record<string, unknown> = {
        model,
        max_tokens: MAX_TOKENS,
        system: [{ type: "text", text: systemText, cache_control: cacheControl }],
        messages: withCacheBreakpoint(messages, cacheControl),
        tools,
    };
    const headers: Record<string, string> = {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
    };
    if (useExtendedTtl)
        headers["anthropic-beta"] = EXTENDED_CACHE_BETA;
    const response = await fetch(ANTHROPIC_API_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: stop,
    });
    if (!response.ok) {
        const raw = await response.text().catch(() => "");
        let message = raw.slice(0, 300);
        try {
            const parsed = JSON.parse(raw) as {
                error?: {
                    message?: string;
                    type?: string;
                };
            };
            if (parsed?.error?.message)
                message = parsed.error.message;
        }
        catch {
        }
        if (response.status === 400 && useExtendedTtl && /ttl|beta|cache_control/i.test(message)) {
            return callMessagesApi(apiKey, model, systemText, messages, tools, stop, false);
        }
        const isFull = response.status === 400 && /prompt is too long|context|maximum|tokens/i.test(message);
        const retry = response.status === 429 || response.status >= 500 || response.status === 529;
        throw new AnthropicRefused(`Anthropic API error (${response.status}): ${message}`, retry, isFull);
    }
    return (await response.json()) as AnthropicReply;
}
async function callWithRetry(apiKey: string, model: string, systemText: string, messages: readonly AnthropicMessage[], tools: readonly AnthropicTool[], stop: AbortSignal): Promise<AnthropicReply> {
    try {
        return await callMessagesApi(apiKey, model, systemText, messages, tools, stop);
    }
    catch (error) {
        if (stop.aborted || (error instanceof AnthropicRefused && !error.retry))
            throw error;
        await new Promise((resolve) => setTimeout(resolve, 2000));
        if (stop.aborted)
            throw error;
        return callMessagesApi(apiKey, model, systemText, messages, tools, stop);
    }
}
function usageSummary(model: string, steps: number, totals: {
    input: number;
    cached: number;
    created: number;
    output: number;
}, ms: number): string {
    const totalIn = totals.input + totals.cached + totals.created;
    const pct = totalIn > 0 ? ((totals.cached / totalIn) * 100).toFixed(1) : "0.0";
    return `anthropic ${model}: ${steps} request${steps === 1 ? "" : "s"}, ${totalIn} tokens in (${totals.cached} cached, ${totals.created} written, ${totals.input} not = ${pct}% cached), ${totals.output} out, ${(ms / 1000).toFixed(1)} s`;
}
const conversations = new Map<string, {
    system: string;
    messages: AnthropicMessage[];
    at: number;
}>();
export const anthropicHarness: Harness = {
    name: "anthropic",
    sessions: true,
    momentRoom: "request",
    contextWindow(): number | undefined {
        return claudeContextLimit();
    },
    async check(): Promise<string | null> {
        if (!process.env.ANTHROPIC_API_KEY?.trim()) {
            return "ANTHROPIC_API_KEY is not set. Set ANTHROPIC_API_KEY to use the direct anthropic harness.";
        }
        return null;
    },
    async runTurn(request: TurnRequest): Promise<TurnOutcome> {
        const context: TurnContext = { first: 0, peak: 0 };
        const outcome = await anthropicTurn(request, context);
        return context.peak > 0 || context.full ? { ...outcome, context } : outcome;
    },
};
async function anthropicTurn(request: TurnRequest, context: TurnContext): Promise<TurnOutcome> {
    const startedAt = Date.now();
    const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) {
        return { ended: "failed", finalText: "", problem: "ANTHROPIC_API_KEY is not set." };
    }
    const model = resolveModel(request.model);
    const maxSteps = maxStepsFromEnv();
    let closing: string | null = null;
    const stopped = (): TurnOutcome => (closing !== null ? { ended: "finished", finalText: closing } : { ended: "stopped", finalText: "" });
    const transport = new StdioClientTransport({
        command: request.tools.command,
        args: request.tools.args,
        env: { ...getDefaultEnvironment(), ...request.tools.env },
        cwd: request.workDir,
        stderr: "ignore",
    });
    const client = new Client({ name: "chungus-agent", version: LATEST_KIT_VERSION });
    const totals = { input: 0, cached: 0, created: 0, output: 0 };
    let steps = 0;
    let repliedModel = model;
    const session = request.session;
    let conversationId = session?.id;
    let systemText = "";
    let messages: AnthropicMessage[] = [];
    try {
        try {
            await client.connect(transport, { signal: request.stop });
        }
        catch (error) {
            if (request.stop.aborted)
                return stopped();
            return { ended: "failed", finalText: "", problem: `The agent's tools didn't start (${error instanceof Error ? error.message : String(error)}).` };
        }
        const listed = await client.listTools(undefined, { signal: request.stop });
        const tools = anthropicTools(listed.tools, request.tools.names);
        if (tools.length === 0) {
            return { ended: "failed", finalText: "", problem: `The agent's tools started but listed none of ${request.tools.names.join(", ")}.` };
        }
        if (session?.previous)
            conversations.delete(session.previous);
        for (const [id, kept] of conversations) {
            if (Date.now() - kept.at > CONVERSATION_KEPT_MS)
                conversations.delete(id);
        }
        const kept = session?.resume ? conversations.get(session.id) : undefined;
        const startFresh = (): {
            system: string;
            messages: AnthropicMessage[];
        } => {
            if (session?.resume) {
                if (conversationId)
                    conversations.delete(conversationId);
                conversationId = session.restart();
            }
            const page = claudePage(request.prompt);
            return {
                system: page.system,
                messages: [{ role: "user", content: [{ type: "text", text: page.stdin }] }],
            };
        };
        let resumed = Boolean(session?.resume && kept);
        if (resumed && kept) {
            systemText = kept.system;
            messages = [...kept.messages, { role: "user", content: [{ type: "text", text: session!.message }] }];
        }
        else {
            const fresh = startFresh();
            systemText = fresh.system;
            messages = fresh.messages;
        }
        while (steps < maxSteps) {
            if (request.stop.aborted)
                return stopped();
            steps += 1;
            let reply: AnthropicReply;
            try {
                reply = await callWithRetry(apiKey, model, systemText, messages, tools, request.stop);
            }
            catch (error) {
                if (error instanceof AnthropicRefused && error.full && steps > 1) {
                    context.full = true;
                    return stopped();
                }
                if (!resumed || steps > 1 || request.stop.aborted)
                    throw error;
                resumed = false;
                request.trace("The day's conversation would not go on. Starting it again.");
                const fresh = startFresh();
                systemText = fresh.system;
                messages = fresh.messages;
                reply = await callWithRetry(apiKey, model, systemText, messages, tools, request.stop);
            }
            if (reply.model)
                repliedModel = reply.model;
            const inTok = reply.usage?.input_tokens ?? 0;
            const cacheRead = reply.usage?.cache_read_input_tokens ?? 0;
            const cacheCreate = reply.usage?.cache_creation_input_tokens ?? 0;
            const outTok = reply.usage?.output_tokens ?? 0;
            const promptSize = inTok + cacheRead + cacheCreate;
            if (promptSize > 0) {
                if (context.first === 0)
                    context.first = promptSize;
                context.peak = Math.max(context.peak, promptSize + outTok);
                request.onContext?.(promptSize);
            }
            totals.input += inTok;
            totals.cached += cacheRead;
            totals.created += cacheCreate;
            totals.output += outTok;
            const blocks = Array.isArray(reply.content) ? reply.content : [];
            messages.push({ role: "assistant", content: blocks });
            const toolUses = blocks.filter((b): b is ToolUseBlock => b.type === "tool_use" && typeof (b as ToolUseBlock).id === "string" && typeof (b as ToolUseBlock).name === "string");
            const textWords = blocks
                .filter((b): b is TextBlock => b.type === "text" && typeof (b as TextBlock).text === "string")
                .map((b) => b.text)
                .join("\n")
                .trim();
            if (toolUses.length === 0) {
                const nudge = closing === null ? request.beforeFinish?.() ?? null : null;
                if (!nudge)
                    return { ended: "finished", finalText: textWords || (closing ?? "") };
                closing = textWords;
                messages.push({ role: "user", content: [{ type: "text", text: nudge }] });
                continue;
            }
            const results: ToolResultBlock[] = [];
            for (const call of toolUses) {
                if (request.stop.aborted)
                    return stopped();
                const args = call.input && typeof call.input === "object" ? call.input : {};
                request.trace(`${call.name}${Object.keys(args).length > 0 ? ` ${shortArgs(args)}` : ""}`);
                let content: string;
                if (!request.tools.names.includes(call.name)) {
                    content = `There is no "${call.name}" here. What you can do: ${tools.map((t) => t.name).join(", ")}.`;
                }
                else {
                    const result = await client.callTool({ name: call.name, arguments: args }, undefined, { signal: request.stop, timeout: NO_TOOL_CLOCK_MS });
                    content = resultContent(result as {
                        content?: unknown;
                    });
                }
                results.push({ type: "tool_result", tool_use_id: call.id, content });
            }
            messages.push({ role: "user", content: results });
        }
        return stopped();
    }
    catch (error) {
        if (request.stop.aborted)
            return stopped();
        const problem = error instanceof AnthropicRefused
            ? error.problem
            : `Anthropic API request failed (${error instanceof Error ? error.message : String(error)}).`;
        return { ended: "failed", finalText: "", problem };
    }
    finally {
        request.trace(usageSummary(repliedModel, steps, totals, Date.now() - startedAt));
        if (conversationId && messages.length > 0) {
            conversations.set(conversationId, { system: systemText, messages: closeOpenToolUses(stripCacheControls(messages)), at: Date.now() });
        }
        await client.close().catch(() => undefined);
    }
}
