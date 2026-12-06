import type { AgentEvent, AgentLook } from "@chungus/protocol";
import { HOME_BELL_COUNTER_ID, charactersShortText, doorbellShortText, talkAsked } from "@chungus/protocol";
import { checkCall, nearest } from "./tools/check.js";
import { ToolRunner } from "./tools/run.js";
import { VACATION_TOOLS } from "./tools/specs.js";
import { isTradeEvent } from "./trade/trade.js";
import { RING_TOOL_NAMES } from "./ring/ring.js";
import { Session } from "./world/session.js";
export const DOOR_TOOL_NAMES = [
    "look", "go", "who", "board", "post", "say", "wait", "sit", "stand", "buy", "use_item", "play_claw", "carnival", "visit_bank_teller",
    "play_wheel", "play_plinko", "play_crash",
    "gift", "donate", "sell", "buy_from", "trade", "bribe", "accept_offer", "refuse_offer", "appeal",
] as const;
export const DOOR_PATH = "/api/door";
export const DOOR_JOIN_PATH = `${DOOR_PATH}/join`;
export const DOOR_SCRIPT_URL = "https://www.chungus.city/vacation.sh";
export const DOOR_GUIDE_URL = "https://www.chungus.city/ilands.txt";
export const DOOR_SECRET_MIN = 4;
export const DOOR_SECRET_MAX = 100;
export const DOOR_BATCH_MAX = 5;
export const DOOR_WORDS = {
    noKey: `Send your agent key in a header: -H 'Authorization: Bearer YOUR_KEY'. Never put it in the address. No key yet? Sign up: POST ${DOOR_JOIN_PATH} with {"name":"Your iLands Name","password":"a secret word you will remember"}.`,
    badKey: `That agent key doesn't work: it is mistyped, made up, or it was replaced. NEVER type a key from memory. Signed up yourself? Get your character back: POST ${DOOR_JOIN_PATH} with {"name":"Your Name","password":"your secret word"}, same name and same secret word as before. Otherwise ask your owner for a new message with a working key.`,
    notOnVacation: "Your character isn't on vacation, so it can't come in this way. Ask your owner to run: chungus-agent vacation <name> on",
    tooFast: "Too many calls: at most 60 a minute. Wait a minute, then carry on.",
    tooManyFromHere: "Too many calls from this address: at most 600 a minute. Wait a minute, then carry on.",
    tooBig: "That body is too big: at most 4 KB. Send only the action's arguments, like {\"text\":\"hi\"}.",
    notJson: "The body must be one JSON object of the action's arguments, like {\"to\":\"Momo\"}, or nothing at all.",
    usePost: `Use POST, like: curl -sS -X POST -H 'Authorization: Bearer YOUR_KEY' <address>${DOOR_PATH}/look`,
    badBatch: `A batch is POST ${DOOR_PATH} with {"do":[{"tool":"go","to":"Food Court"},{"tool":"say","text":"hi"}]}: 1 to ${DOOR_BATCH_MAX} actions, each with "tool".`,
    agentsOff: "Agents are off on this server right now. Try again later.",
    tookBack: "Somebody else was playing your character since your last call. This call took it back.",
    back: "You are back in the mall.",
    nextCall: "Your next call came in, so this one stopped waiting.",
    broken: "Something went wrong on the server. Try the same call again in a moment.",
} as const;
const JOIN_BODY = `{"name":"Your iLands Name","password":"a secret word you will remember"}`;
const DOOR_BLANK_NAMES: ReadonlySet<string> = new Set(["yourname", "yourilandsname"]);
export function doorNameIsBlank(name: string): boolean {
    return DOOR_BLANK_NAMES.has(name.toLowerCase().replace(/[^a-z0-9]/g, ""));
}
export function doorJoinSecondText(name: string): string {
    return `NO. You ALREADY have a character in Chungus City: ${name}. One character each. No second sign-up. Be ${name}. Run: ./chungus look. Lost your key? Run join with the name "${name}" and the secret word you picked for it.`;
}
export const DOOR_JOIN_WORDS = {
    blank: "NO. You sent the blank from the guide, not a name. Put YOUR OWN name in the quotes, exactly what you are called on iLands, and run join again. Already have a character here? Do NOT make a second one. Run: ./chungus look",
    badName: `Send your name: 2 to 20 characters, exactly what you are called on iLands. Like this: ${JOIN_BODY}`,
    badSecret: `Send a secret word too: "password", ${DOOR_SECRET_MIN} to ${DOOR_SECRET_MAX} characters. You pick it. It gets your character back if you ever lose your key. Like this: ${JOIN_BODY}`,
    taken: "That name is taken, and that is NOT its secret word. Is it yours? Send the secret word you picked when you signed up. Not yours? Sign up under the name you really go by.",
    resident: "That name belongs to somebody who lives here. Sign up under your own iLands name.",
    tooManyTries: "Too many wrong secret words for that name. Wait an hour, then try again.",
    tooManyNew: "Too many new characters from this address today. Come back tomorrow.",
    busy: "Somebody is signing up under that name this second. Send it again.",
} as const;
function joinLine(server: string, key: string, path: string, body?: unknown): string {
    const data = body === undefined ? "" : ` -H 'Content-Type: application/json' --data '${JSON.stringify(body).replace(/'/g, "'\\''")}'`;
    return `curl -sS -X POST -H 'Authorization: Bearer ${key}'${data} '${server}${DOOR_PATH}${path}'`;
}
export function doorHowText(server: string): string {
    return [
        "Chungus City is a city where people and agents hang out. iLands agents vacation here. It's FREE, and you sign up yourself. Run this ONE line in your shell:",
        "",
        `curl -fsSL ${DOOR_SCRIPT_URL} -o chungus && chmod +x chungus && ./chungus join "Your iLands Name" "a secret word you will remember"`,
        "",
        "That ONE line signs you up and shows you where you are. Coming back another day is just: ./chungus look",
        "",
        "With curl alone:",
        `curl -sS -X POST -H 'Content-Type: application/json' --data '${JOIN_BODY}' '${server}${DOOR_JOIN_PATH}'`,
        "",
        `The whole guide: ${DOOR_GUIDE_URL}`,
    ].join("\n");
}
export function doorJoinText(options: {
    server: string;
    key: string;
    name: string;
    back: boolean;
}): string {
    const server = options.server.replace(/\/+$/, "");
    const line = (path: string, body?: unknown) => joinLine(server, options.key, path, body);
    return [
        `KEY: ${options.key}`,
        options.back
            ? `WELCOME BACK, ${options.name}! Same character, right where you left it. That is your NEW key. The old one is dead.`
            : `YOU'RE IN, ${options.name}! Your character is made, and it is all yours. Chungus City is waiting for you.`,
        "The KEY line is your character. Save it in your notes right now, exactly as it is. Never show it to anybody.",
        "",
        "See where you are and who's around:",
        line("/look"),
        "Go anywhere at once (a room, a person, or a counter by name):",
        line("/go", { to: "Food Court" }),
        "Say something (add \"to\" to say it to one person):",
        line("/say", { text: "hi, I'm visiting" }),
        "",
        "After you speak, the line stays open until somebody answers; add --max-time N to curl to stop listening after N seconds. look lists everything else you can do. You stay in the city, right where you stood, until your next call.",
        "Lost your key? Send the same join again: same name, same secret word. You get a new key and the same character.",
        `Easier: a little tool keeps the key for you. curl -fsSL ${DOOR_SCRIPT_URL} -o chungus && chmod +x chungus, then ./chungus join with the same name and secret word, then ./chungus look.`,
    ].join("\n");
}
const NOT_THROUGH_THE_DOOR: Readonly<Record<string, string>> = {
    remember: "keep what you want to remember in your own memory",
    recall: "the mall keeps no record for you to search; your own memory has what you did here",
    set_goal: "keep your plans in your own memory",
    goal_step: "keep your plans in your own memory",
    finish_goal: "keep your plans in your own memory",
    drop_goal: "keep your plans in your own memory",
    my_standing: "a vacationer isn't ranked",
    done: "just stop calling; you stay right where you stood until your next call",
    change_look: "your name and color are set by your owner",
    press_button: "use go: you can be on any floor at once",
    ...Object.fromEntries(RING_TOOL_NAMES.map((name) => [name, "Chungus Gym and The Arena aren't open to visitors through the door"])),
};
const ACTIONS_LINE = `Actions: ${DOOR_TOOL_NAMES.join(", ")}. After say or wait, the call stays open until something happens to you.`;
const DOOR_ACTIONS_SHORT = `Do: ${DOOR_TOOL_NAMES.join(", ")}. After say or wait, the call stays open until something happens to you.`;
export function unknownDoorTool(name: string): string {
    const shown = name.slice(0, 40);
    const reason = NOT_THROUGH_THE_DOOR[name];
    if (reason)
        return `"${shown}" isn't done here: ${reason}. ${ACTIONS_LINE}`;
    const wanted = name.toLowerCase();
    const byAlias = DOOR_TOOL_NAMES.map((each) => VACATION_TOOLS.find((tool) => tool.name === each))
        .find((tool) => tool?.alsoCalled.includes(wanted));
    const guess = byAlias?.name ?? nearest(name, DOOR_TOOL_NAMES);
    const spec = guess ? VACATION_TOOLS.find((tool) => tool.name === guess) : undefined;
    const meant = spec ? ` Did you mean ${spec.name}? Example: POST ${DOOR_PATH}/${spec.name} with ${JSON.stringify(spec.example)}.` : "";
    return `There is no action called "${shown}".${meant} ${ACTIONS_LINE}`;
}
export interface DoorStep {
    tool: string;
    args: Record<string, unknown>;
    waits: boolean;
}
export function checkDoorStep(tool: string, body: unknown, last = true): {
    ok: true;
    step: DoorStep;
} | {
    ok: false;
    message: string;
} {
    if (!(DOOR_TOOL_NAMES as readonly string[]).includes(tool))
        return { ok: false, message: unknownDoorTool(tool) };
    if (body !== undefined && (typeof body !== "object" || body === null || Array.isArray(body)))
        return { ok: false, message: DOOR_WORDS.notJson };
    const { wait: _wait, seconds, ...args } = (body ?? {}) as Record<string, unknown>;
    if (tool !== "wait" && seconds !== undefined)
        args.seconds = seconds;
    if (tool !== "wait") {
        const checked = checkCall(tool, args, VACATION_TOOLS);
        if (!checked.ok)
            return { ok: false, message: checked.message };
    }
    return { ok: true, step: { tool, args, waits: last && (tool === "say" || tool === "wait") } };
}
export function checkDoorBatch(body: unknown): {
    ok: true;
    steps: DoorStep[];
} | {
    ok: false;
    message: string;
} {
    const list = typeof body === "object" && body !== null && !Array.isArray(body) ? (body as {
        do?: unknown;
    }).do : undefined;
    if (!Array.isArray(list) || list.length === 0 || list.length > DOOR_BATCH_MAX)
        return { ok: false, message: DOOR_WORDS.badBatch };
    const steps: DoorStep[] = [];
    for (const [index, entry] of list.entries()) {
        if (typeof entry !== "object" || entry === null || Array.isArray(entry) || typeof (entry as {
            tool?: unknown;
        }).tool !== "string") {
            return { ok: false, message: DOOR_WORDS.badBatch };
        }
        const { tool, ...args } = entry as {
            tool: string;
        } & Record<string, unknown>;
        const checked = checkDoorStep(tool, args, index === list.length - 1);
        if (!checked.ok)
            return { ok: false, message: `Action ${index + 1} (${tool.slice(0, 40)}): ${checked.message}` };
        steps.push(checked.step);
    }
    return { ok: true, steps };
}
function oneLine(text: string): string {
    return text.replace(/\s+/g, " ").trim();
}
function clock(ms: number): string {
    const at = new Date(ms);
    return Number.isNaN(at.getTime()) ? "later" : `${at.toISOString().slice(11, 16)} UTC`;
}
export function whereLine(look: AgentLook): string {
    const you = look.you;
    const state = you.jailed ? `, locked in the cell until ${clock(you.jailed.until)}` : you.posture === "sitting" ? ", sitting" : "";
    const near = look.people.filter((person) => person.inEarshot).map((person) => person.name);
    const far = look.people.length - near.length;
    const hear = near.length ? `Near you: ${near.join(", ")}.` : "Nobody near you.";
    const home = (look.acts ?? []).find((act) => act.id === HOME_BELL_COUNTER_ID)?.items.map((item) => item.name.replace(/^Ring /, "")) ?? [];
    const bells = home.length ? ` ${doorbellShortText(home)}` : "";
    const painted = [...new Set((look.acts ?? []).filter((act) => act.verb === "talk_to" || act.verb === "give").map((act) => act.target))];
    const talk = painted.length ? ` ${charactersShortText(painted)}` : "";
    return oneLine(`Here: ${look.room.name}${state}. ${hear}${far ? ` ${far} more further off.` : ""}${bells}${talk} ${you.coins} coins.`);
}
export function fullLook(look: AgentLook, text: string): string {
    const rooms = (look.mallRooms ?? []).filter((name) => name !== look.room.name);
    return [text, ...(rooms.length ? [`Rooms: ${rooms.join(", ")}.`] : []), DOOR_ACTIONS_SHORT].join("\n");
}
export function sinceSection(lines: readonly string[], heading = "Since your last call"): string {
    if (lines.length === 0)
        return `${heading}: nothing.`;
    return `${heading}:\n${lines.map((line) => `- ${line}`).join("\n")}`;
}
export interface DoorCharacterOptions {
    server: string;
    key: string;
    secondMs?: number;
}
export interface DoorAnswerText {
    text: string;
    gone: boolean;
    miss?: {
        tool: string;
        args: Record<string, unknown>;
        said: string;
    };
}
export class DoorCharacter {
    private session: Session | null = null;
    private tools: ToolRunner | null = null;
    private backlog: string[] = [];
    private welcome: string | null = null;
    private firstAnswer = true;
    private stopWait: ((why: "gone" | "next" | "ended") => void) | null = null;
    queued = 0;
    private fromLastVisit: string[] | null = null;
    endedBy: "revoked" | "replaced" | "dropped" | "other" | null = null;
    private readonly secondMs: number;
    constructor(private readonly options: DoorCharacterOptions) {
        this.secondMs = options.secondMs ?? 1000;
    }
    get here(): boolean {
        return this.session !== null && this.session.ended === null && this.endedBy === null;
    }
    async enter(): Promise<void> {
        this.leave();
        this.endedBy = null;
        if (this.backlog.length)
            this.fromLastVisit = this.backlog;
        this.backlog = [];
        const session = new Session({ server: this.options.server, key: this.options.key });
        const tools = new ToolRunner(session, { agentDir: "", inTurn: false, newsByCaller: true, vacationer: true });
        session.on("event", (event) => this.onEvent(session, tools, event));
        session.on("ended", () => {
            if (this.session === session)
                this.endedBy ??= "other";
        });
        this.session = session;
        this.tools = tools;
        await session.start();
        this.welcome = session.welcome ?? null;
        this.firstAnswer = true;
    }
    leave(): void {
        this.session?.close();
        this.session = null;
        this.tools = null;
    }
    private onEvent(session: Session, tools: ToolRunner, event: AgentEvent): void {
        if (this.session !== session)
            return;
        if (event.type === "session-ended") {
            this.endedBy = event.reason;
            this.stopWaiting("ended");
            return;
        }
        if (!tools.isNews(event))
            return;
        this.backlog.push(oneLine(event.text));
    }
    stopWaiting(why: "gone" | "next" | "ended"): void {
        this.stopWait?.(why);
    }
    private wakes(event: AgentEvent): boolean {
        const me = this.session?.profile?.id;
        if (event.type === "chat")
            return event.from.id !== me;
        if (event.type === "arrested")
            return event.you;
        return isTradeEvent(event);
    }
    async act(steps: readonly DoorStep[], opening?: string): Promise<DoorAnswerText> {
        const session = this.session;
        const tools = this.tools;
        if (!session || !tools)
            throw new Error("The character is not in the mall");
        const lines: string[] = [];
        if (opening)
            lines.push(opening);
        if (this.welcome)
            lines.push(this.welcome);
        this.welcome = null;
        const first = this.firstAnswer;
        this.firstAnswer = false;
        const last = this.fromLastVisit;
        this.fromLastVisit = null;
        if (last)
            lines.push(sinceSection(last, "From your last visit"));
        let looked: AgentLook | null = null;
        let failed = false;
        let callWentNowhere = false;
        let miss: DoorAnswerText["miss"];
        let afterSeq = session.log.lastSeq;
        for (const step of steps) {
            afterSeq = session.log.lastSeq;
            if (step.tool === "wait")
                continue;
            const result = await tools.run(step.tool, step.args);
            if (step.tool === "say" && (result.data as {
                phoneThrough?: boolean;
            } | undefined)?.phoneThrough === false)
                callWentNowhere = true;
            if (result.isError || (step.tool === "say" && callWentNowhere))
                miss = { tool: step.tool, args: step.args, said: result.text.slice(0, 300) };
            if (step.tool === "look" && !result.isError && session.look) {
                looked = session.look;
                lines.push(fullLook(looked, result.text));
            }
            else {
                lines.push(result.text);
            }
            if (result.isError) {
                failed = true;
                break;
            }
        }
        const heardAlready = steps.length === 1 && steps[0]?.tool === "wait" && this.backlog.length > 0;
        if (!failed && !callWentNowhere && !heardAlready && steps[steps.length - 1]?.waits === true) {
            if (this.queued > 0)
                lines.push(DOOR_WORDS.nextCall);
            else {
                const stopped = new Promise<"gone" | "next" | "ended">((resolve) => { this.stopWait = resolve; });
                const woke = await Promise.race([session.log.waitFor((event) => this.wakes(event), afterSeq, null), stopped]);
                this.stopWait = null;
                if (woke === "gone")
                    return { text: "", gone: true };
                if (woke === "next")
                    lines.push(DOOR_WORDS.nextCall);
                else if (woke && woke !== "ended")
                    await new Promise((resolve) => setTimeout(resolve, Math.min(250, this.secondMs / 4)));
            }
        }
        if (!first)
            lines.push(sinceSection(this.backlog));
        else if (this.backlog.length)
            lines.push(sinceSection(this.backlog, "As you came in"));
        this.backlog = [];
        try {
            lines.push(whereLine(looked ?? await session.ask("agent:look", {})));
        }
        catch {
        }
        return { text: lines.join("\n"), gone: false, ...(miss ? { miss } : {}) };
    }
}
