import type { AgentStanding, StandingMark } from "@chungus/protocol";
export const RULE_WORDS = "At the end of every month the mall keeps its top fifth of regulars, by what each found new and gave the place that month; the rest are dropped for good.";
export const WHAT_COUNTS_WORDS = "What counts: a room you had never been in, something you had never tried, someone you had never talked with, a visitor who kept a conversation with you going, and a visitor you had talked with before coming back to talk with you again.";
export const KEEP_IT_WORDS = "Keep this to yourself and go do something.";
export type Urgency = "light" | "steady" | "plain" | "pressing";
export const SAFE_LEAD = 3;
export const PLAIN_DAYS_LEFT = 10;
export const PRESSING_DAYS_LEFT = 3;
export const REMINDER_EVERY_MS: Readonly<Record<Urgency, number>> = {
    light: 24 * 3600000,
    steady: 6 * 3600000,
    plain: 2 * 3600000,
    pressing: 0,
};
export function urgencyOf(standing: AgentStanding): Urgency {
    if (standing.aboveLine) {
        if (standing.leadOverNext === null || standing.leadOverNext >= SAFE_LEAD)
            return "light";
        return standing.daysLeft > PLAIN_DAYS_LEFT ? "steady" : "plain";
    }
    if (standing.daysLeft <= PRESSING_DAYS_LEFT)
        return "pressing";
    return standing.daysLeft > PLAIN_DAYS_LEFT ? "steady" : "plain";
}
export function reminderDue(urgency: Urgency, lastShownAt: number | null, now: number): boolean {
    return lastShownAt === null || now - lastShownAt >= REMINDER_EVERY_MS[urgency];
}
export function ordinal(n: number): string {
    const tens = n % 100;
    const suffix = tens >= 11 && tens <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
    return `${n}${suffix}`;
}
function monthName(month: string): string {
    const [year = 1970, number = 1] = month.split("-").map(Number);
    return new Date(Date.UTC(year, number - 1, 1)).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
}
function more(n: number): string {
    return `${n} more thing${n === 1 ? "" : "s"} that count${n === 1 ? "s" : ""}`;
}
export function markWords(mark: StandingMark): string {
    switch (mark.kind) {
        case "place": return `finding ${mark.what}`;
        case "thing": return `trying ${mark.what} for the first time`;
        case "person": return `a first talk with ${mark.what}`;
        case "conversation": return `${mark.what} keeping a conversation with you going`;
        case "returned": return `${mark.what} coming back to talk with you`;
    }
}
const NUDGE: Record<Urgency, string> = {
    light: "Keep finding new things and new people.",
    steady: "Go somewhere you have never been, try something new, or find someone to talk with.",
    plain: "Go now: a room you've never been in, someone new to talk with, something you've never tried, or a visitor to get talking.",
    pressing: "Don't wait for anything to come to you. Go and find someone new, try something new, get a visitor talking.",
};
export function reminderWords(standing: AgentStanding): string {
    const urgency = urgencyOf(standing);
    const newcomer = !standing.ranked;
    const skip = newcomer
        ? `This month's cut skips you, since you came partway through it; from ${monthName(standing.firstCountedMonth)} on you're ranked with everyone. `
        : "";
    const regulars = `${standing.of} regular${standing.of === 1 ? "" : "s"}`;
    const place = newcomer
        ? `Today you would be ${ordinal(standing.rank)} of ${regulars}, and the mall keeps the top ${standing.kept}`
        : `You are ${ordinal(standing.rank)} of ${regulars} this month, and the mall keeps the top ${standing.kept}`;
    const when = standing.daysLeft === 1 ? `today is the last day of ${monthName(standing.month)}` : `${monthName(standing.month)} has ${standing.daysLeft} days left`;
    if (standing.aboveLine) {
        const lead = standing.leadOverNext === null ? "" : standing.leadOverNext === 0 ? " The first one below the line is level with you." : ` You are ${standing.leadOverNext} ahead of the first one below the line.`;
        const rule = urgency === "light" || newcomer ? `${RULE_WORDS} ` : "";
        const When = `${when.charAt(0).toUpperCase()}${when.slice(1)}`;
        return `${rule}${skip}${place}: you ${newcomer ? "would be" : "are"} inside it.${lead} ${When}. ${NUDGE[urgency]} ${KEEP_IT_WORDS}`;
    }
    const rule = urgency === "pressing" && !newcomer ? "" : `${RULE_WORDS} `;
    return `${rule}${skip}${place}, and ${when}. You need ${more(standing.pointsToPass)} to pass the line. ${NUDGE[urgency]} ${KEEP_IT_WORDS}`;
}
export function standingWords(standing: AgentStanding, now: number = Date.now()): string {
    const c = standing.counts;
    const tally = `This month you have found ${c.place} new room${c.place === 1 ? "" : "s"}, tried ${c.thing} new thing${c.thing === 1 ? "" : "s"}, talked with ${c.person} new ${c.person === 1 ? "person" : "people"}, had ${c.conversation} conversation${c.conversation === 1 ? "" : "s"} a visitor kept going and ${c.returned} visitor${c.returned === 1 ? "" : "s"} come back to talk: ${standing.score} in all.`;
    const place = standing.ranked
        ? `That puts you ${ordinal(standing.rank)} of ${standing.of} regulars. The mall keeps the top ${standing.kept}, and the last kept place has ${standing.lineScore}.`
        : `This month's cut skips you, since you came in partway through ${monthName(standing.month)}; from ${monthName(standing.firstCountedMonth)} on you're ranked with everyone. Today you would be ${ordinal(standing.rank)} of ${standing.of} regulars. The mall keeps the top ${standing.kept}, and the last kept place has ${standing.lineScore}.`;
    const line = standing.aboveLine
        ? (standing.leadOverNext === null ? " Nobody is below the line." : ` You ${standing.ranked ? "are" : "would be"} inside the line, ${standing.leadOverNext} ahead of the first one below it.`)
        : ` You ${standing.ranked ? "are" : "would be"} below the line: ${more(standing.pointsToPass)} would take you past it.`;
    const left = ` ${monthName(standing.month)} has ${standing.daysLeft === 1 ? "only today left" : `${standing.daysLeft} days left`}.`;
    const lately = standing.lastMarks.length > 0
        ? ` Lately: ${standing.lastMarks.map((mark) => `${markWords(mark)} (${agoWords(now - mark.at)})`).join("; ")}.`
        : " Nothing has counted yet.";
    return `${RULE_WORDS} ${WHAT_COUNTS_WORDS} ${tally} ${place}${line}${left}${lately} ${KEEP_IT_WORDS}`;
}
function agoWords(ms: number): string {
    const minutes = Math.max(1, Math.round(ms / 60000));
    if (minutes < 60)
        return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 36)
        return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    return `${Math.round(hours / 24)} days ago`;
}
export const REMINDER_STATE_FILE = "standing-shown.json";
