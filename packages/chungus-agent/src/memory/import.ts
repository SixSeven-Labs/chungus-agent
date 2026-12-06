import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { mentionsName } from "../runner/triggers.js";
import { isoLocal, parseRecordLine, type RecordEvent, type RecordKind, type RecordStore, type Who } from "./record.js";
const SOURCE = "import";
interface Draft {
    ms: number;
    room: string;
    kind: RecordKind;
    text: string;
    who?: Who[];
    to?: Who;
    toMe?: boolean;
    near?: Who[];
    item?: string;
}
function toEvent(draft: Draft): RecordEvent {
    const { ms, ...rest } = draft;
    return { at: isoLocal(new Date(ms)), ...rest, src: SOURCE };
}
function article(noun: string): string {
    return /^[aeiou]/i.test(noun) ? "an" : "a";
}
function seatName(seat: string): string {
    return seat.slice(seat.lastIndexOf("/") + 1).replace(/-/g, " ");
}
const NEWS_START = /(?<=^|" |\. )(?=[^"]{1,24}? (?:said(?: to [^:"]{1,24})?: "|(?:\([^)]*\) )?came in|left the room\.|sat down on |stood up\.|kicked |got up from |ate [A-Z]))/g;
export function newsEvents(news: string, me: string, ms: number, room: string): Draft[] {
    const starts = [...news.matchAll(NEWS_START)].map((match) => match.index ?? 0);
    if (starts[0] !== 0)
        starts.unshift(0);
    const drafts: Draft[] = [];
    starts.forEach((start, index) => {
        const piece = news.slice(start, starts[index + 1] ?? news.length).trim();
        if (!piece)
            return;
        const base = { ms, room };
        const said = /^(.+?) said(?: to (.+?))?: "(.*)"$/s.exec(piece);
        if (said) {
            const [, name = "", target, message = ""] = said;
            if (name === me)
                return;
            const toMe = target === "you" || target === me || mentionsName(message, me);
            const how = toMe ? "said to you" : target ? `said to ${target}` : "said";
            drafts.push({ ...base, kind: "heard", text: `${name} ${how}: "${message}"`, who: [{ name }], ...(toMe ? { toMe: true } : target ? { to: { name: target } } : {}) });
            return;
        }
        const squeezed = /^(.+?) sat down on (.+?) and squeezed you/.exec(piece);
        if (squeezed) {
            drafts.push({ ...base, kind: "squeezed", text: `${squeezed[1]} sat down on the ${seatName(squeezed[2] ?? "")} you were sitting on and squeezed you into the corner of it.`, who: [{ name: squeezed[1] ?? "" }] });
            return;
        }
        const kicked = /^(.+?) kicked you off (.+?)\./.exec(piece);
        if (kicked) {
            drafts.push({ ...base, kind: "kicked", text: `${kicked[1]} kicked you off the ${seatName(kicked[2] ?? "")} and took it. You ended up standing on the floor.`, who: [{ name: kicked[1] ?? "" }] });
            return;
        }
        const came = /^(.+?)(?: \([^)]*\))? came in/.exec(piece);
        const left = /^(.+?) left the room\.$/.exec(piece);
        const sat = /^(.+?) sat down on (.+?)\.$/.exec(piece);
        const stood = /^(.+?) stood up\.$/.exec(piece);
        const name = (came ?? left ?? sat ?? stood)?.[1];
        if (name === me)
            return;
        if (came)
            drafts.push({ ...base, kind: "saw", text: `${name} came in.`, who: [{ name: name ?? "" }] });
        else if (left)
            drafts.push({ ...base, kind: "saw", text: `${name} left.`, who: [{ name: name ?? "" }] });
        else if (sat)
            drafts.push({ ...base, kind: "saw", text: `${name} sat down on the ${seatName(sat[2] ?? "")}.`, who: [{ name: name ?? "" }] });
        else if (stood)
            drafts.push({ ...base, kind: "saw", text: `${name} got up.`, who: [{ name: name ?? "" }] });
        else if (!piece.startsWith(`${me} `) && !/^Nothing happened for \d+ seconds/.test(piece))
            drafts.push({ ...base, kind: "saw", text: piece });
    });
    return drafts;
}
function stampMs(stamp: string): number {
    return new Date(stamp.replace(" ", "T")).getTime();
}
interface TurnBlock {
    startMs: number;
    seconds: number;
    happened: string[];
    room: string;
    read: string;
    actions: string[];
    saidForIt: string | null;
}
function nearFrom(read: string): Who[] | undefined {
    const here = /Here with you: (.*?)\. You have \d+ coins/s.exec(read)?.[1];
    if (!here)
        return undefined;
    const found = [...here.matchAll(/(?:^|, | and )((?:(?!, | and )[^()])+?)(?: \([^)]*\))?, (?:standing|sitting|walking) /g)].map((match) => ({ name: (match[1] ?? "").trim() }));
    return found.length > 0 ? found.slice(0, 8) : undefined;
}
function actionEvents(line: string, me: string, ms: number, room: string, near: Who[] | undefined, out: Draft[]): string {
    const call = /^(\w+)(?: (.*?))?(?:: (.*))?$/s.exec(line);
    if (!call)
        return room;
    const tool = call[1] ?? "";
    const after = (marker: string) => {
        const at = line.indexOf(marker);
        return at === -1 ? null : line.slice(at);
    };
    if (/: did not work\. /.test(line) && !after(": You "))
        return room;
    const [answer = "", meanwhile] = line.split(/\. Meanwhile: | Meanwhile: /, 2);
    const own = (kind: RecordKind, text: string, more: Partial<Draft> = {}) => out.push({ ms, room, kind, text, ...(near ? { near } : {}), ...more });
    let nowIn = room;
    switch (tool) {
        case "say": {
            const said = /: You said(?: to (.+?))?: "(.*)"\.(?: Nobody else is in the room to hear it\.| .+ is not in the room, so it was said to the room at large\.)?$/s.exec(answer.endsWith(".") ? answer : `${answer}.`);
            if (said)
                own("said", `You said${said[1] ? ` to ${said[1]}` : ""}: "${said[2]}"`, said[1] ? { to: { name: said[1] } } : {});
            break;
        }
        case "walk_to": {
            const through = /then through it into (.+)$/.exec(answer);
            if (through?.[1] && !/but did not go through/.test(answer)) {
                nowIn = through[1].trim();
                out.push({ ms, room: nowIn, kind: "entered", text: `You came into ${nowIn}${room ? ` from ${room}` : ""}.` });
            }
            break;
        }
        case "press_button": {
            const out2 = /stepped out in (.+)$/.exec(answer);
            if (out2?.[1]) {
                nowIn = out2[1].trim();
                out.push({ ms, room: nowIn, kind: "entered", text: `You came into ${nowIn}${room ? ` from ${room}` : ""}.` });
            }
            break;
        }
        case "sit": {
            const seat = /: You sat down on the (.+?)\.$/.exec(answer);
            if (seat)
                own("sat", `You sat down on the ${seat[1]}.`);
            break;
        }
        case "stand":
            if (/: You stood up\./.test(answer))
                own("stood", "You got up from your seat.");
            break;
        case "buy": {
            const bought = /: You bought (.+?) at (.+?) for (\d+) coins\./.exec(answer);
            if (bought)
                own("bought", `You bought ${article(bought[1] ?? "")} ${bought[1]} at ${bought[2]} for ${bought[3]} coins.`, { item: bought[1] });
            break;
        }
        case "use_item": {
            const used = /: You (?:used|had) your (.+?)[.:]/.exec(answer);
            if (used)
                own("used", `You had your ${used[1]}: you ate or drank it, all of it.`, { item: used[1] });
            break;
        }
        case "play_claw": {
            const grab = /: You paid (\d+) coins for a grab and (?:won a (.+?) \((.+?)\)|the claw came up empty)\./.exec(answer);
            if (grab?.[2])
                own("won", `You played the claw machine for ${grab[1]} coins and won ${article(grab[2])} ${grab[2]} (${grab[3]}).`, { item: grab[2] });
            else if (grab)
                own("missed", `You played the claw machine for ${grab[1]} coins and the claw came up empty.`);
            break;
        }
        case "visit_bank_teller": {
            const paid = /: The teller gave you (\d+) coins\./.exec(answer);
            if (paid)
                own("bank", `The bank teller gave you ${paid[1]} coins.`);
            break;
        }
        case "change_look": {
            const now = /: You are now (.+?), colored (.+?)\.$/.exec(answer);
            if (now)
                own("renamed", `You changed how you go by: you are ${now[1]}, colored ${now[2]}.`);
            break;
        }
        case "wait": {
            const heard = /^wait(?: \S+)?: (.*)$/s.exec(answer)?.[1];
            if (heard && !/^Nothing happened for/.test(heard))
                out.push(...newsEvents(heard.replace(/ You are still walking toward .*$/, ""), me, ms, room));
            break;
        }
        default:
    }
    if (meanwhile)
        out.push(...newsEvents(meanwhile.trim(), me, ms, nowIn));
    return nowIn;
}
export function importTurnLog(text: string): RecordEvent[] {
    const drafts: Draft[] = [];
    let me = "";
    let room = "";
    let block: TurnBlock | null = null;
    let section: "happened" | "read" | "actions" | "said" | "" = "";
    const finish = () => {
        if (!block)
            return;
        const turn = block;
        block = null;
        if (turn.room)
            room = turn.room;
        const near = nearFrom(turn.read);
        for (const line of turn.happened)
            drafts.push(...newsEvents(line, me, turn.startMs, room));
        const step = (turn.seconds * 1000) / (turn.actions.length + 1);
        turn.actions.forEach((action, index) => {
            room = actionEvents(action, me, Math.round(turn.startMs + step * (index + 1)), room, near, drafts);
        });
        if (turn.saidForIt)
            drafts.push({ ms: turn.startMs + turn.seconds * 1000, room, kind: "said", text: `You said: "${turn.saidForIt}"`, ...(near ? { near } : {}) });
    };
    let lastSaid: string | null = null;
    for (const raw of text.split("\n")) {
        const cameIn = /^# (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d) · (.+?) came into the mall, in (.+)$/.exec(raw);
        if (cameIn) {
            finish();
            me = cameIn[2] ?? me;
            room = (cameIn[3] ?? "").trim();
            drafts.push({ ms: stampMs(cameIn[1] ?? ""), room, kind: "came-in", text: `You came to the mall and started out in ${room}.` });
            continue;
        }
        const turnStart = /^## (.+?), turn \d+ · (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)$/.exec(raw);
        if (turnStart) {
            finish();
            me = turnStart[1] ?? me;
            block = { startMs: stampMs(turnStart[2] ?? ""), seconds: 0, happened: [], room: "", read: "", actions: [], saidForIt: null };
            section = "";
            lastSaid = null;
            continue;
        }
        const wentOut = /^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d): taken out of the mall by its owner\.$/.exec(raw);
        if (wentOut) {
            finish();
            drafts.push({ ms: stampMs(wentOut[1] ?? ""), room, kind: "went-out", text: "You left the mall for now." });
            continue;
        }
        if (!block)
            continue;
        if (raw.startsWith("Started because"))
            section = "happened";
        else if (/^It read, in (.+):$/.test(raw)) {
            block.room = /^It read, in (.+):$/.exec(raw)?.[1] ?? "";
            section = "read";
        }
        else if (raw === "What it did:")
            section = "actions";
        else if (raw === "What it said:")
            section = "said";
        else if (/^Took (\d+) s/.test(raw)) {
            block.seconds = Number(/^Took (\d+) s/.exec(raw)?.[1] ?? 0);
            section = "";
        }
        else if (section === "happened" && raw.startsWith("  - "))
            block.happened.push(raw.slice(4).trim());
        else if (section === "read" && raw.startsWith("> "))
            block.read += `${block.read ? " " : ""}${raw.slice(2).trim()}`;
        else if (section === "actions" && /^  \d+\. /.test(raw))
            block.actions.push(raw.replace(/^  \d+\. /, ""));
        else if (section === "said" && /^  "(.*)"$/.test(raw))
            lastSaid = /^  "(.*)"$/.exec(raw)?.[1] ?? null;
        else if (section === "said" && raw.startsWith("  (The last line it wrote without calling say"))
            block.saidForIt = lastSaid;
    }
    finish();
    return drafts.filter((draft) => Number.isFinite(draft.ms)).map(toEvent);
}
const LINE_TOOLS = "go_to|walk_to|say|buy|use_item|play_claw|visit_bank_teller|bank|sit|stand|wait|look|remember|change_look|press_button|done";
const CALL_SPLIT = new RegExp(`; (?=(?:${LINE_TOOLS})(?: \\{|;|$))`);
function titled(idOrName: string): string {
    return idOrName.replace(/^(food|item|prize)-/, "").split(/[-_\s]+/).filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}
