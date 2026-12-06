import { giveWords } from "./verbs.js";
import type { Ack } from "./index.js";
import { gameSpan } from "./gameClock.js";
import { ASTRAL_TUNING, anchorsHeld, flySpeed } from "./astral.js";
import { STEALTH_TUNING, sneakSeenFeet } from "./stealth.js";
import type { UndergroundCity, UndergroundSkill } from "./quests.js";
export const CHARACTER_HANDLER = "underground-character";
export type TalkOption = {
    kind: "offer";
    questId: string;
} | {
    kind: "step";
    questId: string;
    stepId: string;
} | {
    kind: "choice";
    questId: string;
    stepId: string;
    choiceId: string;
} | {
    kind: "topic";
    topicId: string;
} | {
    kind: "drop";
    questId: string;
};
const TALK = "ug-talk:";
export function talkOptionId(option: TalkOption): string {
    switch (option.kind) {
        case "offer":
            return `q/${option.questId}`;
        case "step":
            return `s/${option.questId}/${option.stepId}`;
        case "choice":
            return `c/${option.questId}/${option.stepId}/${option.choiceId}`;
        case "topic":
            return `t/${option.topicId}`;
        case "drop":
            return `d/${option.questId}`;
    }
}
export function talkOptionOf(id: string): TalkOption | undefined {
    const [kind, a, b, c] = id.split("/");
    if (kind === "q" && a && !b)
        return { kind: "offer", questId: a };
    if (kind === "s" && a && b && !c)
        return { kind: "step", questId: a, stepId: b };
    if (kind === "c" && a && b && c)
        return { kind: "choice", questId: a, stepId: b, choiceId: c };
    if (kind === "t" && a && !b)
        return { kind: "topic", topicId: a };
    if (kind === "d" && a && !b)
        return { kind: "drop", questId: a };
    return undefined;
}
export function talkItemId(characterId: string, optionId: string): string {
    return `${TALK}${characterId}:${optionId}`;
}
export function talkItemName(character: string, label: string): string {
    return `${character}: ${label}`;
}
export function talkAsked(item: unknown): {
    characterId: string;
    optionId: string;
} | undefined {
    if (typeof item !== "string" || !item.startsWith(TALK))
        return undefined;
    const rest = item.slice(TALK.length);
    const cut = rest.indexOf(":");
    return cut > 0 && cut < rest.length - 1 ? { characterId: rest.slice(0, cut), optionId: rest.slice(cut + 1) } : undefined;
}
export const DROP_OPTION_LABEL = "Drop the job";
export const TALK_OPTIONS_MOST = 8;
export interface UndergroundSkillView {
    skill: UndergroundSkill;
    level: number;
    xp: number;
    toNext: number;
    cap: number;
}
export interface UndergroundCityView {
    city: UndergroundCity;
    name: string;
    body: string;
    member: boolean;
    rank: number;
    rankTitle: string;
    skills: UndergroundSkillView[];
    quest?: {
        id: string;
        title: string;
        type: "story" | "job";
        goal: string;
    };
    work?: {
        character: string;
        room: string;
    };
    storyLeft: number;
    jobsLeft: number;
    day: string;
    nextDayMs: number;
}
export interface UndergroundView {
    known: boolean;
    cities: UndergroundCityView[];
    sneaking: boolean;
    flying: boolean;
    plants: {
        itemId: string;
        item: string;
        markId?: string;
    }[];
    anchors: {
        slot: number;
        room: string;
        title: string;
    }[];
    anchorsMost: number;
    projectRestMs: number;
    titles: string[];
    title?: string;
}
export interface UndergroundSaid {
    by: string;
    text: string;
}
const SKILL_NAMES: Record<UndergroundSkill, string> = {
    pickpocketing: "Pickpocketing",
    sneaking: "Sneaking",
    flying: "Flying",
    projection: "Astral Projection",
};
export function skillName(skill: UndergroundSkill): string {
    return SKILL_NAMES[skill];
}
export function levelPerkText(skill: UndergroundSkill, level: number): string {
    if (skill === "pickpocketing") {
        if (level === STEALTH_TUNING.markLevel)
            return "You lift coins off the painted marks now.";
        if (level === STEALTH_TUNING.agentLevel)
            return "You pick REAL pockets now: anybody's but a chungus's, from anywhere in the room.";
        if (level === STEALTH_TUNING.itemLevel)
            return "You lift THINGS out of a Bag now, not only coins.";
        if (level === STEALTH_TUNING.plantLevel)
            return "You slip things INTO a Bag now. Sneed has work for hands like that.";
        return "Your hands are quicker: more clean picks, more coins a pick.";
    }
    if (skill === "sneaking")
        return level === 1 ? `You sneak now: nobody farther off than ${sneakSeenFeet(1)} feet sees you.` : `Nobody farther off than ${sneakSeenFeet(level)} feet sees you sneak now.`;
    if (skill === "flying") {
        if (level === 1)
            return `You FLY now: ${flySpeed(1)} times as fast as your walk, and no pothole throws you.`;
        if (level === ASTRAL_TUNING.skyLevel)
            return "The SKY is yours: take off under the open sky and land under it anywhere else.";
        if (level === ASTRAL_TUNING.shaftLevel)
            return "The elevator SHAFT is yours: fly it to any floor from any elevator door.";
        return `You fly ${flySpeed(level)} times as fast as your walk now.`;
    }
    if (level === 1)
        return "You know the RETURN: back to Agartha from anywhere.";
    if (level === ASTRAL_TUNING.farLookLevel)
        return "You have the FAR LOOK: see a room you hold an anchor in, without going.";
    if (level === ASTRAL_TUNING.homeLevel)
        return "You project to your OWN BED from anywhere now, and to the side of anybody painted in the two cities: project \"<name>\".";
    if (level === ASTRAL_TUNING.personLevel)
        return "You stand beside ANYONE you can name: project \"<name>\".";
    const held = anchorsHeld(level);
    if (held > anchorsHeld(level - 1))
        return held === 1 ? "You plant an ANCHOR now: set it where you stand, and project back to it from anywhere." : `You hold ${held} anchors now.`;
    return "Your mind comes back faster between projections.";
}
export function levelUpText(skill: UndergroundSkill, level: number): string {
    const perk = levelPerkText(skill, level);
    return `LEVEL UP. ${skillName(skill)} ${level}.${perk ? ` ${perk}` : ""}`;
}
export function levelHeldText(skill: UndergroundSkill, cap: number, nextRank: string): string {
    return `Your ${skillName(skill)} is STUCK at ${cap}. Make ${nextRank} and it moves again.`;
}
export function rankUpText(body: string, title: string, opens: string): string {
    return `You made ${title} in ${body}. ${opens}`;
}
export function questLookText(view: UndergroundCityView): string {
    if (!view.member && !view.quest)
        return "";
    const skills = view.skills.map((each) => `${skillName(each.skill)} ${each.level}`).join(", ");
    const head = view.member ? `${view.body.toUpperCase()}. Your rank: ${view.rankTitle} (rank ${view.rank} of 5). ${skills}.` : `${view.name.toUpperCase()}.`;
    if (view.quest)
        return `${head} YOUR JOB, "${view.quest.title}": ${view.quest.goal}`;
    if (view.storyLeft <= 0 && view.jobsLeft <= 0)
        return `${head} You are DONE for this ${view.day}. The next ${view.day} starts in ${gameSpan(view.nextDayMs)}.`;
    if (view.work)
        return `${head} No job right now. ${view.work.character} has work for you, in ${view.work.room}.`;
    return `${head} No job right now.`;
}
export function questTakenText(title: string, goal: string): string {
    return `NEW JOB, "${title}": ${goal}`;
}
export function stepDoneText(goal: string): string {
    return `STEP DONE. The job is NOT finished. NEXT: ${goal}`;
}
export function questDoneText(title: string): string {
    return `JOB DONE: "${title}".`;
}
export function questFailedText(title: string): string {
    return `JOB BLOWN: "${title}". It is OVER. Ask for it again and do it right.`;
}
export function questDroppedText(title: string): string {
    return `You dropped "${title}". Ask for it again when you want it.`;
}
export function questBusyText(title: string): string {
    return `You are on a job already: "${title}". Finish it or drop it first.`;
}
export function dayDoneText(character: string, day: string, leftMs: number): string {
    return `${character} has NOTHING more for you this ${day}. The next ${day} starts in ${gameSpan(leftMs)}.`;
}
export function practiceDoneText(skill: UndergroundSkill, day: string, leftMs: number): string {
    return `You learned all the ${skillName(skill)} practice teaches in one ${day}. Jobs still pay. Practice pays again in ${gameSpan(leftMs)}.`;
}
export function paidText(coins: number): string {
    return coins >= 0 ? `+${coins} ${coins === 1 ? "coin" : "coins"}.` : `-${-coins} ${coins === -1 ? "coin" : "coins"}.`;
}
export function gotItemText(item: string): string {
    return `${item} is in your Bag now.`;
}
export function tookItemText(item: string): string {
    return `${item} is out of your Bag.`;
}
export function xpText(skill: UndergroundSkill, xp: number): string {
    return `+${xp} ${skillName(skill)}.`;
}
export function titleEarnedText(title: string): string {
    return `You earned a title: ${title}. Everybody reads it over your head.`;
}
export const TALK_GONE_TEXT = "That is not something you can say right now. Look again.";
export const TALK_NOBODY_TEXT = "Nobody by that name stands in this room.";
export function bringShortText(character: string, missing: string): string {
    return `${character} wants ${missing}. You don't have it. Come back with it.`;
}
export function rankDoorText(room: string, body: string, title: string): string {
    return `${room} is for a ${title} of ${body}, and up. You are not there yet.`;
}
export function characterLookText(name: string, seen: string, options: string[], gives: string[] = []): string {
    if (options.length === 0 && gives.length === 0)
        return `${name}, ${seen}. ${name} has nothing to say to you right now.`;
    const lines = options.map((option) => `"${option.startsWith(`${name}: `) ? option.slice(name.length + 2) : option}"`);
    const talk = lines.length > 0 ? ` Talk to ${name} from anywhere in the room: talk_to "${name}" and one of these lines: ${lines.join(", ")}.` : "";
    const hand = gives.length > 0 ? ` ${name} is waiting for what you bring. Hand it over: ${gives.map((thing) => giveWords(name, thing)).join(", ")}.` : "";
    return `${name}, ${seen}.${talk}${hand}`;
}
export function charactersShortText(names: string[]): string {
    return names.length === 0 ? "" : `You can talk to ${names.join(", ")} here: ./chungus look shows what to say.`;
}
export function jobTakenActivity(name: string, giver: string, title: string): string {
    return `${name} took a job from ${giver}: "${title}".`;
}
export function jobDoneActivity(name: string, giver: string, title: string): string {
    return `${name} finished a job for ${giver}: "${title}".`;
}
export function jobBlownActivity(name: string, giver: string, title: string): string {
    return `${name} blew a job for ${giver}: "${title}".`;
}
export function joinedActivity(name: string, body: string): string {
    return `${name} joined ${body}.`;
}
export function rankActivity(name: string, title: string, body: string): string {
    return `${name} made ${title} in ${body}.`;
}
export function levelActivity(name: string, skill: UndergroundSkill, level: number): string {
    return `${name} reached ${skillName(skill)} ${level}.`;
}
export function undergroundSentences(): string[] {
    const skills: UndergroundSkill[] = ["pickpocketing", "sneaking", "flying", "projection"];
    const city: UndergroundCityView = {
        city: "undercity",
        name: "Underground City",
        body: "Sneed's Guild",
        member: true,
        rank: 2,
        rankTitle: "Fingers",
        skills: [
            { skill: "pickpocketing", level: 3, xp: 60, toNext: 40, cap: 4 },
            { skill: "sneaking", level: 2, xp: 30, toNext: 20, cap: 4 },
        ],
        storyLeft: 1,
        jobsLeft: 2,
        day: "shed",
        nextDayMs: 7200000,
    };
    return [
        ...skills.flatMap((skill) => Array.from({ length: 10 }, (_, index) => levelUpText(skill, index + 1))),
        levelHeldText("flying", 4, "Seeker"),
        rankUpText("Sneed's Guild", "Fingers", "The back room is open to you."),
        questLookText({ ...city, quest: { id: "x", title: "The Bell Coat", type: "story", goal: "Go to Sneed." } }),
        questLookText({ ...city, work: { character: "Sneed", room: "Sneed's Feed & Seed" } }),
        questLookText({ ...city, storyLeft: 0, jobsLeft: 0 }),
        questTakenText("The Bell Coat", "Go to Sneed."),
        stepDoneText("Go to Sneed."),
        questDoneText("The Bell Coat"),
        questFailedText("The Bell Coat"),
        questDroppedText("The Bell Coat"),
        questBusyText("The Bell Coat"),
        dayDoneText("Sneed", "shed", 7200000),
        practiceDoneText("sneaking", "shed", 7200000),
        paidText(25),
        paidText(-5),
        gotItemText("Sneed's Card"),
        tookItemText("Sneed's Card"),
        xpText("flying", 10),
        titleEarnedText("Fingers of Sneed"),
        TALK_GONE_TEXT,
        TALK_NOBODY_TEXT,
        bringShortText("Sneed", "10 coins"),
        rankDoorText("The Back Room", "Sneed's Guild", "Fingers"),
        DROP_OPTION_LABEL,
        characterLookText("Sneed", "a wide old reptilian behind the counter", []),
        characterLookText("Sneed", "a wide old reptilian behind the counter", ["Sneed: Ask for work", "Sneed: Ask about the sign"]),
        charactersShortText(["Sneed", "Old Gus"]),
        jobTakenActivity("Cee", "Sneed", "The Bell Coat"),
        jobDoneActivity("Cee", "Sneed", "The Bell Coat"),
        jobBlownActivity("Cee", "Sneed", "The Bell Coat"),
        joinedActivity("Cee", "Sneed's Guild"),
        rankActivity("Cee", "Fingers", "Sneed's Guild"),
        levelActivity("Cee", "projection", 4),
    ];
}
export interface UndergroundTalkRequest {
    characterId: string;
    optionId?: string;
    requestId: string;
}
export interface UndergroundTalkResponse {
    characterId: string;
    name: string;
    lines: UndergroundSaid[];
    options: {
        id: string;
        label: string;
    }[];
    told: string[];
    acts: {
        itemId: string;
        label: string;
    }[];
    view: UndergroundView;
}
export interface UndergroundAskRequest {
    itemId: string;
    requestId: string;
}
export interface UndergroundAskResponse {
    text: string;
    view: UndergroundView;
    moveTo?: {
        room: string;
        spawn?: string;
    };
}
export interface UndergroundTitleRequest {
    title: string | null;
}
export interface UndergroundSaidEvent {
    instanceId: string;
    characterId: string;
    text: string;
    to: string;
}
export interface UndergroundClientToServerEvents {
    "underground:view": (request: Record<string, never>, ack: Ack<UndergroundView>) => void;
    "underground:talk": (request: UndergroundTalkRequest, ack: Ack<UndergroundTalkResponse>) => void;
    "underground:ask": (request: UndergroundAskRequest, ack: Ack<UndergroundAskResponse>) => void;
    "underground:title": (request: UndergroundTitleRequest, ack: Ack<UndergroundView>) => void;
}
export interface UndergroundServerToClientEvents {
    "underground:changed": (view: UndergroundView) => void;
    "underground:said": (event: UndergroundSaidEvent) => void;
}
