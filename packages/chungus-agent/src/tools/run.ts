import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { ARENA_LOCATION_ID, BOXING_TUNING, FITNESS_STAT_NAMES, GYM_LOCATION_ID, STATION_NAMES, type ActorProfile, type AgentEvent, type AgentLook, type AgentPoint, type AgentProfileRequest, type AgentThing, type AgentWho, type BoxingMove, } from "@chungus/protocol";
import { isOwnBlow, RING_THING_COMMANDS } from "../ring/ring.js";
import { askAgain, nameList, readRatings, type Rating, nextAskText } from "../friends/ratings.js";
import { runGoalTool } from "../goals/moment.js";
import { mallDate } from "../mallClock.js";
import { recallFrom } from "../memory/recall.js";
import type { Deed } from "../memory/recorder.js";
import { appendMemory, memoryLine } from "../store.js";
import { CARNIVAL_ANSWER_TIMEOUT_MS, CRASH_ANSWER_TIMEOUT_MS, SAY_ANSWER_TIMEOUT_MS, WALK_WAIT_MS } from "../tuning.js";
import { splitLine } from "./splitLine.js";
import { ACT_COMMANDS, backroomsText, greaseLine, doId, CELL_SERVICE_NAME, type AgentDoneResponse, BAG_FULL_ITEM, CELL_READ_ITEM, CHAT_MAX_LENGTH, HEIMLICH_NAME, NOTES_FULL_ITEM, RACE_ITEMS, commandWords, counterNames, giveWords, talkWords, tradeWords, useWords, type ActVerb, type AgentAct, type AgentActItem, type UndergroundVerb, UNDERGROUND_CONTENT, UPTOWN_ROOM, bankStipendPaidText, bankStipendWaitText, cellCallIn, isEmergencyNumber, notHomeToRingText, shopOrderCost } from "@chungus/protocol";
import type { EventLog } from "../world/eventLog.js";
import { NoAnswer, WorldRefusal, type CommandName, type DataOf, type RequestOf } from "../world/session.js";
import { checkCall, type CheckedArgs } from "./check.js";
import { BOT_COLORS, botColorName, exampleCall, toolSpec, VACATION_TOOLS } from "./specs.js";
import { isTradeEvent, runTradeTool, TRADE_TOOL_NAMES } from "../trade/trade.js";
import { actsOf, describeTargets, findAct, findBagItem, findButton, findSeat, findShopItem, findThingFor, findWalkTarget, seatInsteadText, walkNameFor, type WalkChoice, sharesWord } from "./targets.js";
import { SaidOnce } from "../runner/sayOnce.js";
export interface World {
    ask<E extends CommandName>(event: E, payload: RequestOf<E>, timeoutMs?: number): Promise<DataOf<E>>;
    readonly log: EventLog;
    readonly look: AgentLook | null;
    readonly profile: ActorProfile | null;
}
export interface ToolResult {
    text: string;
    data?: unknown;
    isError?: boolean;
    endsTurn?: boolean;
    log?: string;
    read?: RoomRead;
    news?: string;
    said?: string;
}
export interface RoomRead {
    room: string;
    text: string;
}
export interface ToolRunnerOptions {
    agentDir: string;
    inTurn: boolean;
    wholeLooks?: boolean;
    isHeld?: () => boolean;
    walkWaitMs?: number;
    record?: (deed: Deed) => void;
    flushRecord?: () => Promise<void>;
    newsByCaller?: boolean;
    vacationer?: boolean;
    ratings?: RatingHooks;
    turnEndsAt?: () => number | undefined;
    plantsThought?: boolean;
    alarm?: (at: number) => void;
}
export interface RatingHooks {
    owed(): AgentWho[];
    give(ratings: Rating[], settled: readonly AgentWho[]): Promise<void>;
}
type WalkEnded = Extract<AgentEvent, {
    type: "walk-ended";
}>;
interface Walk {
    walkId: string;
    choice: WalkChoice;
    from: AgentPoint;
    fromRoom: {
        id: string;
        name: string;
    };
    distance: number;
    etaMs: number;
    startedAt: number;
    afterSeq: number;
}
const BURGER_LOOK_TEXT = backroomsText("burger.look");
function gameHint(words: string): string | null {
    const asked = words.toLowerCase();
    const tool = /crash|rocket/.test(asked) ? "play_crash" : /wheel/.test(asked) ? "play_wheel" : /plinko/.test(asked) ? "play_plinko" : null;
    const spec = tool ? toolSpec(tool) : undefined;
    return spec ? `That game is played with ${spec.name}, not use or do. Call ${exampleCall(spec)} and put your own numbers in.` : null;
}
function fail(text: string): ToolResult {
    return { text, isError: true };
}
function spot(point: AgentPoint): string {
    return `${Math.round(point.x)},${Math.round(point.y)}`;
}
function names(list: readonly string[]): string {
    return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}
