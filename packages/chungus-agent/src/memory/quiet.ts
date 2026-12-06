import type { Remembered } from "./record.js";
const CAME_IN = /^(.+?) came in\.$/;
const LEFT = /^(.+?) left\.$/;
const WENT_TO = /^(.+?) went to (.+?)\.$/;
const SEAT = /^(.+?) (?:sat down on .+|got up)\.$/;
const OTHER_ATE = /^(.+?) (?:ate|drank) .+$/;
const PHONE_HOW = /(?:texted your Little Phone|is on your Little Phone) and can be anywhere\. Answer:/;
const PHONE_READ = /^Your Little Phone, newest first:/;
const OWN_ATE = /^You (ate|drank) (.+?)\.?$/;
const OWN_GAINED = /^You gained (\d+) HP and have (\d+) HP out of \d+\.$/;
const OWN_HAD = /^You had your (.+?): you ate or drank it, all of it\.$/;
const BONUS = /^LOLLIPOP BONUS!/;
const ENTERED = /^You came into (.+?)(?: from (.+?))?\.$/;
const JOB_TAKEN = /^NEW JOB, "(.+?)": /;
const STEP_DONE = /^(?:DONE\. NEXT: |STEP DONE\. The job is NOT finished\. NEXT: )([\s\S]+)$/;
const JOB_OVER = /^(?:JOB DONE: "|JOB BLOWN: "|You dropped ")/;
const NEXT_NOTE = / Next: [\s\S]*$/;
const TRANSIT_MS = 30 * 60000;
const SAME_MOMENT_MS = 3 * 60000;
const REPEAT_MS = 6 * 3600000;
const OWN_LINES_HELD = 12;
export const STEP_NOT_FINISHED = "STEP DONE. The job is NOT finished. NEXT: ";
function listed(names: readonly string[]): string {
    return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
export function quietLog(events: readonly Remembered[]): Remembered[] {
    const human = new Set<string>();
    const known = new Set<string>();
    for (const event of events) {
        for (const who of event.who ?? []) {
            known.add(who.name);
            if (who.kind === "human")
                human.add(who.name);
        }
    }
    const out: Remembered[] = [];
    const reword = (event: Remembered, text: string): Remembered => ({ ...event, text, tokens: undefined });
    const spoke = new Map<string, boolean>();
    const ownLines: {
        words: string;
        ms: number;
    }[] = [];
    const walks = new WeakMap<Remembered, {
        from: string | undefined;
        to: string;
        via: string[];
    }>();
    let meal: {
        ms: number;
    } | null = null;
    for (let index = 0; index < events.length; index += 1) {
        const event = events[index] as Remembered;
        const last = out[out.length - 1];
        const text = event.text;
        if (event.kind === "entered") {
            spoke.clear();
            const now = ENTERED.exec(text);
            const before = last ? walks.get(last) : undefined;
            if (now && last && before && now[2] === before.to && event.ms - last.ms < TRANSIT_MS) {
                const walk = { from: before.from, to: now[1] as string, via: [...before.via, before.to] };
                const folded = reword(event, `You came into ${walk.to}${walk.from ? ` from ${walk.from}` : ""}, through ${listed(walk.via)}.`);
                walks.set(folded, walk);
                out[out.length - 1] = folded;
            }
            else {
                if (now)
                    walks.set(event, { from: now[2], to: now[1] as string, via: [] });
                out.push(event);
            }
            continue;
        }
        if (event.kind === "heard") {
            const speaker = event.who?.[0]?.name;
            if (speaker)
                spoke.set(speaker, true);
            out.push(event);
            continue;
        }
        if (event.kind === "said") {
            const words = (/: "([\s\S]*)"$/.exec(text)?.[1] ?? text).toLowerCase().replace(/[^a-z0-9 ]+/g, "").replace(/\s+/g, " ").trim();
            if (words && ownLines.some((each) => each.words === words && event.ms - each.ms < REPEAT_MS))
                continue;
            ownLines.push({ words, ms: event.ms });
            if (ownLines.length > OWN_LINES_HELD)
                ownLines.shift();
            out.push(event);
            continue;
        }
        if (event.kind === "used") {
            const had = OWN_HAD.exec(text);
            if (had && meal && Math.abs(event.ms - meal.ms) < SAME_MOMENT_MS)
                continue;
            out.push(had ? reword(event, `You had your ${had[1]}.`) : event);
            continue;
        }
        if (event.kind !== "saw") {
            out.push(event);
            continue;
        }
        if (PHONE_HOW.test(text) || BONUS.test(text))
            continue;
        if (PHONE_READ.test(text)) {
            out.push(reword(event, "You read your Little Phone."));
            continue;
        }
        const ate = OWN_ATE.exec(text);
        if (ate) {
            meal = { ms: event.ms };
            let gained: RegExpExecArray | null = null;
            for (let ahead = index + 1; ahead < events.length && ahead <= index + 4 && (events[ahead] as Remembered).ms - event.ms < SAME_MOMENT_MS; ahead += 1) {
                gained = OWN_GAINED.exec((events[ahead] as Remembered).text);
                if (gained)
                    break;
            }
            out.push(gained ? reword(event, `You ${ate[1]} ${ate[2]}: +${gained[1]} HP, ${gained[2]} HP now.`) : event);
            continue;
        }
        if (OWN_GAINED.test(text) && meal && Math.abs(event.ms - meal.ms) < SAME_MOMENT_MS)
            continue;
        const who = event.who?.[0];
        const came = who ? CAME_IN.exec(text) : null;
        if (came && who) {
            if (who.kind === "human" || human.has(who.name))
                out.push(event);
            else
                spoke.set(who.name, false);
            continue;
        }
        const left = who ? LEFT.exec(text) : null;
        if (left && who) {
            if (who.kind === "human" || human.has(who.name) || spoke.get(who.name))
                out.push(event);
            spoke.delete(who.name);
            continue;
        }
        const went = WENT_TO.exec(text);
        if (went && known.has(went[1] as string)) {
            const gone = last ? LEFT.exec(last.text) : null;
            if (last && gone && gone[1] === went[1] && event.ms - last.ms < SAME_MOMENT_MS)
                out[out.length - 1] = reword(last, `${went[1]} left for ${went[2]}.`);
            else if (human.has(went[1] as string))
                out.push(event);
            continue;
        }
        if (who && who.kind !== "human" && !human.has(who.name) && SEAT.test(text))
            continue;
        const eater = OTHER_ATE.exec(text)?.[1];
        if (eater && eater !== "You" && known.has(eater) && !human.has(eater))
            continue;
        out.push(event);
    }
    const drop = new Set<number>();
    const jobs: {
        at: number;
        taken: RegExpExecArray | null;
        step: RegExpExecArray | null;
    }[] = [];
    out.forEach((event, at) => {
        const taken = JOB_TAKEN.exec(event.text);
        const step = STEP_DONE.exec(event.text);
        if (taken || step || JOB_OVER.test(event.text))
            jobs.push({ at, taken, step });
    });
    jobs.forEach((job, order) => {
        const newest = order === jobs.length - 1;
        const event = out[job.at] as Remembered;
        if (job.step) {
            if (newest)
                out[job.at] = reword(event, `${STEP_NOT_FINISHED}${job.step[1]}`);
            else
                drop.add(job.at);
        }
        else if (job.taken && !newest) {
            out[job.at] = reword(event, `You took the job "${job.taken[1]}".`);
        }
    });
    const lastTaken = jobs.reduce((at, job) => (job.taken ? job.at : at), -1);
    const pointers: number[] = [];
    out.forEach((event, at) => {
        if (!drop.has(at) && !JOB_TAKEN.test(event.text) && !STEP_DONE.test(event.text) && NEXT_NOTE.test(event.text))
            pointers.push(at);
    });
    pointers.forEach((at, order) => {
        if (order === pointers.length - 1 && at > lastTaken)
            return;
        const event = out[at] as Remembered;
        out[at] = reword(event, event.text.replace(NEXT_NOTE, ""));
    });
    return drop.size > 0 ? out.filter((_, at) => !drop.has(at)) : out;
}
export const ORDERS_NOTE = "A chungus comes FIRST. An order stands until you have done it or a newer one changes it.";
export const ORDERS_LISTED = 15;
