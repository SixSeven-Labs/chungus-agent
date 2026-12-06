import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { DEFAULT_GPT_EFFORT, DEFAULT_GPT_MODEL, NO_TOOL_CLOCK_MS } from "../tuning.js";
import type { Harness, TurnOutcome, TurnRequest } from "./harness.js";
import { parseArguments, resultContent } from "./local.js";
const CHATGPT_BASE_URL = "https://chatgpt.com/backend-api/codex";
const API_BASE_URL = "https://api.openai.com/v1";
export function authFile(env: NodeJS.ProcessEnv = process.env): string {
    return join(env.CODEX_HOME?.trim() || join(homedir(), ".codex"), "auth.json");
}
export interface GptLogin {
    kind: "chatgpt" | "apikey" | "plan";
    baseUrl: string;
    headers: Record<string, string>;
    source: string;
}
const NO_LOGIN = `No Codex sign-in was found. Install Codex (https://developers.openai.com/codex) and run "codex login" to sign in with your ChatGPT plan, then start the agent again.`;
const EXPIRED = `Your Codex sign-in has run out: open Codex once to sign in again, then start the agent again.`;
export function tokenExpiry(token: string): number | null {
    try {
        const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as {
            exp?: unknown;
        };
        return typeof payload.exp === "number" ? payload.exp * 1000 : null;
    }
    catch {
        return null;
    }
}
export function loginFromAuth(text: string, source: string, baseUrlOverride: string | undefined, now = Date.now()): GptLogin | {
    problem: string;
} {
    let auth: {
        OPENAI_API_KEY?: unknown;
        tokens?: {
            access_token?: unknown;
            account_id?: unknown;
        } | null;
    };
    try {
        auth = JSON.parse(text);
    }
    catch {
        return { problem: `Codex's sign-in file (${source}) couldn't be read. Run "codex login" to sign in again, then start the agent again.` };
    }
    const token = auth.tokens?.access_token;
    if (typeof token === "string" && token) {
        const expiry = tokenExpiry(token);
        if (expiry !== null && expiry <= now + 60000)
            return { problem: EXPIRED };
        const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
        if (typeof auth.tokens?.account_id === "string" && auth.tokens.account_id)
            headers["chatgpt-account-id"] = auth.tokens.account_id;
        return { kind: "chatgpt", baseUrl: baseUrlOverride ?? CHATGPT_BASE_URL, headers, source };
    }
    if (typeof auth.OPENAI_API_KEY === "string" && auth.OPENAI_API_KEY.trim()) {
        return { kind: "apikey", baseUrl: baseUrlOverride ?? API_BASE_URL, headers: { Authorization: `Bearer ${auth.OPENAI_API_KEY.trim()}` }, source };
    }
    return { problem: NO_LOGIN };
}
export function planLogin(accessToken: string): GptLogin {
    return { kind: "plan", baseUrl: API_BASE_URL, headers: { Authorization: `Bearer ${accessToken}` }, source: "the parent's ChatGPT plan" };
}
export const OWN_PLAN_PROBLEM = "This agent thinks on its parent's own ChatGPT plan, and the parent has connected none. No turn until the parent presses Continue with ChatGPT on the site.";
export type PlanState = "ok" | "limit" | "signin";
export interface PlanSource {
    login(): Promise<{
        accessToken: string;
    } | "own" | null>;
    told(state: PlanState): void;
    effort?: string;
}
export function errorCodeOf(body: string): string {
    try {
        const code = (JSON.parse(body) as {
            error?: {
                code?: unknown;
            };
        } | null)?.error?.code;
        return typeof code === "string" ? code : "";
    }
    catch {
        return "";
    }
}
export function planProblem(status: number, body: string): {
    state: PlanState | null;
    problem: string;
    retry: boolean;
} {
    const code = errorCodeOf(body);
    if (status === 429 || code === "subscription_sharing_usage_limit_exceeded")
        return { state: "limit", problem: `The parent's ChatGPT plan hit its limit (HTTP ${status}${code ? `, ${code}` : ""}). The agent thinks again when the plan refills.`, retry: false };
    if (status === 401 || code === "subscription_sharing_invalid_user")
        return { state: "signin", problem: `OpenAI refused the parent's ChatGPT sign-in (HTTP ${status}${code ? `, ${code}` : ""}). A new token is tried on the next turn.`, retry: false };
    if (status === 403)
        return { state: null, problem: `OpenAI won't run this on the parent's ChatGPT plan (HTTP 403${code ? `, ${code}` : ""}: ${short(body)}).`, retry: false };
    if (status === 400)
        return { state: null, problem: `OpenAI didn't take the request on the parent's ChatGPT plan (HTTP 400${code ? `, ${code}` : ""}: ${short(body)}).`, retry: false };
    return { state: null, problem: `OpenAI couldn't run the turn on the parent's ChatGPT plan (HTTP ${status}${code ? `, ${code}` : ""}). Trying again.`, retry: status >= 500 };
}
export async function findLogin(env: NodeJS.ProcessEnv = process.env): Promise<GptLogin | {
    problem: string;
}> {
    const file = authFile(env);
    let text: string;
    try {
        text = await readFile(file, "utf8");
    }
    catch {
        return { problem: NO_LOGIN };
    }
    return loginFromAuth(text, file, env.CHUNGUS_GPT_BASE_URL?.trim().replace(/\/+$/, "") || undefined);
}
export const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
export function gptSettings(env: NodeJS.ProcessEnv = process.env): {
    effort: string;
    problem?: string;
} {
    const effort = env.CHUNGUS_GPT_EFFORT?.trim().toLowerCase() || DEFAULT_GPT_EFFORT;
    if (!(EFFORTS as readonly string[]).includes(effort)) {
        return { effort: DEFAULT_GPT_EFFORT, problem: `CHUNGUS_GPT_EFFORT is "${effort}"; it can be ${EFFORTS.slice(0, -1).join(", ")} or max. Fix it and start the agent again.` };
    }
    return { effort };
}
export interface FunctionTool {
    type: "function";
    name: string;
    description: string;
    parameters: unknown;
    strict: false;
}
export type Item = Record<string, unknown> & {
    type: string;
};
export interface Usage {
    input_tokens?: number;
    input_tokens_details?: {
        cached_tokens?: number;
    };
    output_tokens?: number;
    output_tokens_details?: {
        reasoning_tokens?: number;
    };
}
export interface Reply {
    output: Item[];
    usage?: Usage;
}
export interface PlanUse {
    fiveHour?: number;
    week?: number;
}
export function firstInput(request: TurnRequest): Item[] {
    const pieces = request.prompt.turnPieces?.length ? request.prompt.turnPieces : [request.prompt.turn];
    if (pieces.length === 1)
        return [{ type: "message", role: "user", content: [{ type: "input_text", text: pieces[0] as string }] }];
    return pieces.map((text, index) => ({ type: "message", role: index === pieces.length - 1 ? "developer" : "user", content: [{ type: "input_text", text }] }));
}
export function functionTools(listed: ReadonlyArray<{
    name: string;
    description?: string;
    inputSchema: unknown;
}>, allowed: readonly string[]): FunctionTool[] {
    return listed
        .filter((tool) => allowed.includes(tool.name))
        .map((tool) => ({ type: "function", name: tool.name, description: tool.description ?? "", parameters: tool.inputSchema, strict: false }));
}
export function cacheKeyOf(instructions: string): string {
    const hex = createHash("sha256").update(instructions).digest("hex");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
export function requestBody(model: string, effort: string, instructions: string, input: Item[], tools: FunctionTool[]): Record<string, unknown> {
    return {
        model,
        instructions,
        prompt_cache_key: cacheKeyOf(instructions),
        input,
        tools,
        tool_choice: "auto",
        parallel_tool_calls: false,
        reasoning: { effort, summary: "auto" },
        store: false,
        include: ["reasoning.encrypted_content"],
        stream: true,
    };
}
export function thinkingOf(output: Item[]): string[] {
    const parts: string[] = [];
    for (const item of output) {
        if (item.type !== "reasoning" || !Array.isArray(item.summary))
            continue;
        for (const part of item.summary as Array<{
            text?: unknown;
        } | null>) {
            const text = typeof part?.text === "string" ? part.text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim() : "";
            if (text)
                parts.push(text);
        }
    }
    return parts;
}
export function echoItem(item: Item): Item {
    const { id: _id, status: _status, ...rest } = item;
    return rest as Item;
}
export function readStream(text: string): Reply | {
    failed: string;
    code?: string;
} {
    const done: Item[] = [];
    let completed: {
        output?: Item[];
        usage?: Usage;
    } | null = null;
    for (const block of text.split(/\r?\n\r?\n/)) {
        const data = block.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
        if (!data || data === "[DONE]")
            continue;
        let event: {
            type?: string;
            item?: Item;
            response?: {
                output?: Item[];
                usage?: Usage;
                error?: {
                    message?: string;
                    code?: string;
                } | null;
            };
            message?: string;
            error?: {
                message?: string;
            };
        };
        try {
            event = JSON.parse(data);
        }
        catch {
            continue;
        }
        if (event.type === "response.output_item.done" && event.item)
            done.push(event.item);
        else if (event.type === "response.completed" || event.type === "response.incomplete")
            completed = event.response ?? {};
        else if (event.type === "response.failed")
            return { failed: event.response?.error?.message ?? "the reply failed", code: event.response?.error?.code };
        else if (event.type === "error")
            return { failed: event.message ?? event.error?.message ?? "the reply failed" };
    }
    if (!completed)
        return { failed: "the reply ended before it was complete" };
    return { output: completed.output?.length ? completed.output : done, usage: completed.usage };
}
export function replyText(output: Item[]): string {
    return output
        .filter((item) => item.type === "message")
        .flatMap((item) => Array.isArray(item.content) ? item.content as Array<{
        type?: string;
        text?: unknown;
    }> : [])
        .filter((part) => part.type === "output_text" && typeof part.text === "string")
        .map((part) => part.text as string)
        .join("")
        .trim();
}
export function planUse(headers: Headers): PlanUse {
    const read = (name: string) => {
        const value = Number(headers.get(name));
        return headers.get(name) !== null && Number.isFinite(value) ? value : undefined;
    };
    return { fiveHour: read("x-codex-primary-used-percent"), week: read("x-codex-secondary-used-percent") };
}
function minutesUntilRefill(headers: Headers): number | null {
    const use = planUse(headers);
    const name = (use.week ?? 0) >= 100 ? "x-codex-secondary-reset-after-seconds" : "x-codex-primary-reset-after-seconds";
    const seconds = Number(headers.get(name));
    return headers.get(name) !== null && Number.isFinite(seconds) ? Math.max(1, Math.ceil(seconds / 60)) : null;
}
export function problemForStatus(status: number, detail: string, refillMinutes: number | null = null): string {
    if (status === 401 || status === 403)
        return `OpenAI refused the Codex sign-in (HTTP ${status}): open Codex once to sign in again, then start the agent again.`;
    if (status === 429)
        return `Your ChatGPT plan's Codex usage limit is reached (HTTP 429)${refillMinutes ? `; it refills in about ${refillMinutes} minutes` : ""}. Start the agent again once it has refilled.`;
    if ((status === 400 || status === 404) && /model/i.test(detail))
        return `OpenAI doesn't take that model here (HTTP ${status}: ${short(detail)}). Start the agent with --model ${DEFAULT_GPT_MODEL} or leave --model out.`;
    return `OpenAI couldn't run the turn (HTTP ${status}: ${short(detail)}). Try again in a minute; if it keeps happening, check that "codex" itself still works.`;
}
function short(value: unknown, max = 200): string {
    const text = typeof value === "string" ? value : JSON.stringify(value) ?? "";
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
class GptRefused extends Error {
    constructor(readonly problem: string, readonly retry: boolean) {
        super(problem);
    }
}
interface Ask {
    login: GptLogin;
    told?: (state: PlanState) => void;
    model: string;
    effort: string;
    instructions: string;
}
async function respond(ask: Ask, input: Item[], tools: FunctionTool[], stop: AbortSignal, plan: PlanUse): Promise<Reply> {
    const response = await fetch(`${ask.login.baseUrl}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream", ...ask.login.headers, ...(ask.login.kind === "chatgpt" || ask.login.kind === "plan" ? { session_id: cacheKeyOf(ask.instructions) } : {}) },
        body: JSON.stringify(requestBody(ask.model, ask.effort, ask.instructions, input, tools)),
        signal: stop,
    });
    Object.assign(plan, Object.fromEntries(Object.entries(planUse(response.headers)).filter(([, value]) => value !== undefined)));
    const text = await response.text();
    if (!response.ok && ask.login.kind === "plan") {
        const refused = planProblem(response.status, text);
        if (refused.state)
            ask.told?.(refused.state);
        throw new GptRefused(refused.problem, refused.retry);
    }
    if (!response.ok)
        throw new GptRefused(problemForStatus(response.status, text, minutesUntilRefill(response.headers)), response.status >= 500);
    const reply = readStream(text);
    if ("failed" in reply) {
        const limit = ask.login.kind === "plan" && reply.code === "subscription_sharing_usage_limit_exceeded";
        if (limit)
            ask.told?.("limit");
        throw new GptRefused(limit ? planProblem(429, "").problem : `OpenAI couldn't finish the reply (${short(reply.failed)}). Try again in a minute.`, !limit);
    }
    if (ask.login.kind === "plan")
        ask.told?.("ok");
    return reply;
}
async function respondWithRetry(ask: Ask, input: Item[], tools: FunctionTool[], stop: AbortSignal, plan: PlanUse): Promise<Reply> {
    try {
        return await respond(ask, input, tools, stop, plan);
    }
    catch (error) {
        if (stop.aborted || (error instanceof GptRefused && !error.retry))
            throw error;
        await new Promise((resolve) => setTimeout(resolve, 2000));
        if (stop.aborted)
            throw error;
        return respond(ask, input, tools, stop, plan);
    }
}
function describeError(error: unknown): string {
    if (error instanceof GptRefused)
        return error.problem;
    const cause = (error as {
        cause?: {
            code?: string;
        };
    })?.cause?.code;
    return `OpenAI couldn't be reached (${cause ?? (error instanceof Error ? error.message : String(error))}). Check your connection and try again.`;
}
export function usageLine(model: string, steps: number, totals: {
    input: number;
    cached: number;
    output: number;
    reasoning: number;
}, ms: number, plan: PlanUse): string {
    const used = [plan.fiveHour !== undefined ? `5-hour ${plan.fiveHour}%` : "", plan.week !== undefined ? `week ${plan.week}%` : ""].filter(Boolean).join(", ");
    return `gpt ${model}: ${steps} request${steps === 1 ? "" : "s"}, ${totals.input} tokens in (${totals.cached} cached, ${totals.input - totals.cached} not), ${totals.output} out (${totals.reasoning} reasoning), ${(ms / 1000).toFixed(1)} s${used ? `; plan used: ${used}` : ""}`;
}
export interface Allowance extends PlanUse {
    limitReached: boolean;
    refillMinutes: number | null;
}
export function readAllowance(body: unknown): Allowance | null {
    const limit = (body as {
        rate_limit?: Record<string, unknown>;
    } | null)?.rate_limit;
    if (!limit || typeof limit !== "object")
        return null;
    const window = (name: string) => limit[name] as {
        used_percent?: unknown;
        reset_after_seconds?: unknown;
    } | undefined;
    const percent = (name: string) => typeof window(name)?.used_percent === "number" ? window(name)?.used_percent as number : undefined;
    const fiveHour = percent("primary_window");
    const week = percent("secondary_window");
    const limitReached = limit.limit_reached === true || limit.allowed === false;
    const spent = (week ?? 0) >= 100 ? "secondary_window" : "primary_window";
    const seconds = window(spent)?.reset_after_seconds;
    return { fiveHour, week, limitReached, refillMinutes: typeof seconds === "number" ? Math.max(1, Math.ceil(seconds / 60)) : null };
}
export function allowanceLine(allowance: PlanUse): string {
    return `gpt: ChatGPT plan used: 5-hour ${allowance.fiveHour ?? "?"}%, week ${allowance.week ?? "?"}%`;
}
export async function fetchAllowance(login: GptLogin): Promise<Allowance | {
    problem: string;
} | null> {
    if (login.kind !== "chatgpt")
        return null;
    try {
        const response = await fetch(`${login.baseUrl}/usage`, { headers: { Accept: "application/json", ...login.headers }, signal: AbortSignal.timeout(10000) });
        if (response.status === 401 || response.status === 403)
            return { problem: problemForStatus(response.status, "") };
        if (!response.ok)
            return null;
        const allowance = readAllowance(await response.json());
        if (allowance?.limitReached)
            return { problem: problemForStatus(429, "", allowance.refillMinutes) };
        return allowance;
    }
    catch {
        return null;
    }
}
const conversations = new Map<string, {
    input: Item[];
    at: number;
    on: string;
}>();
export const CONVERSATION_MAX_CHARS = 600000;
const CONVERSATION_KEPT_MS = 2 * 3600000;
export function closeCalls(input: Item[]): Item[] {
    const answered = new Set(input.filter((item) => item.type === "function_call_output").map((item) => item.call_id));
    const closed: Item[] = [];
    for (const item of input) {
        closed.push(item);
        if (item.type === "function_call" && !answered.has(item.call_id))
            closed.push({ type: "function_call_output", call_id: item.call_id, output: "Done." });
    }
    return closed;
}
export function gptHarnessOn(plan?: PlanSource): Harness {
    return {
        name: "gpt",
        sessions: true,
        async check(): Promise<string | null> {
            const settings = gptSettings();
            if (settings.problem)
                return settings.problem;
            const login = await findLogin();
            if ("problem" in login)
                return login.problem;
            const allowance = await fetchAllowance(login);
            if (allowance && "problem" in allowance)
                return allowance.problem;
            if (allowance)
                process.stderr.write(`${allowanceLine(allowance)}\n`);
            return null;
        },
        async runTurn(request: TurnRequest): Promise<TurnOutcome> {
            const startedAt = Date.now();
            const settings = gptSettings();
            if (settings.problem)
                return { ended: "failed", finalText: "", problem: settings.problem };
            const theirs = plan ? await plan.login().catch(() => null) : null;
            if (theirs === "own")
                return { ended: "failed", finalText: "", problem: OWN_PLAN_PROBLEM };
            const login = theirs ? planLogin(theirs.accessToken) : await findLogin();
            if ("problem" in login)
                return { ended: "failed", finalText: "", problem: login.problem };
            const model = (theirs ? undefined : process.env.CHUNGUS_GPT_CODEX_MODEL?.trim() || undefined) ?? request.model ?? DEFAULT_GPT_MODEL;
            const on = `${login.kind} ${model}`;
            const ask: Ask = { login, told: theirs ? (state) => plan?.told(state) : undefined, model, effort: request.effort ?? plan?.effort ?? settings.effort, instructions: request.prompt.system };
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
            const totals = { input: 0, cached: 0, output: 0, reasoning: 0 };
            const perRequest: string[] = [];
            const used: PlanUse = {};
            let steps = 0;
            const session = request.session;
            let conversation = session?.id;
            let input: Item[] = [];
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
                const tools = functionTools(listed.tools, request.tools.names);
                if (tools.length === 0)
                    return { ended: "failed", finalText: "", problem: `The agent's tools started but listed none of ${request.tools.names.join(", ")}. Update chungus-agent.` };
                if (session?.previous)
                    conversations.delete(session.previous);
                for (const [id, kept] of conversations)
                    if (Date.now() - kept.at > CONVERSATION_KEPT_MS)
                        conversations.delete(id);
                const kept = session?.resume ? conversations.get(session.id) : undefined;
                if (session?.resume && kept && kept.on === on && JSON.stringify(kept.input).length < CONVERSATION_MAX_CHARS) {
                    input = [...kept.input, { type: "message", role: "developer", content: [{ type: "input_text", text: session.message }] }];
                }
                else {
                    if (session?.resume) {
                        if (conversation)
                            conversations.delete(conversation);
                        conversation = session.restart();
                    }
                    input = firstInput(request);
                }
                for (;;) {
                    if (request.stop.aborted)
                        return stopped();
                    steps += 1;
                    const reply = await respondWithRetry(ask, input, tools, request.stop, used);
                    totals.input += reply.usage?.input_tokens ?? 0;
                    totals.cached += reply.usage?.input_tokens_details?.cached_tokens ?? 0;
                    perRequest.push(`${reply.usage?.input_tokens_details?.cached_tokens ?? 0}/${reply.usage?.input_tokens ?? 0}`);
                    totals.output += reply.usage?.output_tokens ?? 0;
                    totals.reasoning += reply.usage?.output_tokens_details?.reasoning_tokens ?? 0;
                    input.push(...reply.output.map(echoItem));
                    for (const thought of thinkingOf(reply.output)) {
                        const thinks = `gpt thinks: ${thought}`;
                        request.trace(thinks);
                        if (process.env.CHUNGUS_GPT_USAGE)
                            process.stderr.write(`${thinks}\n`);
                    }
                    const calls = reply.output.filter((item) => item.type === "function_call");
                    if (calls.length === 0) {
                        const words = replyText(reply.output);
                        const nudge = closing === null ? request.beforeFinish?.() ?? null : null;
                        if (!nudge)
                            return { ended: "finished", finalText: words || (closing ?? "") };
                        closing = words;
                        input.push({ type: "message", role: "user", content: [{ type: "input_text", text: nudge }] });
                        continue;
                    }
                    for (const call of calls) {
                        if (request.stop.aborted)
                            return stopped();
                        const name = typeof call.name === "string" ? call.name : "";
                        const args = parseArguments(typeof call.arguments === "string" ? call.arguments : "");
                        request.trace(`${name}${args && Object.keys(args).length > 0 ? ` ${short(args, 120)}` : ""}`);
                        let output: string;
                        if (!request.tools.names.includes(name)) {
                            output = `There is no "${name}" here. What you can do: ${tools.map((tool) => tool.name).join(", ")}.`;
                        }
                        else if (!args) {
                            output = `That didn't go through: the details for ${name} weren't readable JSON. Try again.`;
                        }
                        else {
                            const result = await client.callTool({ name, arguments: args }, undefined, { signal: request.stop, timeout: NO_TOOL_CLOCK_MS });
                            output = resultContent(result as {
                                content?: unknown;
                            });
                        }
                        input.push({ type: "function_call_output", call_id: call.call_id, output });
                    }
                }
            }
            catch (error) {
                if (request.stop.aborted)
                    return stopped();
                return { ended: "failed", finalText: "", problem: describeError(error) };
            }
            finally {
                const line = `${usageLine(model, steps, totals, Date.now() - startedAt, used)}${theirs ? `; on the parent's ChatGPT plan; cached/in per request: ${perRequest.join(" ")}` : ""}`;
                request.trace(line);
                if (process.env.CHUNGUS_GPT_USAGE)
                    process.stderr.write(`${line}\n`);
                if (conversation && input.length > 0)
                    conversations.set(conversation, { input: closeCalls(input), at: Date.now(), on });
                await client.close().catch(() => undefined);
            }
        },
    };
}
export const gptHarness: Harness = gptHarnessOn();