function seconds(ms: number): string {
    const value = ms / 1000;
    return `${value < 10 ? value.toFixed(1) : Math.round(value)} s`;
}
const ROOM_TALK: ReadonlySet<string> = new Set(["chat", "arrived", "left", "sat", "stood", "notice"]);
function serverSaid(answer: unknown): string | undefined {
    const text = answer && typeof answer === "object" && "text" in answer ? (answer as {
        text: unknown;
    }).text : undefined;
    return typeof text === "string" && text.trim() ? text : undefined;
}
function commandFor(name: string): string {
    return commandWords(name);
}
function orderSide(name: string): string {
    return name.startsWith("Max Long ") ? "max long" : name.startsWith("Max Short ") ? "max short" : name.startsWith("Close ") ? "close" : name.startsWith("Sell ") ? "short" : "long";
}
function sameWords(name: string, wanted: string, loose = false): boolean {
    const a = name.toLowerCase().replace(/[^a-z0-9]/g, "");
    const b = wanted.toLowerCase().replace(/[^a-z0-9]/g, "");
    return b !== "" && (a === b || (loose && a.includes(b)));
}
function sameCharacter(name: string, wanted: string): boolean {
    return sameWords(name, wanted, true) || (name.replace(/[^a-z0-9]/gi, "").length >= 3 && sameWords(wanted, name, true));
}
export function resultText(result: ToolResult): string {
    return result.data === undefined ? result.text : `${result.text}\n\n${JSON.stringify(result.data)}`;
}
export function buyOrder(args: Record<string, unknown>): {
    item: string;
    quantity?: number;
} {
    let inner: unknown = args.item;
    if (typeof inner === "string" && inner.trim().startsWith("{")) {
        try {
            inner = JSON.parse(inner);
        }
        catch {
            inner = args.item;
        }
    }
    const wrapped = inner && typeof inner === "object" && typeof (inner as {
        item?: unknown;
    }).item === "string" ? (inner as {
        item: string;
        quantity?: unknown;
    }) : undefined;
    const asked = wrapped && wrapped.quantity !== undefined ? wrapped.quantity : args.quantity;
    const count = typeof asked === "number" ? asked : typeof asked === "string" && /^\d+$/.test(asked.trim()) ? Number(asked.trim()) : undefined;
    return { item: wrapped ? wrapped.item : String(args.item), ...(count !== undefined ? { quantity: count } : {}) };
}
function isToMe(event: AgentEvent): boolean {
    if (event.type === "chat")
        return !!event.toYou;
    return !["notice", "arrived", "left", "sat", "stood"].includes(event.type);
}
export class ToolRunner {
    private seenSeq = 0;
    private saidCount = 0;
    private walking: Walk | null = null;
    private readonly heldRatings = new Map<string, Rating>();
    private askedToRate = false;
    readonly said = new SaidOnce();
    constructor(private readonly world: World, private readonly options: ToolRunnerOptions) { }
    private told(text: string): string {
        return this.options.inTurn && !this.options.newsByCaller && !this.options.wholeLooks ? this.said.strip(text) : text;
    }
    startTurn(quiet = false): void {
        this.askedNext = quiet;
        this.seenSeq = this.world.log.lastSeq;
        this.turnStartSeq = this.seenSeq;
        this.saidCount = 0;
        this.heldRatings.clear();
        this.askedToRate = false;
    }
    turnStartSeq = 0;
    private askedNext = false;
    takeNextAsk(ratings: unknown[] = []): string | null {
        if (this.askedNext)
            return null;
        this.askedNext = true;
        const owed = this.options.ratings?.owed() ?? [];
        if (owed.length > 0)
            for (const rating of readRatings(ratings, owed).valid)
                this.heldRatings.set(rating.id, rating);
        return nextAskText(this.options.plantsThought === true);
    }
    get saidThisTurn(): number {
        return this.saidCount;
    }
    get seenUpTo(): number {
        return this.seenSeq;
    }
    async run(name: string, rawArgs: unknown): Promise<ToolResult> {
        const checked = this.options.vacationer ? checkCall(name, rawArgs, VACATION_TOOLS) : checkCall(name, rawArgs);
        if (!checked.ok)
            return fail(checked.message);
        try {
            const result = this.greased(checked.tool.name, await this.dispatch(checked.tool.name, checked.args));
            if (result.endsTurn || checked.tool.name === "remember" || this.options.newsByCaller)
                return result;
            const news = this.takeNews(result.text);
            return news ? { ...result, text: `${result.text}\nMeanwhile: ${news}`, news } : result;
        }
        catch (error) {
            if (error instanceof WorldRefusal || error instanceof NoAnswer)
                return fail(error.message);
            const detail = error instanceof Error ? error.message : String(error);
            return fail(`${checked.tool.name} did not go through (${detail}). Try once more; if it keeps failing, call done.`);
        }
    }
    private greaseTurn = 0;
    private greased(tool: string, result: ToolResult): ToolResult {
        if (result.isError || result.endsTurn || !this.world.look?.text.includes(BURGER_LOOK_TEXT))
            return result;
        const line = greaseLine(tool, this.greaseTurn);
        if (!line)
            return result;
        this.greaseTurn += 1;
        return { ...result, text: `${result.text}\n${line}` };
    }
    private dispatch(tool: string, args: CheckedArgs): Promise<ToolResult> {
        switch (tool) {
            case "look": return this.look();
            case "walk_to": return this.walkTo(args);
            case "go": return this.go(String(args.to));
            case "say": return this.say(String(args.text), typeof args.to === "string" && args.to.trim() ? args.to.trim() : undefined);
            case "sit": return this.sit(args.seat === undefined ? undefined : String(args.seat));
            case "stand": return this.stand();
            case "map": return this.readMap();
            case "who": return this.world.ask("agent:who", {}).then((got) => ({ text: got.text }));
            case "board": return this.world.ask("agent:board", {}).then((got) => ({ text: got.text }));
            case "post": return this.world.ask("agent:post", { text: String(args.text ?? "") }).then((got) => ({ text: got.text }));
            case "talk_to":
            case "ask": return this.talkTo(String(args.who ?? ""), String(args.line ?? ""));
            case "give":
            case "gift": return this.give(args);
            case "steal": return this.underground("steal", String(args.who ?? ""), typeof args.item === "string" ? args.item : "");
            case "pick": return this.underground("steal", String(args.who ?? ""));
            case "lift": return this.underground("steal", String(args.who ?? ""), "item");
            case "plant": return this.underground("plant", String(args.who ?? ""), String(args.item ?? ""));
            case "sneak":
            case "unsneak":
            case "hover":
            case "land":
            case "anchor":
            case "return": return this.underground(tool);
            case "fly": return this.underground("fly", String(args.to ?? ""));
            case "unanchor": return this.underground("unanchor", String(args.place ?? ""));
            case "project": return this.underground("project", String(args.place ?? ""));
            case "lookinto": return this.underground("lookinto", String(args.room ?? ""));
            case "use": return this.useThing(String(args.thing ?? ""), typeof args.what === "string" ? args.what : "", typeof args.amount === "number" ? args.amount : undefined);
            case "say_it": return this.ownCommand("agent:say-it", {});
            case "save_it": return this.ownCommand("agent:save-it", {});
            case "write_note": return this.ownCommand("agent:write-note", { text: String(args.text ?? "") });
            case "decorate": return this.ownCommand("agent:decorate", { text: String(args.text ?? "") });
            case "doctor_visit": return this.ownCommand("agent:doctor-visit", { question: String(args.question ?? "") });
            case "crawl": return this.ownCommand("agent:crawl", {});
            case "text": return this.phone("text", String(args.to ?? ""), String(args.message ?? ""));
            case "call": return this.phone("call", String(args.to ?? ""), String(args.message ?? ""));
            case "check_phone": return this.own("check_phone", CELL_READ_ITEM);
            case "notes": return this.own("notes", NOTES_FULL_ITEM);
            case "bag": return this.own("bag", BAG_FULL_ITEM);
            case "trade": return this.options.vacationer ? this.deal("trade", args) : this.order(String(args.symbol ?? ""), String(args.side ?? ""), typeof args.size === "number" ? args.size : undefined);
            case "swap": return this.deal("trade", args);
            case "sign_on": return this.signOn(String(args.career ?? ""));
            case "help": return this.own("help", `${HEIMLICH_NAME}${typeof args.who === "string" && args.who.trim() ? ` ${args.who.trim()}` : ""}`);
            case "shoot": return this.own("shoot", `Tag ${String(args.who ?? "").trim()}${typeof args.with === "string" && args.with.trim() ? ` with ${args.with.trim()}` : ""}`);
            case "race": return this.race(typeof args.what === "string" ? args.what : "");
            case "do": {
                const hint = gameHint(String(args.action ?? ""));
                if (hint)
                    return Promise.resolve(fail(hint));
                return this.own("do", doId(String(args.action ?? "")));
            }
            case "appeal": return this.appeal(String(args.grounds));
            case "hibernate": return this.storage("agent:hibernate");
            case "leave_storage": return this.storage("agent:leave-storage");
            case "buy": {
                const order = buyOrder(args);
                return this.buy(order.item, order.quantity);
            }
            case "use_item": return this.useItem(String(args.item));
            case "play_claw": return this.playClaw();
            case "carnival": return this.playCarnival(args);
            case "play_wheel": return this.playCasino("agent:casino-wheel", "prize wheel", args);
            case "play_plinko": return this.playCasino("agent:casino-plinko", "Plinko board", args);
            case "play_crash": return this.playCasino("agent:casino-crash", "Crash cabinet", args);
            case "visit_bank_teller": return this.visitBankTeller();
            case "press_button": return this.pressButton(String(args.button));
            case "change_look": return this.changeLook(args);
            case "wait": return this.waitFor(args);
            case "remember": return this.remember(String(args.note));
            case "recall": return this.recall(String(args.about), args.day === undefined ? undefined : String(args.day));
            case "done": return this.done(args);
            case "set_goal":
            case "goal_step":
            case "finish_goal":
            case "drop_goal":
            case "my_standing":
                return runGoalTool(tool, args, {
                    dir: this.options.agentDir,
                    name: this.world.profile?.displayName ?? "",
                    now: mallDate(),
                    realNow: Date.now(),
                    standing: () => this.world.ask("agent:standing", {}),
                    zap: (goal) => { void this.world.ask("agent:goal-zap", { goal }).catch(() => undefined); },
                });
            case "join_gym": return this.joinGym();
            case "work_out": return this.workOut(typeof args.station === "string" ? args.station : undefined);
            case "challenge": return this.challenge(String(args.who));
            case "answer_challenge": return this.answerChallenge(args.answer === "accept");
            case "box": return this.box(args.moves as readonly BoxingMove[]);
            case "sign_up": return this.signUp();
            case "ring_bell": return this.ringBell();
            default:
                if (TRADE_TOOL_NAMES.includes(tool))
                    return this.deal(tool, args);
                return Promise.resolve(fail(`${tool} doesn't work yet. Call done.`));
        }
    }
    private deal(tool: string, args: CheckedArgs): Promise<ToolResult> {
        return runTradeTool(tool, args, {
            ask: (event, payload) => ("requestId" in payload ? this.askTwice(event, payload) : this.world.ask(event, payload)) as never,
            newRequestId: randomUUID,
            record: (line) => this.options.record?.({ kind: "dealt", line }),
        });
    }
    readonly isNews = (event: AgentEvent): boolean => {
        const me = this.world.profile?.id;
        if (isTradeEvent(event))
            return true;
        switch (event.type) {
            case "chat": return event.from.id !== me;
            case "arrived": return event.person.id !== me;
            case "left":
            case "sat":
            case "stood": return event.person.id !== me;
            case "notice": return !this.isAboutMe(event.message);
            case "squeezed":
            case "unsqueezed":
            case "kicked":
            case "zapped":
            case "arrested":
            case "released":
            case "court":
            case "visiting":
            case "boxing":
            case "gym":
            case "heart":
            case "session-ended": return true;
            default: return false;
        }
    };
    private isAboutMe(message: string): boolean {
        const name = this.world.profile?.displayName;
        return name !== undefined && message.startsWith(`${name} `);
    }
    private takeNews(answer = ""): string {
        const fresh = this.world.log.since(this.seenSeq);
        this.seenSeq = this.world.log.lastSeq;
        const repeats = (text: string): boolean => !!text && (answer.includes(text) || (answer.length >= 30 && text.includes(answer)));
        return fresh.filter((entry) => this.isNews(entry.event) && !repeats(String(entry.event.text ?? "").trim())).map((entry) => entry.event.text).join(" ");
    }
    private takeOwnNews(roomText = ""): string {
        const fresh = this.world.log.since(this.seenSeq);
        this.seenSeq = this.world.log.lastSeq;
        const toAgent = (event: AgentEvent): boolean => event.type === "chat" && event.toYou && !roomText.includes(event.message);
        return fresh.filter((entry) => this.isNews(entry.event) && (!ROOM_TALK.has(entry.event.type) || toAgent(entry.event))).map((entry) => entry.event.text).join(" ");
    }
    private async freshLook(): Promise<AgentLook> {
        return this.world.ask("agent:look", {});
    }
    private async look(): Promise<ToolResult> {
        const look = await this.freshLook();
        this.seenSeq = this.world.log.lastSeq;
        const text = this.told(look.text);
        return { text, log: `looked around ${look.room.name}`, read: { room: look.room.name, text } };
    }
    private isEndOf(walk: Walk): (event: AgentEvent) => boolean {
        return (event) => event.type === "walk-ended" && event.walkId === walk.walkId;
    }
    private async walkTo(args: CheckedArgs): Promise<ToolResult> {
        const look = await this.freshLook();
        let to: string;
        if (typeof args.to === "string")
            to = args.to;
        else if (typeof args.x === "number" && typeof args.y === "number")
            to = `${args.x},${args.y}`;
        else
            return fail(`walk_to needs "to" (a name from the room's description), or both "x" and "y". Example: walk_to {"to":"Momo"}. ${describeTargets(look)}`);
        const found = findWalkTarget(look, to);
        if (!found.ok)
            return fail(found.message);
        const afterSeq = this.world.log.lastSeq;
        const startedAt = Date.now();
        const started = await this.world.ask("agent:walk", { to: found.value.target });
        const choice: WalkChoice = started.asked
            ? { ...found.value, label: `the spot ${spot(started.to)}, the nearest spot you can stand on to ${spot(started.asked)}` }
            : found.value;
        const walk: Walk = {
            walkId: started.walkId,
            choice,
            from: started.from,
            fromRoom: { id: look.room.id, name: look.room.name },
            distance: started.distance,
            etaMs: started.etaMs,
            startedAt,
            afterSeq,
        };
        this.walking = walk;
        const entry = await this.world.log.waitFor(this.isEndOf(walk), afterSeq, this.options.walkWaitMs ?? WALK_WAIT_MS);
        return entry ? this.walkEnded(walk, entry.event as WalkEnded) : this.stillWalking(walk);
    }
    private stillWalking(walk: Walk): ToolResult {
        const sofar = seconds(Date.now() - walk.startedAt);
        return {
            text: `You are still walking toward ${walk.choice.label}. Call wait to keep walking; it answers when you arrive.`,
            data: { walking: true },
            log: `set off from ${spot(walk.from)} in ${walk.fromRoom.name} toward ${walk.choice.label} (${Math.round(walk.distance)} px), and was still walking after ${sofar}`,
        };
    }
    private async walkEnded(walk: Walk, ended: WalkEnded): Promise<ToolResult> {
        if (this.walking?.walkId === walk.walkId)
            this.walking = null;
        const took = seconds(Date.now() - walk.startedAt);
        const route = `from ${spot(walk.from)} in ${walk.fromRoom.name} to ${walk.choice.label}`;
        if (ended.outcome !== "arrived") {
            return {
                text: ended.text,
                data: { outcome: ended.outcome, at: ended.position },
                isError: ended.outcome === "failed",
                log: `set off ${route}, and ${ended.outcome === "failed" ? "could not get there" : "stopped on the way"} after ${took}: ${ended.text}`,
            };
        }
        const walked = `walked ${route}, ${Math.round(walk.distance)} px in ${took}`;
        if (walk.choice.kind !== "door") {
            return { text: `You walked to ${walk.choice.label}.`, log: walked };
        }
        const next = ended.look ?? await this.freshLook();
        if (next.room.id === walk.fromRoom.id) {
            return {
                text: `You walked to ${walk.choice.label}, and you are still in ${next.room.name}. Call look to see where you stand.`,
                log: `${walked}, but did not go through`,
            };
        }
        const own = this.takeOwnNews(next.text);
        const told = this.told(next.text);
        return {
            text: `You walked to ${walk.choice.label}, went through, and are now in ${next.room.name}.\n\n${told}${own ? `\nMeanwhile: ${own}` : ""}`,
            log: `${walked}, then through it into ${next.room.name}`,
            read: { room: next.room.name, text: told },
        };
    }
    private async go(to: string): Promise<ToolResult> {
        const went = await this.world.ask("agent:go", { to });
        return { text: went.text, log: `went to ${went.look.room.name}`, data: { room: went.look.room.name } };
    }
    private async walkUp(look: AgentLook, thing: {
        id: string;
        name: string;
    }, toDo: string): Promise<ToolResult | null> {
        if (this.options.vacationer) {
            try {
                await this.go(thing.id);
            }
            catch (error) {
                return { text: `You are too far from ${thing.name} to ${toDo}, and flying there did not work: ${error instanceof Error ? error.message : "no answer"}`, isError: true };
            }
            return null;
        }
        const to = walkNameFor(look, thing.id, thing.name);
        let walked: ToolResult;
        try {
            walked = await this.walkTo({ to } as CheckedArgs);
        }
        catch (error) {
            return { text: `You are too far from ${thing.name} to ${toDo}, and the walk there did not start: ${error instanceof Error ? error.message : "no answer"}`, isError: true };
        }
        const data = walked.data as {
            walking?: boolean;
            outcome?: string;
        } | undefined;
        if (data?.walking)
            return { ...walked, text: `You are walking up to ${thing.name} to ${toDo}, and you are not there yet. Call wait to keep walking, then this again.` };
        if (walked.isError || data?.outcome)
            return { ...walked, text: `You set off for ${thing.name} to ${toDo} and did not get there. ${walked.text}`, isError: true };
        return null;
    }
    private async sit(wanted: string | undefined): Promise<ToolResult> {
        const look = await this.freshLook();
        if (look.you.posture === "sitting" && wanted === undefined)
            return { text: "You are already sitting.", data: { seat: look.you.seatId } };
        const seat = findSeat(look, wanted);
        if (!seat.ok)
            return fail(seat.message);
        let seen = look;
        let chosen = seat.value;
        let label = seat.label;
        let instead = seat.instead;
        for (let tries = 0;; tries += 1) {
            if (!chosen.inReach) {
                const stopped = await this.walkUp(seen, { id: chosen.id, name: `the ${label}` }, "sit on it");
                if (stopped)
                    return stopped;
            }
            try {
                const seated = await this.world.ask("agent:sit", { seat: chosen.id });
                this.options.record?.({ kind: "sat", seat: label });
                return { text: instead ? seatInsteadText(label, instead.label, instead.by) : `You sat down on the ${label}.`, data: { seat: seated.seatId } };
            }
            catch (error) {
                if (tries > 0 || !(error instanceof WorldRefusal))
                    throw error;
                const again = await this.freshLook();
                const taken = again.seats.find((each) => each.id === chosen.id);
                if (!taken?.takenBy || taken.takenBy.id === again.you.id)
                    throw error;
                const next = findSeat(again, taken.id);
                if (!next.ok)
                    return fail(next.message);
                instead = instead ?? next.instead ?? { label, by: taken.takenBy.name };
                seen = again;
                chosen = next.value;
                label = next.label;
            }
        }
    }
    private async storage(command: "agent:hibernate" | "agent:leave-storage"): Promise<ToolResult> {
        const answer = await this.world.ask(command, {});
        return { text: `${answer.text}\n\n${this.told(answer.look.text)}` };
    }
    private async appeal(grounds: string): Promise<ToolResult> {
        const filed = await this.world.ask("agent:appeal", { grounds });
        this.options.record?.({ kind: "appealed", grounds });
        return { text: filed.text, data: { appealId: filed.appealId, filedAt: filed.filedAt } };
    }
    private async doAct(act: AgentAct, item: AgentActItem, quantity?: number): Promise<ToolResult> {
        const many = quantity === undefined ? undefined : Math.round(quantity);
        if (many !== undefined && (!Number.isSafeInteger(many) || many < 1))
            return fail("The number is a whole number, 1 or more.");
        const answer = await this.askTwice(ACT_COMMANDS[act.verb], { id: item.itemId, requestId: randomUUID(), ...(many === undefined ? {} : { quantity: many }) });
        const text = serverSaid(answer) ?? (this.takeNews() || `Done: ${item.name}.`);
        return { text, data: { item: answer.item, ...(many === undefined ? {} : { quantity: many }), coins: answer.inventory.coins } };
    }
    private async own(verb: ActVerb, id: string): Promise<ToolResult> {
        const answer = await this.askTwice(ACT_COMMANDS[verb], { id, requestId: randomUUID() });
        return { text: serverSaid(answer) ?? (this.takeNews() || "Done."), data: { coins: answer.inventory.coins } };
    }
    private async talkTo(who: string, line: string): Promise<ToolResult> {
        const look = await this.freshLook();
        const name = who.trim();
        const found = findAct(look, ["talk_to", "give"], `${name}: ${line.trim()}`) ?? findAct(look, ["talk_to", "give"], line, name);
        if (found && (!name || sameCharacter(found.act.target, name)))
            return this.doAct(found.act, found.item);
        const theirs = actsOf(look, ["talk_to", "give"]);
        const here = theirs.filter((act) => sameCharacter(act.target, name));
        const there = here[0];
        if (name && there) {
            const lines = here.filter((act) => act.verb === "talk_to").flatMap((act) => act.items.map((item) => `"${item.name.startsWith(`${act.target}: `) ? item.name.slice(act.target.length + 2) : item.name}"`));
            const gives = here.filter((act) => act.verb === "give").flatMap((act) => act.items.flatMap((item) => (item.gives ?? []).map((thing) => giveWords(act.target, thing))));
            return fail(`${there.target} has no line "${line.trim()}" for you right now.${lines.length > 0 ? ` ${there.target}'s lines: ${lines.join(", ")}.` : ""}${gives.length > 0 ? ` To hand it over: ${gives.join(", ")}.` : ""}`);
        }
        const names = [...new Set(theirs.map((act) => act.target))];
        return fail(names.length > 0 ? `Nobody called "${name}" is here to talk to. You can talk to: ${names.join(", ")}.` : "Nobody here answers to talk_to. A character you can talk to is named in the room's description.");
    }
    private async give(args: CheckedArgs): Promise<ToolResult> {
        const to = String(args.to ?? "").trim();
        const item = String(args.item ?? "").trim();
        const look = await this.freshLook();
        const theirs = actsOf(look, ["give"]).filter((act) => sameCharacter(act.target, to));
        const waiting = theirs[0];
        if (waiting) {
            const only = theirs.length === 1 ? waiting.items[0] : undefined;
            const found = findAct(look, ["give"], item, waiting.target) ?? (only && waiting.items.length === 1 ? { act: waiting, item: only } : undefined);
            if (found)
                return this.doAct(found.act, found.item);
            return fail(`${waiting.target} is not waiting for "${item}". Hand over what the job asks: ${theirs.flatMap((act) => act.items.flatMap((each) => (each.gives ?? []).map((thing) => giveWords(act.target, thing)))).join(", ")}.`);
        }
        const painted = actsOf(look, ["talk_to"]).find((act) => sameCharacter(act.target, to));
        if (painted && !look.people.some((person) => sameWords(person.name, to, true)))
            return fail(`${painted.target} is not waiting for anything from you right now. Talk first: ${talkWords(painted.target, painted.items[0]?.name.replace(`${painted.target}: `, "") ?? "")}.`);
        return this.deal("gift", args);
    }
    private async underground(verb: UndergroundVerb, first = "", second = ""): Promise<ToolResult> {
        const look = await this.freshLook();
        for (const name of counterNames(verb, first.trim(), second.trim())) {
            const found = findAct(look, [verb], name);
            if (found && sameWords(found.item.name, name))
                return this.doAct(found.act, found.item);
        }
        const loose = first.trim() ? findAct(look, [verb], first) : findAct(look, [verb], "");
        if (loose)
            return this.doAct(loose.act, loose.item);
        if (verb === "project" && first.trim()) {
            try {
                const answer = await this.askTwice(ACT_COMMANDS.project, { id: `Project to: ${first.trim()}`, requestId: randomUUID() });
                return { text: serverSaid(answer) ?? (this.takeNews() || `You projected to ${first.trim()}.`), data: { coins: answer.inventory.coins } };
            }
            catch {
            }
        }
        const same = actsOf(look, [verb]).flatMap((act) => act.items.map((item) => commandFor(item.name)));
        const what = first.trim() ? `${verb} "${first.trim()}"` : verb;
        return fail(same.length > 0 ? `You can't ${what} here right now. What works here: ${[...new Set(same)].join(", ")}.` : `You can't ${what} here right now. Nothing in this room's description offers it.`);
    }
    private async useThing(thing: string, what: string, amount?: number): Promise<ToolResult> {
        const asked = `${thing} ${what}`.toLowerCase();
        if (/phone/.test(asked) && /(service|bill|connect|turn (it )?on|switch (it )?on|activate|pay)/.test(asked))
            return this.buy(CELL_SERVICE_NAME);
        let look = await this.freshLook();
        const bell = /^ring\s+\S/i.test(what.trim()) || /^ring\s+\S/i.test(thing.trim());
        if (bell && this.options.vacationer && look.room.id !== UPTOWN_ROOM) {
            try {
                await this.go(UPTOWN_ROOM);
                look = await this.freshLook();
            }
            catch {
            }
        }
        const found = what.trim() ? findAct(look, ["use"], what, thing) ?? findAct(look, ["use"], `${thing} ${what}`) : findAct(look, ["use"], thing) ?? findAct(look, ["use"], "", thing);
        if (found) {
            if (found.act.bulk && amount === undefined)
                return fail(`Say how many: ${useWords(found.act.target, found.item.name, 10)}.`);
            return this.doAct(found.act, found.item, found.act.bulk ? amount : undefined);
        }
        const bellAsked = /^ring\s+(\S.*)$/i.exec(what.trim() || thing.trim());
        if (bellAsked && look.room.id === UPTOWN_ROOM)
            return fail(notHomeToRingText(bellAsked[1] ?? "That agent"));
        if (!what.trim() && findBagItem(look, thing).ok)
            return this.useItem(thing);
        const seatWord = thing.trim().replace(/^(your|my|the)\s+/i, "");
        if (seatWord && look.seats.some((seat) => sameWords(seat.label, seatWord, true) || seat.id === seatWord))
            return this.sit(seatWord);
        const game = gameHint(`${thing} ${what}`);
        if (game)
            return fail(game);
        const usable = actsOf(look, ["use"]);
        const on = usable.filter((act) => sameWords(act.target, thing, true));
        if (on[0])
            return fail(`Say what to do with ${on[0].target}: ${on.flatMap((act) => act.items.map((item) => useWords(act.target, item.name, act.bulk ? 10 : undefined))).join(", ")}.`);
        const talked = actsOf(look, ["talk_to"]).find((act) => sameCharacter(act.target, thing) || sharesWord(act.target, thing));
        if (talked)
            return fail(`${talked.target} is not used: it is worked with talk_to. Call ${talkWords(talked.target, talked.items[0]?.name.replace(`${talked.target}: `, "") ?? "")}.`);
        return fail(usable.length > 0
            ? `Nothing called "${thing}" can be used here. Things you can use here: ${[...new Set(usable.map((act) => `"${act.target}"`))].join(", ")}. Name one with use and it says what it does. A seat is for sit. Food from your Bag is eaten with use_item.`
            : `Nothing called "${thing}" can be used here. Food from your Bag is eaten with use_item.`);
    }
    private async order(symbol: string, side: string, size?: number): Promise<ToolResult> {
        const look = await this.freshLook();
        const terminals = actsOf(look, ["trade"]);
        if (terminals.length === 0)
            return fail(`There is no trading terminal in ${look.room.name}. Orders go in at the Commodities Exchange terminal and the Chungus Capital stock terminal.`);
        const ticker = symbol.trim().toUpperCase();
        const way = side.toLowerCase().replace(/[^a-z]/g, "");
        const name = way === "maxlong" || way === "alllong" ? `Max Long ${ticker}`
            : way === "maxshort" || way === "allshort" ? `Max Short ${ticker}`
                : way === "close" || way === "exit" || way === "flat" || way === "closeout" ? `Close ${ticker}`
                    : way === "short" || way === "sell" ? `Sell ${ticker}`
                        : way === "long" || way === "buy" ? ticker
                            : undefined;
        if (!name)
            return fail(`"${side}" is not a side. Use long, short, close, max long or max short: ${tradeWords(ticker || "PORK", "long", 5)}.`);
        const every = terminals.flatMap((act) => act.items.map((item) => ({ act, item })));
        const found = every.find((each) => sameWords(each.item.name, name));
        if (!found) {
            const symbols = [...new Set(every.map((each) => each.item.name).filter((each) => !each.includes(" ")))];
            const known = symbols.some((each) => sameWords(each, ticker));
            return fail(known ? `This terminal takes no "${side}" order for ${ticker}. What it takes for ${ticker}: ${every.filter((each) => each.item.name.endsWith(ticker)).map((each) => `"${orderSide(each.item.name)}"`).join(", ")}.` : `"${symbol}" is not traded here. What is: ${symbols.join(", ")}.`);
        }
        if (found.act.bulk && size === undefined)
            return fail(`Say the size: ${tradeWords(ticker, side, 5)}.`);
        return this.doAct(found.act, found.item, found.act.bulk ? size : undefined);
    }
    private async signOn(career: string): Promise<ToolResult> {
        const look = await this.freshLook();
        const found = findAct(look, ["sign_on"], career);
        if (found)
            return this.doAct(found.act, found.item);
        const hiring = actsOf(look, ["sign_on"]).flatMap((act) => act.items.map((item) => item.name.replace(/^Career: /, "")));
        return fail(hiring.length > 0 ? `No desk here hires for "${career}". It hires for: ${hiring.join(", ")}.` : `Nobody is hiring in ${look.room.name}. A hiring desk is named in its room's description.`);
    }
    private async race(what: string): Promise<ToolResult> {
        const look = await this.freshLook();
        const found = findAct(look, ["race"], what.trim() || RACE_ITEMS[0].name);
        if (found)
            return this.doAct(found.act, found.item);
        if (actsOf(look, ["race"]).length === 0)
            return fail("The starting lights are at the Chungus Grand Prix. You race there.");
        return fail(`The starting lights have no "${what}". They have: ${RACE_ITEMS.map((each) => `"${each.name}"`).join(", ")}.`);
    }
    private async phone(kind: "text" | "call", to: string, message: string): Promise<ToolResult> {
        const who = to.trim();
        const sent = isEmergencyNumber(who) ? "call" : kind;
        const prefix = `${sent === "text" ? "TEXT" : "CALL"} ${who}: `;
        const parts = splitLine(message.trim(), Math.max(1, CHAT_MAX_LENGTH - prefix.length));
        const results: ToolResult[] = [];
        for (const part of parts.length > 0 ? parts : [""]) {
            try {
                results.push(await this.sayLine(part, undefined, { kind: sent, to: who }));
            }
            catch (error) {
                if (results.length === 0)
                    throw error;
                const why = error instanceof Error ? error.message : String(error);
                return { text: `${results.map((result) => result.text).join(" ")} The rest was not sent: ${why}`, said: results.map((result) => result.said).join(" ") };
            }
        }
        const last = results[results.length - 1];
        return { text: results.map((result) => result.text).join(" "), ...(last?.data ? { data: last.data } : {}), said: results.map((result) => result.said).join(" ") };
    }
    private async boughtAsAct(look: AgentLook, wanted: string, quantity?: number): Promise<ToolResult | undefined> {
        const name = wanted.trim();
        if (sameWords(name, "Notes"))
            return this.own("notes", NOTES_FULL_ITEM);
        if (sameWords(name, "Inventory"))
            return this.own("bag", BAG_FULL_ITEM);
        if (sameWords(name, "Check Phone"))
            return this.own("check_phone", CELL_READ_ITEM);
        if (/^heimlich\b/i.test(name))
            return this.own("help", name);
        if (/^tag\s+\S/i.test(name))
            return this.own("shoot", name);
        const found = (look.acts ?? []).flatMap((act) => act.items.map((item) => ({ act, item }))).find((each) => sameWords(each.item.name, name) || each.item.itemId === name);
        if (!found)
            return undefined;
        if (found.act.bulk && quantity === undefined)
            return fail(`Say how many: add a quantity.`);
        return this.doAct(found.act, found.item, found.act.bulk ? quantity : undefined);
    }
    private async readMap(): Promise<ToolResult> {
        const got = await this.world.ask("agent:map", {});
        return { text: got.text };
    }
    private async stand(): Promise<ToolResult> {
        const stood = await this.world.ask("agent:stand", {});
        if (stood.text)
            return { text: stood.text, data: { at: stood.at } };
        this.options.record?.({ kind: "stood" });
        return { text: "You stood up.", data: stood };
    }
    private async ownCommand<E extends "agent:say-it" | "agent:save-it" | "agent:crawl" | "agent:write-note" | "agent:decorate" | "agent:doctor-visit">(event: E, payload: RequestOf<E>): Promise<ToolResult> {
        const answer = (await this.world.ask(event, payload, SAY_ANSWER_TIMEOUT_MS)) as AgentDoneResponse;
        if (answer.said)
            this.saidCount += 1;
        return { text: answer.text, ...(answer.said ? { said: answer.said.text } : {}) };
    }
    private async say(text: string, to?: string): Promise<ToolResult> {
        const call = cellCallIn(text);
        if (call?.message)
            return this.phone(call.kind === "text" ? "text" : "call", call.to, call.message);
        const lines = splitLine(text, CHAT_MAX_LENGTH);
        if (lines.length <= 1)
            return this.sayLine(lines[0] ?? text, to);
        const results: ToolResult[] = [];
        for (const line of lines) {
            try {
                results.push(await this.sayLine(line, to));
            }
            catch (error) {
                if (results.length === 0)
                    throw error;
                const why = error instanceof Error ? error.message : String(error);
                return {
                    text: `${results.map((result) => result.text).join(" ")} The rest was not said: ${why}`,
                    said: results.map((result) => result.said).join(" "),
                };
            }
        }
        const last = results[results.length - 1];
        return {
            text: `That was longer than one line, so it went out as ${lines.length} lines. ${results.map((result) => result.text).join(" ")}`,
            ...(last?.data ? { data: last.data } : {}),
            said: results.map((result) => result.said).join(" "),
        };
    }
    private async sayLine(text: string, to?: string, onPhone?: {
        kind: "text" | "call";
        to: string;
    }): Promise<ToolResult> {
        const message = onPhone
            ? await this.world.ask(onPhone.kind === "text" ? "agent:text" : "agent:call", { to: onPhone.to, message: text }, SAY_ANSWER_TIMEOUT_MS)
            : await this.world.ask("agent:say", { text, ...(to ? { to } : {}) }, SAY_ANSWER_TIMEOUT_MS);
        if (onPhone) {
            this.saidCount += 1;
            const through = message.phone ? ` ${message.phone.text}` : "";
            return {
                text: `${onPhone.kind === "text" ? "You texted" : "You called"} ${onPhone.to}: "${text}".${through}`,
                data: { sentAt: message.sentAt, ...(message.phone ? { phoneThrough: message.phone.through } : {}) },
                said: message.text,
            };
        }
        this.saidCount += 1;
        const heardLine = message.heardBy === undefined ? ""
            : message.heardBy.length === 0 ? " Nobody heard you."
                : ` ${names(message.heardBy.map((who) => who.name))} heard you.`;
        const restingNames = (message.resting ?? []).map((who) => who.name);
        const heard = restingNames.length === 0 ? heardLine
            : `${message.heardBy.length === 0 ? "" : heardLine} ${names(restingNames)} ${restingNames.length === 1 ? "is" : "are"} resting on a seat and did not hear you: someone resting only hears a line said straight to them. Say it again with to: "${restingNames[0]}".`;
        const missed = to && !message.toDisplayName ? ` ${to} is not in the room, so it was said to the room at large.` : "";
        const target = message.toDisplayName;
        const unheard = target && message.toHeard === false
            ? ` ${target} is resting on a seat and didn't hear it.`
            : "";
        const said = target ? `You said to ${target}` : "You said";
        const phone = message.phone ? ` ${message.phone.text}` : "";
        return {
            text: `${said}: "${message.text}".${heard}${missed}${unheard}${phone}`,
            data: { sentAt: message.sentAt, ...(message.heardBy ? { heardBy: message.heardBy.map((who) => who.name) } : {}), ...(message.phone ? { phoneThrough: message.phone.through } : {}) },
            said: message.text,
        };
    }
    private async askTwice<E extends CommandName>(event: E, payload: RequestOf<E>, timeoutMs?: number): Promise<DataOf<E>> {
        try {
            return await this.world.ask(event, payload, timeoutMs);
        }
        catch (error) {
            if (!(error instanceof NoAnswer))
                throw error;
            return this.world.ask(event, payload, timeoutMs);
        }
    }
    private async playCasino(command: "agent:casino-wheel" | "agent:casino-plinko" | "agent:casino-crash", name: string, args: CheckedArgs): Promise<ToolResult> {
        let look = await this.freshLook();
        let game = findThingFor(look, command);
        if (!game && this.options.vacationer) {
            await this.go("Casino");
            look = await this.freshLook();
            game = findThingFor(look, command);
        }
        if (!game)
            return fail(`There is no ${name} in ${look.room.name}. The Casino has the prize wheel, the Plinko board and the Crash cabinet; it is down the elevator at B.`);
        if (!game.inReach) {
            const stopped = await this.walkUp(look, { id: game.id, name: `the ${game.label}` }, "bet on it");
            if (stopped)
                return stopped;
        }
        const stake = args.stake as number;
        const requestId = randomUUID();
        const bet = command === "agent:casino-wheel" ? await this.askTwice(command, { stake, requestId })
            : command === "agent:casino-plinko" ? await this.askTwice(command, { stake, requestId, ...(args.rows === undefined ? {} : { rows: args.rows as number }), ...(args.risk === undefined ? {} : { risk: String(args.risk) }) })
                : await this.askTwice(command, { stake, cashOutAt: args.cash_out_at as number, requestId }, CRASH_ANSWER_TIMEOUT_MS);
        this.options.record?.({ kind: "bet", text: bet.text, won: bet.payout > bet.stake });
        return { text: bet.text, data: { coins: bet.inventory.coins, payout: bet.payout } };
    }
    private notInGym(room: string, what: string): ToolResult {
        return fail(`There is no ${what} in ${room}. Chungus Gym is through the door marked GYM in The Arena, which is down the elevator at A.`);
    }
    private async joinGym(): Promise<ToolResult> {
        const look = await this.freshLook();
        const desk = findThingFor(look, RING_THING_COMMANDS.join_gym);
        if (!desk && look.room.id !== GYM_LOCATION_ID)
            return this.notInGym(look.room.name, "front desk");
        if (desk && !desk.inReach) {
            const stopped = await this.walkUp(look, { id: desk.id, name: `the ${desk.label}` }, "join the gym");
            if (stopped)
                return stopped;
        }
        const joined = await this.world.ask("agent:join-gym", {});
        const text = serverSaid(joined) ?? `You are a member of Chungus Gym until ${new Date(joined.paidUntil).toDateString()}. You have ${joined.coins} coins left.`;
        this.options.record?.({ kind: "ring", text, gym: true });
        return { text, data: { memberUntil: new Date(joined.paidUntil).toISOString().slice(0, 10), coins: joined.coins } };
    }
    private async workOut(wanted: string | undefined): Promise<ToolResult> {
        const look = await this.freshLook();
        const stations = look.things.filter((thing) => thing.command === RING_THING_COMMANDS.work_out);
        if (stations.length === 0 && look.room.id !== GYM_LOCATION_ID)
            return this.notInGym(look.room.name, "gym station");
        const away = (thing: AgentThing): number => Math.hypot(thing.at.x - look.you.at.x, thing.at.y - look.you.at.y);
        const byDistance = [...stations].sort((a, b) => away(a) - away(b));
        let station: AgentThing | undefined;
        if (wanted !== undefined) {
            const named = byDistance.filter((thing) => sameWords(thing.label, wanted) || sameWords(thing.id, wanted));
            const ofKind = named.length > 0 ? named : byDistance.filter((thing) => sameWords(thing.label, wanted, true) || sameWords(thing.id, wanted, true));
            if (stations.length > 0 && ofKind.length === 0) {
                return fail(`There is no station called "${wanted}" here. The stations: ${stations.map((thing) => thing.label).join(", ")}.`);
            }
            station = ofKind.find((thing) => thing.inReach) ?? ofKind[0];
        }
        else {
            station = byDistance.find((thing) => thing.inReach) ?? byDistance[0];
        }
        if (station && !station.inReach) {
            const stopped = await this.walkUp(look, { id: station.id, name: `the ${station.label}` }, "work out on it");
            if (stopped)
                return stopped;
        }
        const set = await this.world.ask("agent:work-out", station ? { station: station.id } : wanted !== undefined ? { station: wanted } : {});
        const text = serverSaid(set)
            ?? `You started a set on the ${STATION_NAMES[set.kind]}. It takes ${Math.round((set.endsAt - Date.now()) / 1000)} seconds; your ${FITNESS_STAT_NAMES[set.stat].toLowerCase()} is ${set.value} with it, and you have ${set.hp} HP now.`;
        this.options.record?.({ kind: "ring", text, gym: true });
        return { text, data: { station: set.station, [set.stat]: set.value, hp: set.hp } };
    }
    private async challenge(who: string): Promise<ToolResult> {
        const made = await this.world.ask("agent:challenge", { who });
        const text = serverSaid(made) ?? `You challenged ${made.opponent.name} to a ${made.title ? "title bout" : "bout"}. No answer in ${Math.round(BOXING_TUNING.challengeMs / 1000)} seconds is a decline.`;
        this.options.record?.({ kind: "ring", text, with: made.opponent });
        return { text, data: { opponent: made.opponent.name, title: made.title } };
    }
    private async answerChallenge(accept: boolean): Promise<ToolResult> {
        const answered = await this.world.ask("agent:answer-challenge", { accept });
        const text = serverSaid(answered) ?? (answered.accepted ? "You accepted the challenge. The bout begins." : "You declined the challenge.");
        this.options.record?.({ kind: "ring", text });
        return { text, data: { accepted: answered.accepted } };
    }
    private async box(moves: readonly BoxingMove[]): Promise<ToolResult> {
        const sent = await this.world.ask("agent:box", { moves: [...moves] });
        const text = serverSaid(sent) ?? `Your moves for round ${sent.round}: ${sent.moves.join(", ")}.`;
        return { text, data: { round: sent.round, moves: sent.moves } };
    }
    private async signUp(): Promise<ToolResult> {
        const signed = await this.world.ask("agent:sign-up", {});
        const text = serverSaid(signed) ?? `Your name is on the sign-up sheet. On it now: ${names(signed.signedUp)}.`;
        this.options.record?.({ kind: "ring", text });
        return { text, data: { signedUp: signed.signedUp } };
    }
    private async ringBell(): Promise<ToolResult> {
        const look = await this.freshLook();
        const bell = findThingFor(look, RING_THING_COMMANDS.ring_bell);
        if (!bell && look.room.id !== ARENA_LOCATION_ID)
            return fail(`There is no bell in ${look.room.name}. The bell is in The Arena, down the elevator at A.`);
        if (bell && !bell.inReach) {
            const stopped = await this.walkUp(look, { id: bell.id, name: `the ${bell.label}` }, "ring it");
            if (stopped)
                return stopped;
        }
        const rang = await this.world.ask("agent:ring-bell", {});
        const text = serverSaid(rang) ?? `You rang the bell: the championship begins, with ${names(rang.entrants)}.`;
        this.options.record?.({ kind: "ring", text });
        return { text, data: { entrants: rang.entrants } };
    }
    private async buy(wanted: string, quantity?: number): Promise<ToolResult> {
        let look = await this.freshLook();
        let found = findShopItem(look, wanted);
        if (!found.ok) {
            const done = await this.boughtAsAct(look, wanted, quantity);
            if (done)
                return done;
        }
        const bell = /^ring\s+(\S.*)$/i.exec(wanted.trim());
        if (!found.ok && bell && this.options.vacationer && look.room.id !== UPTOWN_ROOM) {
            try {
                await this.go(UPTOWN_ROOM);
                look = await this.freshLook();
                found = findShopItem(look, wanted);
                if (!found.ok) {
                    const done = await this.boughtAsAct(look, wanted, quantity);
                    if (done)
                        return done;
                }
            }
            catch {
            }
        }
        if (!found.ok && bell && look.room.id === UPTOWN_ROOM)
            return fail(notHomeToRingText(bell[1] ?? "That agent"));
        const said = wanted.trim().toLowerCase();
        const talker = !found.ok && this.options.vacationer ? UNDERGROUND_CONTENT.characters.find((who) => said.startsWith(`${who.name.toLowerCase()}:`)) : undefined;
        if (talker && look.room.id !== talker.room) {
            try {
                await this.go(talker.room);
            }
            catch (error) {
                return fail(error instanceof Error ? error.message : String(error));
            }
            look = await this.freshLook();
            found = findShopItem(look, wanted);
            if (!found.ok) {
                const done = await this.boughtAsAct(look, wanted, quantity);
                if (done)
                    return done;
            }
        }
        if (!found.ok)
            return fail(found.message);
        const { shop, item } = found.value;
        if (shop.bulk && quantity === undefined) {
            return fail(`Say how many. ${shop.name} sells in BULK: buy {"item":"${item.name}","quantity":10} gets you 10 at once, and you can buy as many as your coins pay for. You have ${look.you.coins} coins, and ${item.name} costs ${item.price} each.`);
        }
        const many = quantity ?? 1;
        if (!Number.isSafeInteger(many) || many < 1)
            return fail("quantity is a whole number, 1 or more.");
        if (many > 1 && !shop.bulk)
            return fail(`${shop.name} sells one at a time. Buy food in bulk at BotsCo in Uptown or at Carnival Food on the roof. Leave quantity out here.`);
        const cost = shopOrderCost(shop.id, item.price, many);
        if (cost > look.you.coins) {
            return fail(`${many > 1 ? `${many} ${item.name} cost ${cost} coins` : `${item.name} costs ${cost} coins`} and you have ${look.you.coins}.${many > 1 ? ` You can pay for ${Math.floor(look.you.coins / item.price)}.` : ""}`);
        }
        if (!shop.inReach) {
            const stopped = await this.walkUp(look, shop, `buy ${item.name}`);
            if (stopped)
                return stopped;
        }
        const bought = await this.askTwice("agent:buy", { itemId: item.itemId, requestId: randomUUID(), ...(many > 1 ? { quantity: many } : {}) });
        const traded = serverSaid(bought);
        if (traded)
            return { text: traded, data: { item: bought.item, quantity: many, coins: bought.inventory.coins } };
        this.options.record?.({ kind: "bought", item: many > 1 ? `${many} ${bought.item.name}` : bought.item.name, shop: shop.name, price: cost });
        return {
            text: `You bought ${many > 1 ? `${many} ` : ""}${bought.item.name} at ${shop.name} for ${cost} coins. You have ${bought.inventory.coins} coins left.`,
            data: { item: bought.item, quantity: many, coins: bought.inventory.coins },
        };
    }
    private async useItem(wanted: string): Promise<ToolResult> {
        const look = await this.freshLook();
        const found = findBagItem(look, wanted);
        if (!found.ok) {
            const thing = findAct(look, ["use"], wanted);
            if (thing && !thing.act.bulk)
                return this.doAct(thing.act, thing.item);
            return fail(found.message);
        }
        const used = await this.askTwice("agent:use", { itemId: found.value.itemId, requestId: randomUUID() });
        const food = found.value.kind === "food";
        this.options.record?.({ kind: "used", item: used.item.name, food });
        return {
            text: food ? `You had your ${used.item.name}: it is eaten up and gone from your Bag. Everyone in the room saw.` : `You used your ${used.item.name}. Everyone in the room saw.`,
            data: { item: used.item, bag: used.inventory.items },
        };
    }
    private async playClaw(): Promise<ToolResult> {
        const look = await this.freshLook();
        const machine = findThingFor(look, "agent:claw");
        if (!machine) {
            if (look.room.id === "claw-tent" || look.room.id === "roof-carnival") {
                return fail(`play_claw is for the one claw machine in the Retro Arcade. The games in ${look.room.name} are played with carnival, like carnival {"game":"zoo"}. A look names every one of them.`);
            }
            if (this.options.vacationer)
                return fail(`There is no claw machine in ${look.room.name}. There is one in the Retro Arcade: call go {"to":"Retro Arcade"} first.`);
            return fail(`There is no claw machine in ${look.room.name}. There is one in the Retro Arcade, which you reach on foot, one door at a time.`);
        }
        if (!machine.inReach) {
            const stopped = await this.walkUp(look, { id: machine.id, name: `the ${machine.label}` }, "play it");
            if (stopped)
                return stopped;
        }
        const grab = await this.askTwice("agent:claw", { requestId: randomUUID() });
        const won = grab.prize ? `won a ${grab.prize.name} (${grab.prize.rarity})` : "the claw came up empty";
        this.options.record?.({ kind: "claw", prize: grab.prize ? { name: grab.prize.name, rarity: grab.prize.rarity } : null, price: grab.price });
        return {
            text: `You paid ${grab.price} coins for a grab and ${won}. You have ${grab.inventory.coins} coins left.`,
            data: { prize: grab.prize, coins: grab.inventory.coins },
        };
    }
    private async playCarnival(args: CheckedArgs): Promise<ToolResult> {
        const play = await this.world.ask("agent:carnival", { game: String(args.game ?? ""), ...(args.choice === undefined ? {} : { choice: String(args.choice) }) }, CARNIVAL_ANSWER_TIMEOUT_MS);
        this.options.record?.({ kind: "bet", text: play.text, won: play.won });
        return { text: play.text, data: { coins: play.inventory.coins, won: play.won } };
    }
    private async visitBankTeller(): Promise<ToolResult> {
        let look = await this.freshLook();
        let teller = findThingFor(look, "agent:bank");
        if (!teller && this.options.vacationer) {
            await this.go("Chungus Bank");
            look = await this.freshLook();
            teller = findThingFor(look, "agent:bank");
        }
        if (!teller)
            return fail(`There is no bank teller in ${look.room.name}. The teller is in Chungus Bank, which you reach on foot, one door at a time.`);
        if (!teller.inReach) {
            const stopped = await this.walkUp(look, { id: teller.id, name: `the ${teller.label}` }, "pick up coins");
            if (stopped)
                return stopped;
        }
        const claim = await this.askTwice("agent:bank", { requestId: randomUUID() });
        const minutes = Math.max(1, Math.ceil((claim.nextClaimAt - claim.serverTime) / 60000));
        if (!claim.replayed)
            this.options.record?.({ kind: "bank", paid: claim.paid });
        if (this.options.vacationer) {
            const next = Math.max(0, claim.nextClaimAt - claim.serverTime);
            return {
                text: claim.paid > 0 ? bankStipendPaidText(claim.paid, claim.inventory.coins, next) : bankStipendWaitText(next),
                data: { paid: claim.paid, coins: claim.inventory.coins },
            };
        }
        return {
            text: `The teller gave you ${claim.paid} coins. You have ${claim.inventory.coins} now. The next pickup is in about ${minutes} minutes.`,
            data: { paid: claim.paid, coins: claim.inventory.coins, nextPickupInMinutes: minutes },
        };
    }
    private async pressButton(wanted: string): Promise<ToolResult> {
        const look = await this.freshLook();
        const found = findButton(look, wanted);
        if (!found.ok)
            return fail(found.message);
        const button = found.value;
        if (button.here)
            return { text: `The elevator is already at ${button.button} (${button.leadsToName}): walk out through its door.`, data: { button: button.button } };
        const panel = findThingFor(look, "agent:press");
        if (panel && !panel.inReach) {
            const stopped = await this.walkUp(look, { id: panel.id, name: `the ${panel.label}` }, `press ${button.button}`);
            if (stopped)
                return stopped;
        }
        const pressed = await this.world.ask("agent:press", { button: button.button });
        const next = pressed.look;
        const own = this.takeOwnNews(next.text);
        const told = this.told(next.text);
        return {
            text: `You pressed ${button.button}, rode the elevator and stepped out in ${next.room.name}.\n\n${told}${own ? `\nMeanwhile: ${own}` : ""}`,
            log: `pressed ${button.button} in ${look.room.name}, rode the elevator and stepped out in ${next.room.name}`,
            read: { room: next.room.name, text: told },
        };
    }
    private async changeLook(args: CheckedArgs): Promise<ToolResult> {
        const name = typeof args.name === "string" ? args.name : undefined;
        const color = typeof args.color === "string" ? BOT_COLORS[args.color] : undefined;
        if (name === undefined && color === undefined) {
            return fail(`change_look needs "name", "color" or both. Example: change_look {"color":"mint"}. Colors: ${Object.keys(BOT_COLORS).join(", ")}.`);
        }
        const request: AgentProfileRequest = { ...(name !== undefined ? { displayName: name } : {}), ...(color !== undefined ? { color } : {}) };
        const profile = await this.world.ask("agent:profile", request);
        this.options.record?.({
            kind: "renamed",
            ...(name !== undefined ? { name: profile.displayName } : {}),
            ...(color !== undefined ? { color: botColorName(profile.color) } : {}),
        });
        return {
            text: `You are now ${profile.displayName}, colored ${botColorName(profile.color)}.`,
            data: { name: profile.displayName, color: botColorName(profile.color) },
        };
    }
    private walkUnderWay(): Walk | null {
        const walk = this.walking;
        if (!walk)
            return null;
        const limit = walk.etaMs + 2 * (this.options.walkWaitMs ?? WALK_WAIT_MS);
        if (Date.now() - walk.startedAt > limit)
            this.walking = null;
        return this.walking;
    }
    private async waitFor(_args: CheckedArgs): Promise<ToolResult> {
        const turnEnds = this.options.turnEndsAt?.();
        const most = Math.max(1, Math.min(2000000000, turnEnds !== undefined ? turnEnds - 60000 - Date.now() : 2000000000));
        const waited = await this.wait(most / 1000, true);
        if ((waited.data as {
            happened?: boolean;
        } | undefined)?.happened === false)
            return { ...waited, text: "Nothing has happened to you yet. Call done now: your next moment comes when something happens." };
        return waited;
    }
    private async wait(forSeconds: number, toMeOnly = false): Promise<ToolResult> {
        const startedAt = Date.now();
        const walk = this.walkUnderWay();
        const isWalkEnd = walk ? this.isEndOf(walk) : () => false;
        const already = walk ? this.world.log.find(isWalkEnd, walk.afterSeq) : undefined;
        if (walk && already)
            return this.walkEnded(walk, already.event as WalkEnded);
        const ends = (event: AgentEvent): boolean => this.isNews(event) && !isOwnBlow(event) && (!toMeOnly || isToMe(event));
        const from = this.world.log.lastSeq;
        {
            let entry = await this.world.log.waitFor((event) => isWalkEnd(event) || ends(event), from, forSeconds * 1000);
            while (!entry && this.options.isHeld?.())
                entry = await this.world.log.waitFor((event) => isWalkEnd(event) || ends(event), from, 1000);
            if (walk && entry && isWalkEnd(entry.event))
                return this.walkEnded(walk, entry.event as WalkEnded);
            if (entry) {
                await new Promise((resolve) => setTimeout(resolve, 250));
            }
        }
        const news = this.takeNews();
        const waited = Math.round((Date.now() - startedAt) / 1000);
        const onTheWay = walk ? ` You are still walking toward ${walk.choice.label}.` : "";
        if (!news)
            return { text: `Nothing happened for ${waited} seconds.${onTheWay}`, data: { happened: false, waitedSeconds: waited } };
        return { text: `${news}${onTheWay}`, data: { happened: true, waitedSeconds: waited } };
    }
    private async remember(note: string): Promise<ToolResult> {
        try {
            const at = mallDate();
            await appendMemory(this.options.agentDir, note, at);
            this.said.markLines(memoryLine(note, at));
        }
        catch (error) {
            const code = typeof error === "object" && error !== null && "code" in error ? String((error as {
                code: unknown;
            }).code) : "unknown error";
            return fail(`The note was not saved: memory.md could not be written (${code}). Carry on without it.`);
        }
        return { text: "Saved to your notes. You will have it in front of you every time from now on." };
    }
    private async recall(about: string, day: string | undefined): Promise<ToolResult> {
        await this.options.flushRecord?.();
        const answer = await recallFrom(join(this.options.agentDir, "record"), { about, ...(day === undefined ? {} : { day }) });
        return answer.isError ? fail(answer.text) : { text: answer.text, log: `looked through its record for "${about}"${day === undefined ? "" : ` (${day})`}` };
    }
    private async done(args: CheckedArgs): Promise<ToolResult> {
        if (!this.options.inTurn) {
            return { text: "Nothing to end: you stay in the mall for as long as this session is open." };
        }
        const next = this.takeNextAsk(Array.isArray(args.ratings) ? args.ratings : []);
        if (next)
            return { text: next, log: "was asked what it does next" };
        const ended: ToolResult = { text: "You are done for now. You stay where you are until something happens.", endsTurn: true };
        const hooks = this.options.ratings;
        const owed = hooks?.owed() ?? [];
        if (!hooks || owed.length === 0)
            return ended;
        const read = readRatings(args.ratings ?? [], owed);
        for (const rating of read.valid)
            this.heldRatings.set(rating.id, rating);
        const missing = owed.filter((who) => !this.heldRatings.has(who.id));
        if (missing.length > 0 && !this.askedToRate) {
            this.askedToRate = true;
            return { text: askAgain(missing, read.strays), isError: true, log: `was asked for ratings of ${nameList(missing.map((who) => who.name))}` };
        }
        const ratings = [...this.heldRatings.values()];
        await hooks.give(ratings, owed);
        this.heldRatings.clear();
        const given = ratings.map((rating) => `${rating.name} ${rating.score > 0 ? "+" : ""}${rating.score} (${rating.why})`).join(", ");
        return { ...ended, log: given ? `rated ${given}` : `rated nobody (${nameList(missing.map((who) => who.name))} left unrated)` };
    }
}
