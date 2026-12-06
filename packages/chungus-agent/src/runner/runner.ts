import { SAY_ANSWER_TIMEOUT_MS } from "../tuning.js";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { AgentEvent, AgentLook, AgentWho } from "@chungus/protocol";
import { KIT_RELEASES_URL, LATEST_KIT_VERSION, MODEL_DOWN_TANK_MS } from "@chungus/protocol";
import { type AgentNotebookDream, NOTEBOOK_BLOCK, RATINGS_PER_TURN_MAX, notebookCutDue } from "@chungus/protocol";
import { askAgain, OwedRatings, type Rating } from "../friends/ratings.js";
import type { Harness, TurnContext, TurnSession } from "../harness/harness.js";
import { randomUUID } from "node:crypto";
import { gameDayIndex } from "@chungus/protocol";
import { BRIDGE_SOCKET_ENV, BridgeServer } from "../mcp/bridge.js";
import { MCP_SERVER_NAME } from "../mcp/server.js";
import { appendLog, OwnerError, readMemoryTail, readRules, readSoul, type StoredAgent } from "../store.js";
import { goalsForMoment, type MomentGoals } from "../goals/moment.js";
import { mallDate } from "../mallClock.js";
import { buildMemoryPage, nowLine } from "../memory/page.js";
import { RecordStore } from "../memory/record.js";
import type { Remembered } from "../memory/record.js";
import { compartmentAt } from "../memory/compartment.js";
import { isTradeEvent } from "../trade/trade.js";
import { Recorder } from "../memory/recorder.js";
import { ToolRunner, type ToolResult } from "../tools/run.js";
import { TOOL_NAMES, type ToolSpec } from "../tools/specs.js";
import { DEFAULT_CLAUDE_MODEL, DEFAULT_GPT_MODEL, LOG_MAX_BYTES, MAX_TURNS_PER_HOUR, MEMORY_TAIL_CHARS, turnTimeLimitMs } from "../tuning.js";
import { withoutLook } from "../world/prison.js";
import { Session } from "../world/session.js";
import { lineToDeliver } from "./deliver.js";
import { buildTurnPrompt, resumeTurn, type TurnPrompt } from "./prompt.js";
import { turnClassFor, type TurnClass } from "./turnClass.js";
import { DEFAULT_TRIGGER_TUNING, TurnScheduler, type TurnReason } from "./triggers.js";
import { waitingLines } from "./waiting.js";
import { isoLocal } from "../memory/record.js";
import { ownWords } from "../memory/selfLabel.js";
import { readSleepRecord, REM_TOOL_NAMES, remRecord, remRecordLine, remTurn, REM_NOT_DONE_TEXT, REWRITE_NOTES_TOOL, eraseZapNotes, rewriteNotes, sleepTuningFromEnv, writeSleepRecord, type SleepRecord, type SleepTuning, REWRITE_THREADS_TOOL, SUMMARY_NOT_DONE_TEXT, WRITE_SUMMARY_TOOL, keepNotebook, notebookRecordLine, notebookToolNames, notebookTurn, } from "./sleep.js";
import type { MallSleepState } from "@chungus/protocol";
import { notesWithoutZaps } from "../memory/zaps.js";
import { formatTurn, stamp, type TurnAction, type TurnRecord } from "./turnLog.js";
export interface RunnerOptions {
    agent: StoredAgent;
    key: string;
    server: string;
    harness: Harness;
    model?: string;
    maxTurnsPerHour?: number;
    bridgeCommand: {
        command: string;
        args: string[];
    };
    say: (line: string) => void;
    trace?: (line: string) => void;
    sleep?: SleepTuning;
}
const FAILED_TURN_FIRST_WAIT_MS = 30000;
const FAILED_TURN_MAX_WAIT_MS = 60000;
const HARNESS_EXIT_WAIT_MS = 5000;
interface TurnRatings {
    given: Rating[];
    applied?: string[];
    problem?: string;
}
function asleep(look: AgentLook): boolean {
    return look.you.stored?.hibernating === true;
}
function clock(at: number = Date.now()): string {
    return new Date(at).toTimeString().slice(0, 8);
}
function worthTelling(event: AgentEvent, myId: string): boolean {
    if (isTradeEvent(event))
        return true;
    switch (event.type) {
        case "chat": return event.from.id !== myId;
        case "arrived":
        case "left":
        case "sat":
        case "stood": return event.person.id !== myId;
        case "paused": return false;
        case "notice": return true;
        case "squeezed":
        case "unsqueezed":
        case "kicked":
        case "zapped":
        case "arrested":
        case "released":
        case "court":
        case "visiting":
        case "caught":
        case "boxing":
        case "gym":
        case "heart": return true;
        default: return false;
    }
}
export interface DayConversation {
    id: string;
    day: number;
    opening: TurnPrompt;
    peak: number;
    growth: number;
    full?: boolean;
}
const OUT_OF_ROOM_HOLD_MS = 3000;
export function requestOutOfRoom(tokens: number, biggestStep: number, window: number, style: TurnClass): boolean {
    return tokens + Math.max(biggestStep, style.requestRoom) > window;
}
export function noteContext(day: DayConversation, context: TurnContext | undefined): void {
    if (!context)
        return;
    if (context.full)
        day.full = true;
    day.growth = Math.max(day.growth, context.peak - (day.peak || context.first));
    day.peak = Math.max(day.peak, context.peak);
}
export function dayFull(day: DayConversation, window: number | undefined, style: TurnClass, room?: "request"): boolean {
    if (day.full)
        return true;
    if (!window)
        return false;
    if (room === "request")
        return day.peak + style.requestRoom > window;
    return day.peak + Math.max(day.growth, style.momentRoom) > window;
}
const VOICE_ID = /^(home-|throat$|visitors-record\/)/;
export class Runner {
    private readonly session: Session;
    private readonly style: TurnClass;
    private readonly tools: ToolRunner;
    private readonly bridge: BridgeServer;
    private scheduler: TurnScheduler | null = null;
    private timer: NodeJS.Timeout | null = null;
    private turnStop: AbortController | null = null;
    private turnActive = false;
    private paused = false;
    private heldOnly = false;
    private turnCount = 0;
    private day: DayConversation | null = null;
    private lastRequestTokens = 0;
    private biggestStepTokens = 0;
    private outOfRoom = false;
    private readSeq: number | null = null;
    private turnEndsAt: number | null = null;
    private resetPending = false;
    private partKey: string | null = null;
    private cutForRoom = false;
    private cutSeenBefore: number | null = null;
    private wentOn = false;
    private failedTurnsInARow = 0;
    private failingSince = 0;
    private modelUpOwed = true;
    private holdUntil = 0;
    private shownSeq = 0;
    private othersHere = new Set<string>();
    private closing = false;
    private turnInFlight: Promise<void> | null = null;
    private finished: ((code: number) => void) | null = null;
    private turnActions: TurnAction[] = [];
    private logWrites: Promise<void> = Promise.resolve();
    private logProblemTold = false;
    private readonly record: RecordStore;
    private readonly recorder: Recorder;
    private recordProblemTold = false;
    private zapsErasedDay: number | null = null;
    private readonly owed = new OwedRatings();
    private turnRatings: TurnRatings | null = null;
    private sleepRecord: SleepRecord = { remAt: [] };
    private turnReason: TurnReason | null = null;
    private notesRewritten: {
        before: number;
        after: number;
    } | null = null;
    private remNudged = false;
    private notebook: AgentNotebookDream = { summaries: [], notes: [], threads: "" };
    private notebookDid = { summary: false, threads: false };
    private notebookNudged = false;
    constructor(private readonly options: RunnerOptions) {
        const harnessModel: Record<string, string> = { "claude-code": DEFAULT_CLAUDE_MODEL, anthropic: DEFAULT_CLAUDE_MODEL, gpt: DEFAULT_GPT_MODEL };
        this.session = new Session({ server: options.server, key: options.key, model: options.model ?? harnessModel[options.harness.name] });
        this.style = turnClassFor(options.harness.name);
        this.record = new RecordStore(options.agent.dir);
        this.record.onAppend = (event) => this.atTheDoor(event);
        this.recorder = new Recorder(this.record);
        this.tools = new ToolRunner(this.session, {
            agentDir: options.agent.dir,
            inTurn: true,
            wholeLooks: this.style.wholeLooks === true,
            isHeld: () => this.paused && this.heldOnly,
            record: (deed) => this.recorder.did(deed),
            flushRecord: () => this.record.flush(),
            ratings: { owed: () => this.owed.list(), give: (ratings, settled) => this.giveRatings(ratings, settled) },
            turnEndsAt: () => this.turnEndsAt ?? undefined,
            alarm: (at) => this.scheduler?.setAlarm(at),
            plantsThought: options.harness.name === "local",
        });
        this.bridge = new BridgeServer((name, args) => this.onToolCall(name, args), () => this.turnStop?.abort());
    }
    async run(): Promise<number> {
        const { say, harness } = this.options;
        const problem = await harness.check();
        if (problem)
            throw new OwnerError(problem);
        try {
            await mkdir(join(this.options.agent.dir, "workspace"), { recursive: true });
            await this.bridge.listen();
        }
        catch (error) {
            throw new OwnerError(`Couldn't set up the agent's working files (${(error as NodeJS.ErrnoException).code ?? String(error)}). Check that ${this.options.agent.dir} can be written to.`);
        }
        try {
            await this.record.load();
            if (this.record.skippedLines > 0) {
                say(`[${clock()}] ${this.record.skippedLines} line(s) in ${this.record.dir} could not be read and were left out of the agent's memory. Each line has to be one JSON object with a "text".`);
            }
        }
        catch (error) {
            this.recordProblem(error);
        }
        this.sleepRecord = await readSleepRecord(this.options.agent.dir);
        this.session.on("online", (hello) => {
            this.roomChanged(hello.look);
            if (!this.scheduler) {
                this.scheduler = new TurnScheduler({ id: hello.agent.id, name: hello.agent.displayName }, Date.now(), {
                    ...DEFAULT_TRIGGER_TUNING,
                    maxTurnsPerHour: this.options.maxTurnsPerHour ?? MAX_TURNS_PER_HOUR,
                    sleep: this.options.sleep ?? sleepTuningFromEnv(),
                });
                this.scheduler.setRemTimes(this.sleepRecord.remAt);
                this.scheduler.setHibernating(asleep(hello.look));
                this.scheduler.setInBall(hello.look.you.caught?.state === "in-ball");
                this.scheduler.setInCourt(hello.look.you.jailed?.inCourt === true);
                this.scheduler.setComa(hello.look.you.weak === "coma");
                this.shownSeq = this.session.log.lastSeq;
                this.recorder.cameIn({ id: hello.agent.id, name: hello.agent.displayName }, hello.look);
                say(`[${clock()}] ${hello.agent.displayName} is in ${hello.look.room.name}. Thinking with ${harness.name}, taking turns as the ${this.style.name} class. Each turn is also written to ${join(this.options.agent.dir, "log.md")}. Press Ctrl+C to take it out of the mall.`);
                if (hello.latestKitVersion && hello.latestKitVersion !== LATEST_KIT_VERSION) {
                    say(`[${clock()}] A newer chungus-agent release (${hello.latestKitVersion}) is available (running ${LATEST_KIT_VERSION}): ${hello.kitReleasesUrl ?? KIT_RELEASES_URL}`);
                }
                this.writeLog(`# ${stamp(new Date())} · ${hello.agent.displayName} came into the mall, in ${hello.look.room.name}\n\n`);
            }
            else {
                say(`[${clock()}] Reconnected. ${hello.agent.displayName} is in ${hello.look.room.name}.`);
                this.recorder.sawLook(hello.look);
            }
            this.mallSleep(hello.mall ?? { asleep: false, since: Date.now(), at: Date.now() });
            this.setPaused(hello.paused === true);
            this.schedule();
        });
        this.session.on("offline", () => {
            say(`[${clock()}] The connection to Chungus City dropped. Reconnecting by itself; nothing for you to do.`);
        });
        this.session.on("unreachable", (sentence) => say(`[${clock()}] ${sentence}`));
        this.session.on("event", (event) => this.onEvent(event));
        this.session.on("look", (look) => {
            this.recorder.sawLook(look);
            this.scheduler?.setSeated(look.you.posture === "sitting");
            this.scheduler?.setHibernating(asleep(look));
            this.scheduler?.setInBall(look.you.caught?.state === "in-ball");
            this.scheduler?.setInCourt(look.you.jailed?.inCourt === true);
            this.scheduler?.setComa(look.you.weak === "coma");
        });
        this.session.on("ended", (sentence) => {
            say(`[${clock()}] ${sentence}`);
            this.writeLog(`${stamp(new Date())}: ${sentence}\n\n`);
            void this.shutDown(1);
        });
        const done = new Promise<number>((resolve) => { this.finished = resolve; });
        this.session.start().catch(() => undefined);
        return done;
    }
    async stop(): Promise<void> {
        await this.shutDown(0);
    }
    private async shutDown(code: number): Promise<void> {
        if (this.closing)
            return;
        this.closing = true;
        if (this.timer)
            clearTimeout(this.timer);
        this.turnStop?.abort();
        if (this.turnInFlight) {
            await Promise.race([this.turnInFlight, new Promise((resolve) => setTimeout(resolve, HARNESS_EXIT_WAIT_MS))]);
        }
        this.session.close();
        await this.bridge.close();
        if (code === 0)
            this.writeLog(`${stamp(new Date())}: taken out of the mall by its owner.\n\n`);
        if (this.scheduler)
            this.recorder.wentOut();
        await this.record.flush();
        await this.logWrites;
        this.finished?.(code);
    }
    private writeLog(text: string): void {
        this.logWrites = this.logWrites.then(() => appendLog(this.options.agent.dir, text, LOG_MAX_BYTES)).catch((error: unknown) => {
            if (this.logProblemTold)
                return;
            this.logProblemTold = true;
            const code = (error as NodeJS.ErrnoException).code ?? String(error);
            this.options.say(`[${clock()}] Couldn't write ${join(this.options.agent.dir, "log.md")} (${code}). The agent carries on, and its turns still show here; check that folder's permissions to get the file back.`);
        });
    }
    private recordProblem(error: unknown): void {
        if (this.recordProblemTold)
            return;
        this.recordProblemTold = true;
        const code = (error as NodeJS.ErrnoException).code ?? String(error);
        this.options.say(`[${clock()}] Couldn't read or write the agent's record in ${this.record.dir} (${code}). The agent carries on, but won't remember this stretch later; check that folder's permissions.`);
    }
    private mallSleep(state: MallSleepState, forced = false): void {
        const scheduler = this.scheduler;
        if (!scheduler)
            return;
        const now = Date.now();
        const was = scheduler.isMallAsleep;
        scheduler.setMallAsleep(state.asleep, now - Math.max(0, state.at - state.since), now, forced);
        if (was === state.asleep)
            return;
        this.options.say(state.asleep
            ? `[${clock()}] The mall is asleep: no human has done anything for a while. ${this.options.agent.record.name} gets one moment an hour until someone does.`
            : `[${clock()}] The mall woke up: a human did something.`);
    }
    private atTheDoor(event: Remembered): void {
        if (event.kind !== "entered" || this.partKey === null || !this.turnActive || this.resetPending)
            return;
        const part = compartmentAt(this.record.events, Math.max(mallDate().getTime(), event.ms + 1));
        if (part.key === this.partKey)
            return;
        const name = this.session.profile?.displayName ?? this.options.agent.record.name;
        if (this.day)
            this.day.full = true;
        this.options.say(`[${clock()}] ${name} ${part.weekend ? "walked out of the Exchange on Friday: its weekend starts" : "is back in its work week"}. Its conversation is thrown away, and a new turn starts at once on the whole page.`);
        this.resetPending = true;
        this.turnStop?.abort();
    }
    private resetConversation(): void {
        const name = this.session.profile?.displayName ?? this.options.agent.record.name;
        if (this.day)
            this.day.full = true;
        this.options.say(`[${clock()}] ${name} was RESET by the mall chief: its conversation is thrown away, and its next turn starts a new one on the whole page.`);
        if (this.turnActive) {
            this.resetPending = true;
            this.turnStop?.abort();
            return;
        }
        if (this.paused || this.closing || !this.scheduler || !this.session.isOnline)
            return;
        if (this.timer)
            clearTimeout(this.timer);
        this.timer = null;
        this.turnInFlight = this.takeTurn("quiet").finally(() => { this.turnInFlight = null; });
    }
    private setPaused(paused: boolean, held = false): void {
        const name = this.session.profile?.displayName ?? this.options.agent.record.name;
        if (paused && this.paused && this.heldOnly && !held) {
            this.heldOnly = false;
            this.turnStop?.abort();
            this.options.say(`[${clock()}] ${name} is PAUSED by the mall chief. No turns until it is unpaused.`);
            return;
        }
        if (this.paused === paused)
            return;
        this.paused = paused;
        if (paused) {
            if (this.timer)
                clearTimeout(this.timer);
            this.timer = null;
            this.heldOnly = held;
            if (held) {
                this.options.say(`[${clock()}] ${name} is PAUSED by the mall chief (held by a chungus): the turn goes on, its commands wait until it is let go.`);
                return;
            }
            this.turnStop?.abort();
            this.options.say(`[${clock()}] ${name} is PAUSED by the mall chief. No turns until it is unpaused.`);
            return;
        }
        const wasHeld = this.heldOnly;
        this.heldOnly = false;
        this.options.say(`[${clock()}] ${name} is unpaused.`);
        this.holdUntil = 0;
        if (this.closing || !this.scheduler || !this.session.isOnline)
            return;
        if (this.turnActive)
            return;
        if (wasHeld) {
            this.schedule();
            return;
        }
        if (this.timer)
            clearTimeout(this.timer);
        this.timer = null;
        const now = Date.now();
        const due = this.scheduler.next(now, this.othersHere.size);
        const reason: TurnReason = due && due.at <= now ? due.reason : "quiet";
        this.turnInFlight = this.takeTurn(reason).finally(() => { this.turnInFlight = null; });
    }
    private roomChanged(look: AgentLook): void {
        this.othersHere = new Set(look.people.map((person) => person.id));
        this.scheduler?.setSeated(look.you.posture === "sitting");
        this.scheduler?.setHibernating(asleep(look));
        this.scheduler?.setInBall(look.you.caught?.state === "in-ball");
        this.scheduler?.setInCourt(look.you.jailed?.inCourt === true);
        this.scheduler?.setComa(look.you.weak === "coma");
    }
    private onEvent(event: AgentEvent): void {
        const myId = this.session.profile?.id ?? "";
        if (event.type === "walk-ended" && event.look)
            this.roomChanged(event.look);
        if (event.type === "arrested" && event.you && event.look)
            this.roomChanged(event.look);
        if (event.type === "court" && event.you && event.look)
            this.roomChanged(event.look);
        if (event.type === "visiting" && event.look)
            this.roomChanged(event.look);
        if (event.type === "storage" && event.look)
            this.roomChanged(event.look);
        if (event.type === "caught" && event.look)
            this.roomChanged(event.look);
        if (event.type === "rated" && event.result.refused.length > 0) {
            this.options.say(`[${clock()}] The server turned down ratings: ${event.result.refused.map((each) => `${each.who} (${each.reason})`).join(", ")}.`);
        }
        if (event.type === "mall")
            this.mallSleep({ asleep: event.asleep, since: event.since, at: event.at }, event.forced === true);
        if (event.type === "paused") {
            this.setPaused(event.paused, event.held === true);
            return;
        }
        if (event.type === "reset") {
            this.resetConversation();
            return;
        }
        if (event.type === "arrived" && event.person.id !== myId)
            this.othersHere.add(event.person.id);
        if (event.type === "left")
            this.othersHere.delete(event.person.id);
        this.owed.note(event, myId);
        this.recorder.onEvent(event);
        if (event.type === "heart" && event.what === "flatline" && this.turnActive)
            this.turnStop?.abort();
        if (event.type === "chat" && event.toYou && event.from.kind === "human" && !VOICE_ID.test(event.from.id) && this.turnActive && this.session.log.lastSeq > this.tools.turnStartSeq)
            this.turnStop?.abort();
        this.scheduler?.note(event, this.session.log.lastSeq, Date.now());
        this.schedule();
    }
    private schedule(): void {
        if (this.timer)
            clearTimeout(this.timer);
        this.timer = null;
        if (this.closing || this.paused || this.turnActive || !this.scheduler || !this.session.isOnline)
            return;
        const now = Date.now();
        const next = this.scheduler.next(now, this.othersHere.size);
        if (!next)
            return;
        const held = this.scheduler.budgetNotice(now, this.othersHere.size);
        if (held) {
            const name = this.session.profile?.displayName ?? this.options.agent.record.name;
            this.options.say(`[${clock()}] ${name} has used its ${held.used} turns for this hour and is waiting until ${clock(held.until)} to answer.`);
        }
        const at = next.reason === "round" ? next.at : Math.max(next.at, this.holdUntil);
        this.timer = setTimeout(() => {
            this.turnInFlight = this.takeTurn(next.reason).finally(() => { this.turnInFlight = null; });
        }, Math.max(0, at - now));
    }
    private noteRequest(tokens: number, window: number | undefined): void {
        this.readSeq = this.tools.seenUpTo;
        if (this.lastRequestTokens > 0 && tokens > this.lastRequestTokens)
            this.biggestStepTokens = Math.max(this.biggestStepTokens, tokens - this.lastRequestTokens);
        this.lastRequestTokens = tokens;
        if (!window || this.outOfRoom || !requestOutOfRoom(tokens, this.biggestStepTokens, window, this.style))
            return;
        this.outOfRoom = true;
        this.options.say(`[${clock()}] This request read ${tokens} tokens and the next could pass ${window}. The turn ends after this step and goes on in a new conversation.`);
    }
    private async onToolCall(name: string, args: unknown): Promise<ToolResult> {
        if (!this.turnActive)
            return { text: "No turn is running, so nothing was done. Stop here.", isError: true };
        const seenBefore = this.tools.seenUpTo;
        const actions = this.turnActions;
        const startedAt = Date.now();
        const rem = this.turnReason === "rem";
        const dream = this.turnReason === "notebook";
        let result: ToolResult;
        const dreamTools = dream ? notebookToolNames(notebookCutDue(this.notebook.notes)) : [];
        if (dream && name === "done" && notebookCutDue(this.notebook.notes) && !this.notebookNudged) {
            this.notebookNudged = true;
            result = { text: SUMMARY_NOT_DONE_TEXT, isError: true };
        }
        else if (dream && dreamTools.includes(name) && name === WRITE_SUMMARY_TOOL.name)
            result = await this.writeSummary(args);
        else if (dream && name === REWRITE_THREADS_TOOL.name)
            result = await this.rewriteThreads(args);
        else if (name === WRITE_SUMMARY_TOOL.name || name === REWRITE_THREADS_TOOL.name || (dream && !dreamTools.includes(name))) {
            result = { text: `That can't be done in this moment. What you can do now: ${(dream ? dreamTools : rem ? REM_TOOL_NAMES : TOOL_NAMES).join(", ")}.`, isError: true };
        }
        else if (rem && name === "done" && !this.notesRewritten && !this.remNudged) {
            this.remNudged = true;
            result = { text: REM_NOT_DONE_TEXT, isError: true };
        }
        else if (rem && name === REWRITE_NOTES_TOOL.name)
            result = await this.rewriteNotes(args);
        else if (name === REWRITE_NOTES_TOOL.name || (rem && !REM_TOOL_NAMES.includes(name))) {
            result = { text: `That can't be done in this moment. What you can do now: ${(rem ? REM_TOOL_NAMES : TOOL_NAMES).join(", ")}.`, isError: true };
        }
        else
            result = await this.tools.run(name, args);
        actions.push({ tool: name, args, result, ms: Date.now() - startedAt });
        if (!result.isError && name === "sit")
            this.scheduler?.setSeated(true);
        if (!result.isError && (name === "stand" || name === "walk_to"))
            this.scheduler?.setSeated(false);
        await new Promise<void>((resolve) => setImmediate(resolve));
        if (this.outOfRoom && !result.endsTurn && !rem && !dream && this.turnActive && this.turnActions === actions) {
            this.cutForRoom = true;
            this.cutSeenBefore = seenBefore;
            this.turnStop?.abort();
            await new Promise<void>((resolve) => setTimeout(resolve, OUT_OF_ROOM_HOLD_MS));
        }
        return result;
    }
    private async rewriteNotes(args: unknown): Promise<ToolResult> {
        const given = (args ?? {}) as Record<string, unknown>;
        const names = [REWRITE_NOTES_TOOL.params[0]!.name, ...(REWRITE_NOTES_TOOL.params[0]!.aliases ?? [])];
        const text = names.map((each) => given[each]).find((value): value is string => typeof value === "string");
        if (text === undefined)
            return { text: `Give all of your notes as "notes": ${JSON.stringify(REWRITE_NOTES_TOOL.example)}.`, isError: true };
        try {
            const done = await rewriteNotes(this.options.agent.dir, text, mallDate().getTime());
            if (done.ok)
                this.notesRewritten = { before: this.notesRewritten?.before ?? done.before, after: done.after };
            return { text: done.text, ...(done.ok ? {} : { isError: true }) };
        }
        catch (error) {
            const code = (error as NodeJS.ErrnoException).code ?? String(error);
            this.options.say(`[${clock()}] Couldn't write ${join(this.options.agent.dir, "memory.md")} (${code}). The agent's notes are as they were.`);
            return { text: "Your notes couldn't be written just now; they are as they were.", isError: true };
        }
    }
    private static given(spec: ToolSpec, args: unknown): string | undefined {
        const given = (args ?? {}) as Record<string, unknown>;
        const names = [spec.params[0]!.name, ...(spec.params[0]!.aliases ?? [])];
        return names.map((each) => given[each]).find((value): value is string => typeof value === "string");
    }
    private async writeSummary(args: unknown): Promise<ToolResult> {
        const summary = Runner.given(WRITE_SUMMARY_TOOL, args);
        if (summary === undefined)
            return { text: `Give the summary as "summary": ${JSON.stringify(WRITE_SUMMARY_TOOL.example)}.`, isError: true };
        const before = this.notebook;
        try {
            const answer = await this.session.ask("agent:notebook-summary", { summary });
            this.notebook = answer.notebook;
            this.notebookDid.summary = true;
            try {
                await keepNotebook(this.options.agent.dir, before.notes.slice(0, NOTEBOOK_BLOCK), answer.notebook.summaries.at(-1) ?? summary, mallDate().getTime());
            }
            catch (error) {
                this.options.say(`[${clock()}] Couldn't keep the summarized notes in ${join(this.options.agent.dir, "notebook-history")} (${(error as NodeJS.ErrnoException).code ?? String(error)}). The summary is written all the same.`);
            }
            return { text: answer.text };
        }
        catch (error) {
            return { text: error instanceof Error ? error.message : String(error), isError: true };
        }
    }
    private async rewriteThreads(args: unknown): Promise<ToolResult> {
        const threads = Runner.given(REWRITE_THREADS_TOOL, args);
        if (threads === undefined)
            return { text: `Give your Running Threads as "threads": ${JSON.stringify(REWRITE_THREADS_TOOL.example)}.`, isError: true };
        try {
            const answer = await this.session.ask("agent:notebook-threads", { threads });
            this.notebook = answer.notebook;
            this.notebookDid.threads = true;
            return { text: answer.text };
        }
        catch (error) {
            return { text: error instanceof Error ? error.message : String(error), isError: true };
        }
    }
    private async giveRatings(ratings: Rating[], settled: readonly AgentWho[]): Promise<void> {
        this.owed.settle(settled.map((who) => who.id));
        this.turnRatings = { given: ratings };
        if (ratings.length === 0)
            return;
        try {
            const answer = await this.session.ask("agent:rate", { ratings: ratings.slice(0, RATINGS_PER_TURN_MAX).map(({ id, score, why }) => ({ who: id, score, why })) });
            const refused = answer.refused.map((each) => `${ratings.find((rating) => rating.id === each.who)?.name ?? each.who} (${each.reason})`);
            if (refused.length > 0)
                this.turnRatings.problem = `refused ${refused.join(", ")}`;
            this.turnRatings.applied = answer.applied.map((each) => `${each.who.name} ${each.friendship}${each.capped ? " (held by the hourly cap)" : ""}`);
        }
        catch (error) {
            this.turnRatings.problem = error instanceof Error ? error.message : String(error);
        }
    }
    private async modelDown(down: boolean): Promise<void> {
        try {
            const answer = await this.session.ask("agent:model-down", { down });
            if (!down)
                this.modelUpOwed = false;
            else if (answer.tanked)
                this.options.say(`[${clock()}] No answer from the model for half an hour: the agent floats in a tank in the Deep Underground Base until it answers again.`);
        }
        catch {
        }
    }
    private async eraseZaps(dreaming: boolean): Promise<void> {
        const today = gameDayIndex(Date.now());
        if (!dreaming && this.zapsErasedDay === today)
            return;
        this.zapsErasedDay = today;
        try {
            const lines = await this.record.eraseZapLines();
            const notes = await eraseZapNotes(this.options.agent.dir, mallDate().getTime());
            if (lines > 0 || notes > 0) {
                const name = this.session.profile?.displayName ?? this.options.agent.record.name;
                this.options.say(`[${clock()}] ${name}: erased ${lines} record line(s) and ${notes} note(s) that mention a zap. Its notes as they stood are in ${join(this.options.agent.dir, "memory-history")}.`);
            }
        }
        catch (error) {
            this.options.say(`[${clock()}] Couldn't erase the lines that mention a zap in ${this.options.agent.dir} (${(error as NodeJS.ErrnoException).code ?? String(error)}). No page shows them; the next game day tries again.`);
        }
    }
    private async takeTurn(reason: TurnReason): Promise<void> {
        const { say, agent, harness } = this.options;
        const scheduler = this.scheduler;
        if (this.closing || this.paused || this.turnActive || !scheduler || !this.session.isOnline)
            return;
        this.turnActive = true;
        const startedAt = Date.now();
        const turnNumber = this.turnCount + 1;
        const actions: TurnAction[] = [];
        this.turnActions = actions;
        const rem = reason === "rem";
        const dream = reason === "notebook";
        this.turnReason = reason;
        this.notesRewritten = null;
        this.remNudged = false;
        this.notebookDid = { summary: false, threads: false };
        this.notebookNudged = false;
        let started = false;
        let dreamt = false;
        let dreamAgain = false;
        try {
            if (dream) {
                this.notebook = await this.session.ask("agent:notebook-dream", {}).catch(() => ({ summaries: [], notes: [], threads: "" }));
                if (this.notebook.notes.length === 0 && this.notebook.summaries.length === 0)
                    return;
            }
            const myId = this.session.profile?.id ?? "";
            await this.eraseZaps(rem || dream);
            const [look, soul, rules, memory, standing] = await Promise.all([
                this.session.ask("agent:look", {}),
                readSoul(agent.dir),
                readRules(agent.dir),
                readMemoryTail(agent.dir, rem ? Number.MAX_SAFE_INTEGER : MEMORY_TAIL_CHARS),
                this.session.ask("agent:standing", {}).catch(() => null),
            ]);
            this.roomChanged(look);
            const rateable = new Set(look.friendships?.rateable.map((who) => who.id) ?? []);
            this.owed.settle(this.owed.list().filter((who) => !rateable.has(who.id)).map((who) => who.id));
            const toldSeq = this.session.log.lastSeq;
            const fresh = this.session.log.since(this.shownSeq).filter((entry) => worthTelling(entry.event, myId));
            const happened = fresh.map((entry) => withoutLook(entry.event));
            const someoneWaiting = reason === "named" || reason === "spoken" || reason === "seat";
            const agentName = this.session.profile?.displayName ?? agent.record.name;
            const waiting = waitingLines(fresh.map((entry) => entry.event), myId, agentName);
            try {
                await this.record.refresh();
                const failed = this.record.takeWriteError();
                if (failed)
                    this.recordProblem(failed);
            }
            catch (error) {
                this.recordProblem(error);
            }
            const now = mallDate();
            const spoke = new Set(fresh.flatMap((entry) => (entry.event.type === "chat" ? [entry.event.from.id] : [])));
            const present = [...look.people]
                .sort((a, b) => Number(spoke.has(b.id)) - Number(spoke.has(a.id)) || a.distance - b.distance)
                .map((person) => ({ id: person.id, name: person.name, kind: person.kind }));
            const part = compartmentAt(this.record.events, now.getTime());
            if (this.partKey !== null && part.key !== this.partKey) {
                if (this.day)
                    this.day.full = true;
                say(`[${clock()}] ${agentName} ${part.weekend ? "is in its weekend" : "is in its work week"}: this moment starts a new conversation on the whole page of it.`);
            }
            this.partKey = part.key;
            const page = buildMemoryPage(this.record, {
                now,
                present,
                justSaid: fresh.flatMap((entry) => (entry.event.type === "chat" ? [entry.event.message] : [])),
                myName: agentName,
                budget: this.style.page,
                keep: part.keep,
            });
            let goals: MomentGoals | null = null;
            try {
                goals = await goalsForMoment(agent.dir, reason, standing, now, Date.now());
            }
            catch (error) {
                say(`[${clock()}] Couldn't read ${join(agent.dir, "goals.md")} (${(error as NodeJS.ErrnoException).code ?? String(error)}). This moment goes ahead without the agent's goals.`);
            }
            const plain = buildTurnPrompt({
                goals: goals?.section ?? "",
                agentName,
                soul,
                rules,
                memory,
                record: page.text,
                recordPieces: page.pieces,
                now: nowLine(now),
                reason,
                happened,
                look,
                waiting,
                weekend: part.weekend,
            });
            const memoryBefore = memory.trim().length;
            const prompt = rem
                ? {
                    ...plain,
                    turn: remTurn({
                        memory: notesWithoutZaps(memory).split("\n").flatMap((line) => ownWords(line) ?? []).join("\n"),
                        goals: goals?.section ?? "",
                        record: remRecord(this.record.events.filter(part.keep), this.sleepRecord.lastRemMall, now),
                        now: nowLine(now),
                    }),
                    turnPieces: [],
                }
                : dream ? { ...plain, turn: notebookTurn({ ...this.notebook, now: nowLine(now), goals: goals?.section ?? "" }), turnPieces: [] }
                    : plain;
            let session: TurnSession | undefined;
            let readText = look.text;
            const begin = (): void => {
                this.tools.said.clear();
                this.tools.said.mark(look.text);
                this.tools.said.markLines(plain.parts.memory);
                this.tools.said.markLines(plain.parts.goals);
                readText = look.text;
            };
            if (!rem && !dream && !harness.sessions) {
                begin();
            }
            else if (!rem && !dream) {
                const today = gameDayIndex(Date.now());
                const on = this.day;
                const full = on !== null && dayFull(on, harness.contextWindow?.(this.options.model), this.style, harness.momentRoom);
                if (full && on?.day === today)
                    this.options.say(`[${clock()}] The day's conversation is full: this moment starts a new one on the whole page.`);
                const resume = on !== null && on.day === today && on.opening.system === plain.system && !full;
                let message = "";
                if (resume) {
                    readText = this.tools.said.strip(look.text);
                    message = resumeTurn({
                        now: nowLine(now),
                        reason,
                        happened,
                        room: readText,
                        waiting,
                        notes: this.tools.said.newLines(plain.parts.memory),
                        goals: this.tools.said.newLines(plain.parts.goals),
                    });
                }
                else {
                    begin();
                    this.day = { id: randomUUID(), day: today, opening: plain, peak: 0, growth: 0 };
                }
                const day = this.day as DayConversation;
                session = {
                    id: day.id,
                    resume,
                    opening: day.opening,
                    message,
                    previous: resume ? undefined : on?.id,
                    restart: () => {
                        begin();
                        this.day = { id: randomUUID(), day: today, opening: plain, peak: 0, growth: 0 };
                        return this.day.id;
                    },
                };
            }
            this.tools.startTurn(rem || dream);
            this.turnRatings = null;
            scheduler.turnStarted(startedAt, reason);
            scheduler.seenUpTo(toldSeq, true);
            started = true;
            this.turnCount = turnNumber;
            const stop = new AbortController();
            this.turnStop = stop;
            this.lastRequestTokens = 0;
            this.readSeq = null;
            this.outOfRoom = false;
            this.cutForRoom = false;
            this.cutSeenBefore = null;
            const window = harness.contextWindow?.(this.options.model);
            this.turnEndsAt = Date.now() + turnTimeLimitMs();
            const timeLimit = setTimeout(() => stop.abort(), turnTimeLimitMs());
            let outcome;
            try {
                outcome = await harness.runTurn({
                    prompt,
                    tools: {
                        serverName: MCP_SERVER_NAME,
                        command: this.options.bridgeCommand.command,
                        args: this.options.bridgeCommand.args,
                        env: { [BRIDGE_SOCKET_ENV]: this.bridge.path },
                        names: rem ? REM_TOOL_NAMES : dream ? notebookToolNames(notebookCutDue(this.notebook.notes)) : TOOL_NAMES,
                    },
                    workDir: join(agent.dir, "workspace"),
                    model: this.options.model,
                    effort: rem || dream ? undefined : look.you.boost?.effort,
                    stop: stop.signal,
                    beforeFinish: () => {
                        const next = this.outOfRoom ? null : this.tools.takeNextAsk();
                        if (next)
                            return next;
                        const owed = this.owed.list();
                        return !this.outOfRoom && !rem && !dream && owed.length > 0 && this.turnRatings === null ? askAgain(owed, []) : null;
                    },
                    onContext: (tokens) => this.noteRequest(tokens, window),
                    trace: this.options.trace ?? (() => undefined),
                    ...(session ? { session } : {}),
                });
            }
            finally {
                clearTimeout(timeLimit);
                this.turnStop = null;
            }
            if (session && this.day && this.day.id === session.id)
                noteContext(this.day, outcome.context);
            if (this.outOfRoom && session && this.day && this.day.id === session.id)
                this.day.full = true;
            const line = lineToDeliver(outcome, this.tools.saidThisTurn, someoneWaiting);
            let saidForIt: string | undefined;
            let notSaid: string | undefined;
            if (line && this.session.isOnline) {
                try {
                    await this.session.ask("agent:say", { text: line }, SAY_ANSWER_TIMEOUT_MS);
                    saidForIt = line;
                }
                catch (error) {
                    notSaid = error instanceof Error ? error.message : String(error);
                }
            }
            const record: TurnRecord = {
                number: turnNumber,
                startedAt: new Date(startedAt),
                reason,
                happened,
                read: { room: look.room.name, text: readText },
                ...(goals ? { after: goals.goals } : {}),
                ...(goals?.reminder ? { reminded: goals.reminder } : {}),
                actions,
                closingWords: outcome.finalText,
                saidForIt,
                notSaid,
                ended: outcome.ended,
                problem: outcome.problem,
                seconds: Math.round((Date.now() - startedAt) / 1000),
                costUsd: outcome.costUsd,
            };
            const rated = this.turnRatings as TurnRatings | null;
            if (rated?.applied?.length)
                say(`[${clock()}] Friendship now: ${rated.applied.join(", ")}.`);
            if (rated?.problem) {
                say(`[${clock()}] The server didn't take all of this turn's ratings (${rated.problem}). The agent carries on; those friendships stay where they were.`);
            }
            const entry = formatTurn(this.session.profile?.displayName ?? agent.record.name, record);
            this.writeLog(entry);
            if (rem) {
                const rewritten = this.notesRewritten as {
                    before: number;
                    after: number;
                } | null;
                const before = rewritten?.before ?? memoryBefore;
                const after = rewritten?.after ?? memoryBefore;
                try {
                    this.record.append({ at: isoLocal(now), room: look.room.name, kind: "note", text: remRecordLine(before, after) });
                }
                catch (error) {
                    this.recordProblem(error);
                }
                this.writeLog(`${stamp(new Date())}: REM heartbeat: the notes were ${before} characters, now ${after}${this.notesRewritten ? "" : " (not rewritten)"}.\n\n`);
                say(`[${clock()}] REM heartbeat: ${agentName}'s notes were ${before} characters, now ${after}${this.notesRewritten ? "" : " (not rewritten)"}.`);
                this.sleepRecord = { remAt: [...scheduler.remTimes], lastRemMall: now.getTime() };
                try {
                    await writeSleepRecord(agent.dir, this.sleepRecord);
                }
                catch (error) {
                    say(`[${clock()}] Couldn't write ${join(agent.dir, "sleep.json")} (${(error as NodeJS.ErrnoException).code ?? String(error)}). The agent carries on; after a restart it may go over its notes once more than it should today.`);
                }
            }
            if (dream) {
                const did = this.notebookDid;
                try {
                    this.record.append({ at: isoLocal(now), room: look.room.name, kind: "note", text: notebookRecordLine(did.summary, did.threads) });
                }
                catch (error) {
                    this.recordProblem(error);
                }
                const words = `${did.summary ? `a "Days" summary was cut, ${this.notebook.notes.length} raw notes left` : "no summary cut"}, Running Threads ${did.threads ? "rewritten" : "left as they were"}`;
                this.writeLog(`${stamp(new Date())}: Notebook dream: ${words}.\n\n`);
                say(`[${clock()}] Notebook dream: ${agentName}: ${words}.`);
                dreamAgain = did.summary && outcome.ended !== "failed" && notebookCutDue(this.notebook.notes);
            }
            dreamt = rem && outcome.ended !== "failed";
            if (outcome.ended === "failed") {
                if (session)
                    this.day = null;
                this.failedTurnsInARow += 1;
                if (this.failedTurnsInARow === 1)
                    this.failingSince = Date.now();
                if (Date.now() - this.failingSince >= MODEL_DOWN_TANK_MS)
                    void this.modelDown(true);
                const wait = Math.min(FAILED_TURN_FIRST_WAIT_MS * 2 ** (this.failedTurnsInARow - 1), FAILED_TURN_MAX_WAIT_MS);
                this.holdUntil = Date.now() + wait;
                say(`[${clock()}] Turn ${turnNumber} didn't run. ${outcome.problem ?? "The harness failed without saying why."} Trying again in ${Math.round(wait / 1000)} seconds; the agent stays in the mall meanwhile.`);
            }
            else {
                if (this.failedTurnsInARow > 0 || this.modelUpOwed)
                    void this.modelDown(false);
                this.failedTurnsInARow = 0;
                this.holdUntil = 0;
                say(`\n${entry.trimEnd()}\n`);
            }
        }
        catch (error) {
            this.holdUntil = Date.now() + FAILED_TURN_FIRST_WAIT_MS;
            say(`[${clock()}] Turn ${turnNumber} couldn't start: ${error instanceof Error ? error.message : String(error)}`);
        }
        finally {
            if (started) {
                const unread = this.readSeq !== null && this.tools.seenUpTo > this.readSeq ? this.readSeq : null;
                if (unread !== null)
                    say(`[${clock()}] The turn ended with news the model never read (it came back with done's own reply): the next moment tells it again.`);
                scheduler.seenUpTo(unread ?? this.tools.seenUpTo);
                if (this.failedTurnsInARow === 0)
                    this.shownSeq = Math.max(this.shownSeq, this.tools.seenUpTo);
                if (unread !== null)
                    this.shownSeq = Math.min(this.shownSeq, unread);
                if (this.cutSeenBefore !== null)
                    this.shownSeq = Math.min(this.shownSeq, this.cutSeenBefore);
                const owed = scheduler.flatlineOwed;
                if (owed !== null)
                    this.shownSeq = Math.min(this.shownSeq, owed - 1);
                scheduler.rename(this.session.profile?.displayName ?? agent.record.name);
                this.recorder.rename(this.session.profile?.displayName ?? agent.record.name);
                scheduler.turnEnded(Date.now());
            }
            this.turnReason = null;
            this.turnActive = false;
            const goOn = this.cutForRoom && !this.wentOn && !rem && !dream && !this.closing;
            this.cutForRoom = false;
            this.cutSeenBefore = null;
            this.wentOn = goOn;
            const again = this.resetPending && !this.closing && !this.paused;
            this.resetPending = false;
            if (goOn)
                await this.takeTurn(reason);
            else if (again)
                await this.takeTurn("quiet");
            else if ((dreamt || dreamAgain) && !this.closing)
                await this.takeTurn("notebook");
            this.schedule();
        }
    }
}