function argOf(json: string, key: string): string | undefined {
    try {
        const value = (JSON.parse(json) as Record<string, unknown>)[key];
        return typeof value === "string" ? value : undefined;
    }
    catch {
        const cut = new RegExp(`"${key}":"(.*)$`, "s").exec(json)?.[1];
        return cut === undefined ? undefined : cut.replace(/…$/, "").replace(/\\"/g, "\"").concat("…");
    }
}
export function importLineLog(text: string, day: string): RecordEvent[] {
    const drafts: Draft[] = [];
    let room = "";
    let dayMs = new Date(`${day}T00:00:00`).getTime();
    let lastMs = 0;
    const at = (clock: string) => {
        const [hours = 0, minutes = 0, seconds = 0] = clock.split(":").map(Number);
        let ms = dayMs + ((hours * 60 + minutes) * 60 + seconds) * 1000;
        if (lastMs - ms > 12 * 60 * 60000) {
            dayMs += 24 * 60 * 60000;
            ms += 24 * 60 * 60000;
        }
        lastMs = Math.max(lastMs, ms);
        return ms;
    };
    for (const raw of text.split("\n")) {
        const line = /^\[(\d\d:\d\d:\d\d)\] (.*)$/.exec(raw);
        if (!line) {
            if (/^Taking .+ out of the mall/.test(raw) && lastMs > 0)
                drafts.push({ ms: lastMs + 1000, room, kind: "went-out", text: "You left the mall for now." });
            continue;
        }
        const [, clock = "", rest = ""] = line;
        const start = /^.+? is in (.+?)\. Thinking with /.exec(rest);
        if (start) {
            room = (start[1] ?? "").trim();
            drafts.push({ ms: at(clock), room, kind: "came-in", text: `You came to the mall and started out in ${room}.` });
            continue;
        }
        const turn = /^Turn \d+ \(\w+, (\d+)s\): (.*)$/.exec(rest);
        if (!turn)
            continue;
        const endMs = at(clock);
        const calls = (turn[2] ?? "").split(CALL_SPLIT);
        const step = (Number(turn[1]) * 1000) / (calls.length + 1);
        calls.forEach((call, index) => {
            const ms = Math.round(endMs - step * (calls.length - index));
            const [, tool = "", json = "{}"] = /^(\w+)(?: (.*))?$/s.exec(call.trim()) ?? [];
            const own = (kind: RecordKind, eventText: string, more: Partial<Draft> = {}) => drafts.push({ ms, room, kind, text: eventText, ...more });
            if (tool === "go_to") {
                const place = titled(argOf(json, "place") ?? "");
                if (place) {
                    drafts.push({ ms, room: place, kind: "entered", text: `You came into ${place}${room ? ` from ${room}` : ""}.` });
                    room = place;
                }
            }
            else if (tool === "say") {
                const said = argOf(json, "text");
                if (said)
                    own("said", `You said: "${said}"`);
            }
            else if (tool === "buy") {
                const item = titled(argOf(json, "item") ?? "");
                if (item)
                    own("bought", `You bought ${article(item)} ${item}.`, { item });
            }
            else if (tool === "use_item") {
                const item = titled(argOf(json, "item") ?? "");
                if (item)
                    own("used", `You had your ${item}: you ate or drank it, all of it.`, { item });
            }
            else if (tool === "play_claw")
                own("note", "You played the claw machine.");
            else if (tool === "visit_bank_teller" || tool === "bank")
                own("note", "You went to the bank teller for coins.");
            else if (tool === "sit")
                own("sat", "You sat down.");
            else if (tool === "stand")
                own("stood", "You got up from your seat.");
        });
    }
    return drafts.map(toEvent);
}
export function importLog(text: string, day: string): RecordEvent[] {
    return /^## .+, turn \d+ · \d{4}-\d\d-\d\d /m.test(text) ? importTurnLog(text) : importLineLog(text, day);
}
export interface ImportOutcome {
    added: number;
    already: number;
    covered: number;
}
export async function importInto(store: RecordStore, events: readonly RecordEvent[]): Promise<ImportOutcome> {
    const have = new Set<string>();
    let firstLiveMs = Infinity;
    let names: string[] = [];
    try {
        names = (await readdir(store.dir)).filter((name) => name.endsWith(".jsonl"));
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT")
            throw error;
    }
    for (const name of names) {
        for (const line of (await readFile(join(store.dir, name), "utf8")).split("\n")) {
            const event = parseRecordLine(line, 0);
            if (!event)
                continue;
            if (event.src === SOURCE)
                have.add(`${event.ms}|${event.kind}|${event.text}`);
            else if (event.ms > 0)
                firstLiveMs = Math.min(firstLiveMs, event.ms);
        }
    }
    const outcome: ImportOutcome = { added: 0, already: 0, covered: 0 };
    for (const event of events) {
        const ms = Date.parse(event.at);
        const key = `${ms}|${event.kind}|${event.text.replace(/\s+/g, " ").trim()}`;
        if (have.has(key))
            outcome.already += 1;
        else if (ms >= firstLiveMs)
            outcome.covered += 1;
        else {
            have.add(key);
            store.append(event);
            outcome.added += 1;
        }
    }
    await store.flush();
    const failed = store.takeWriteError();
    if (failed)
        throw failed;
    return outcome;
}
