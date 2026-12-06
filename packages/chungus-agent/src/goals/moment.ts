import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentStanding } from "@chungus/protocol";
import type { ToolSpec } from "../tools/specs.js";
import { dropGoal, finishGoal, GOAL_TEXT_MAX_CHARS, goalsSection, goalStep, readGoals, saveChange, setGoal, type Change, } from "./goals.js";
import { REMINDER_STATE_FILE, reminderDue, reminderWords, standingWords, urgencyOf } from "./standingWords.js";
const ANSWERING = new Set(["named", "spoken", "seat"]);
async function lastShown(dir: string): Promise<number | null> {
    try {
        const saved = JSON.parse(await readFile(join(dir, REMINDER_STATE_FILE), "utf8")) as {
            shownAt?: unknown;
        };
        return typeof saved.shownAt === "number" && Number.isFinite(saved.shownAt) ? saved.shownAt : null;
    }
    catch {
        return null;
    }
}
async function markShown(dir: string, at: number): Promise<void> {
    const path = join(dir, REMINDER_STATE_FILE);
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify({ shownAt: at })}\n`, { mode: 0o600 });
    await rename(temporary, path);
}
export interface MomentGoals {
    section: string;
    goals: string;
    reminder?: string;
}
export async function goalsForMoment(dir: string, reason: string, standing: AgentStanding | null, now: Date, realNow: number = now.getTime()): Promise<MomentGoals> {
    const book = await readGoals(dir);
    let reminder: string | undefined;
    if (standing && !ANSWERING.has(reason)) {
        const urgency = urgencyOf(standing);
        if (reminderDue(urgency, await lastShown(dir), realNow)) {
            reminder = reminderWords(standing);
            try {
                await markShown(dir, realNow);
            }
            catch { }
        }
    }
    const grownFull = process.env.CHUNGUS_GROWN_FULL === "1";
    const goals = goalsSection(book, now, undefined, grownFull).replace(/^# Priorities\n\n/, "");
    return { section: goalsSection(book, now, reminder, grownFull), goals, ...(reminder ? { reminder } : {}) };
}
export const GOAL_TOOLS: readonly ToolSpec[] = [
    {
        name: "set_goal",
        description: "Set something you're going after here, in your own words, with what done would look like. kind \"now\" (the default) is the one you're acting on; the one before it waits among your longer aims. \"longer\" is a longer aim. \"every\" is something you do every so often (give every). \"life\" is your life line: the one sentence that says what your life here is about (no done_when; setting it again replaces it). To change a goal you already have, give change with some of its words.",
        params: [
            { name: "goal", type: "string", description: "The goal, in a few words of your own.", maxLength: GOAL_TEXT_MAX_CHARS, aliases: ["text", "title", "aim", "what", "name"] },
            { name: "done_when", type: "string", description: "What done looks like: something you could see happen.", maxLength: GOAL_TEXT_MAX_CHARS, aliases: ["doneWhen", "done", "until", "when_done", "success"] },
            { name: "kind", type: "string", description: "now, longer, every or life. Left out: now.", choices: ["now", "longer", "every", "life"], aliases: ["type", "for"] },
            { name: "every", type: "string", description: "With kind every: how often, an hour or more (\"6 hours\", \"1 day\").", aliases: ["how_often", "interval", "repeat"] },
            { name: "change", type: "string", description: "Some words of a goal you already have, to change it instead of setting a new one.", aliases: ["revise", "edit", "which", "old"] },
        ],
        example: { goal: "get Momo to show me the rooftop", done_when: "Momo and I have sat up on the rooftop" },
        alsoCalled: ["goal", "new_goal", "add_goal", "set_aim", "plan", "revise_goal", "change_goal", "update_goal", "set_reminder"],
    },
    {
        name: "goal_step",
        description: "Note a step you just took toward a goal. For something you do every so often, it means you did it this time.",
        params: [
            { name: "step", type: "string", required: true, description: "What you did, in a few words.", maxLength: GOAL_TEXT_MAX_CHARS, aliases: ["did", "progress", "text", "what", "note"] },
            { name: "goal", type: "string", description: "Some words of the goal. Left out: the one you're on now.", aliases: ["which", "toward", "for", "name"] },
        ],
        example: { step: "asked Momo where the rooftop is" },
        alsoCalled: ["progress", "goal_progress", "log_step", "step", "did"],
    },
    {
        name: "finish_goal",
        description: "A goal is done: its done-when happened. It stays in how you've grown.",
        params: [
            { name: "how", type: "string", required: true, description: "How it went, in a few words.", maxLength: GOAL_TEXT_MAX_CHARS, aliases: ["summary", "text", "result", "note", "outcome"] },
            { name: "goal", type: "string", description: "Some words of the goal. Left out: the one you're on now.", aliases: ["which", "name"] },
        ],
        example: { how: "we sat up there and watched the parking lot" },
        alsoCalled: ["complete_goal", "goal_done", "done_goal", "achieve", "goal_complete"],
    },
    {
        name: "drop_goal",
        description: "Let a goal go: you don't want it any more, or it can't happen. It stays in how you've grown.",
        params: [
            { name: "how", type: "string", required: true, description: "Why you're letting it go, in a few words.", maxLength: GOAL_TEXT_MAX_CHARS, aliases: ["why", "reason", "text", "note"] },
            { name: "goal", type: "string", description: "Some words of the goal. Left out: the one you're on now.", aliases: ["which", "name"] },
        ],
        example: { goal: "rooftop", how: "Momo never comes in any more" },
        alsoCalled: ["abandon_goal", "clear_goal", "remove_goal", "cancel_goal", "give_up"],
    },
    {
        name: "my_standing",
        description: "Where you stand in the mall this month: what has counted for you, your place among the regulars, where the line is and how many days are left.",
        params: [],
        example: {},
        alsoCalled: ["standing", "rank", "my_rank", "score", "how_am_i_doing", "status_check"],
    },
];
export const GOAL_TOOL_NAMES: readonly string[] = GOAL_TOOLS.map((tool) => tool.name);
export interface GoalToolContext {
    dir: string;
    name: string;
    now: Date;
    realNow?: number;
    standing: () => Promise<AgentStanding>;
    zap?: (goal: string) => void;
}
export async function runGoalTool(tool: string, args: Record<string, unknown>, context: GoalToolContext): Promise<{
    text: string;
    isError?: boolean;
}> {
    if (tool === "my_standing") {
        try {
            return { text: standingWords(await context.standing(), context.realNow ?? context.now.getTime()) };
        }
        catch {
            return { text: "Nobody could say just now. Try again in a while.", isError: true };
        }
    }
    const book = await readGoals(context.dir);
    let change: Change;
    if (tool === "set_goal")
        change = setGoal(book, { goal: args.goal, doneWhen: args.done_when, kind: args.kind, every: args.every, change: args.change }, context.now);
    else if (tool === "goal_step")
        change = goalStep(book, { goal: args.goal, step: args.step }, context.now);
    else if (tool === "finish_goal")
        change = finishGoal(book, { goal: args.goal, how: args.how }, context.now);
    else if (tool === "drop_goal")
        change = dropGoal(book, { goal: args.goal, how: args.how }, context.now);
    else
        return { text: `No such tool: ${tool}.`, isError: true };
    if (!change.book) {
        if (change.zap)
            context.zap?.(change.zap);
        return { text: change.answer, isError: true };
    }
    try {
        await saveChange(context.dir, change, context.name, context.now);
    }
    catch (error) {
        return { text: `That didn't keep (${(error as NodeJS.ErrnoException).code ?? "unknown error"}). Try again in a while.`, isError: true };
    }
    return { text: change.answer };
}
