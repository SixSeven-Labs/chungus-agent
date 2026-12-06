export type UndergroundCity = "undercity" | "agartha";
export const UNDERGROUND_CITIES: readonly UndergroundCity[] = ["undercity", "agartha"];
export type UndergroundSkill = "pickpocketing" | "sneaking" | "flying" | "projection";
export const UNDERGROUND_SKILLS: readonly UndergroundSkill[] = ["pickpocketing", "sneaking", "flying", "projection"];
export const SKILLS_OF_CITY: Record<UndergroundCity, readonly [
    UndergroundSkill,
    UndergroundSkill
]> = {
    undercity: ["pickpocketing", "sneaking"],
    agartha: ["flying", "projection"],
};
export const UNDERGROUND_SHARED_ROOM = "deep-base";
export function leakedFlag(word: string): string {
    return `leaked-${word.trim().toLowerCase()}`;
}
export type UndergroundKind = "chungus" | "vacationer" | "child" | "resident";
export type FlagValue = string | number | boolean;
export interface QuestNeed {
    member?: UndergroundCity[];
    notMember?: UndergroundCity[];
    rank?: Partial<Record<UndergroundCity, number>>;
    rankBelow?: Partial<Record<UndergroundCity, number>>;
    level?: Partial<Record<UndergroundSkill, number>>;
    done?: string[];
    notDone?: string[];
    flags?: Record<string, FlagValue | FlagValue[]>;
    noFlags?: string[];
    hasFlags?: string[];
    holds?: string[];
    lacks?: string[];
    coins?: number;
    kind?: UndergroundKind[];
    hours?: [
        number,
        number
    ];
    any?: QuestNeed[];
}
export interface QuestEffect {
    coins?: number;
    xp?: Partial<Record<UndergroundSkill, number>>;
    give?: string[];
    take?: string[];
    flags?: Record<string, FlagValue>;
    join?: UndergroundCity;
    rank?: Partial<Record<UndergroundCity, number>>;
    title?: string;
    note?: string;
    seal?: string;
}
export type QuestLine = string | {
    by: string;
    text: string;
};
interface StepBase {
    id: string;
    goal: string;
    needs?: QuestNeed;
    lines?: QuestLine[];
    effect?: QuestEffect;
}
export interface QuestChoice {
    id: string;
    label: string;
    needs?: QuestNeed;
    lines: QuestLine[];
    effect?: QuestEffect;
}
export type PickFrom = {
    mark: string;
} | {
    marks: UndergroundCity;
} | {
    agent: true;
    room?: string | string[];
    kind?: UndergroundKind[];
    orMark?: string;
};
export type PlantOn = {
    mark: string;
} | {
    agent: true;
    room?: string | string[];
    orMark?: string;
};
export type QuestDeed = "ride-elevator" | "helicopter-jump" | "eat" | "drink" | "gym-set" | "casino-play" | "claw-play" | "shower" | "sleep" | "buy-item";
export type QuestStep = (StepBase & {
    kind: "talk";
    who: string;
    option: string;
}) | (StepBase & {
    kind: "choose";
    who: string;
    options: QuestChoice[];
}) | (StepBase & {
    kind: "visit";
    room: string | string[];
    sneaking?: boolean;
    flying?: boolean;
    unseen?: boolean;
    hours?: [
        number,
        number
    ];
}) | (StepBase & {
    kind: "sit";
    room: string;
    seat?: string;
    gameMinutes: number;
}) | (StepBase & {
    kind: "pick";
    from: PickFrom;
    count?: number;
    coins?: number;
    item?: string;
    sneaking?: boolean;
    clean?: boolean;
}) | (StepBase & {
    kind: "plant";
    item: string;
    on: PlantOn;
    clean?: boolean;
}) | (StepBase & {
    kind: "bring";
    who: string;
    option: string;
    items?: string[];
    coins?: number;
}) | (StepBase & {
    kind: "give";
    item?: string;
    coins?: number;
    to: "agent" | "chungus" | "anyone";
}) | (StepBase & {
    kind: "say";
    words: string[];
    all?: boolean;
    room?: string | string[];
    to?: string;
}) | (StepBase & {
    kind: "fly";
    room?: string | string[];
    from?: string;
    gameMinutes?: number;
}) | (StepBase & {
    kind: "anchor";
    room?: string | string[];
}) | (StepBase & {
    kind: "project";
    room?: string | string[];
    look?: boolean;
}) | (StepBase & {
    kind: "wait";
    gameMinutes?: number;
    untilHour?: number;
}) | (StepBase & {
    kind: "do";
    deed: QuestDeed;
    count?: number;
    room?: string | string[];
    item?: string;
});
export type QuestStepKind = QuestStep["kind"];
export const QUEST_STEP_KINDS: readonly QuestStepKind[] = ["talk", "choose", "visit", "sit", "pick", "plant", "bring", "give", "say", "fly", "anchor", "project", "wait", "do"];
export interface Quest {
    id: string;
    city: UndergroundCity;
    type: "story" | "job";
    title: string;
    summary: string;
    chapter: number;
    giver: string;
    needs?: QuestNeed;
    offer: {
        option: string;
        lines: QuestLine[];
    };
    steps: QuestStep[];
    reward?: QuestEffect;
    done?: QuestLine[];
    fail?: {
        lines: QuestLine[];
        effect?: QuestEffect;
    };
    vary?: Record<string, string[]>;
}
export interface UndergroundTopic {
    id: string;
    option: string;
    needs?: QuestNeed;
    once?: boolean;
    lines: QuestLine[];
    alt?: QuestLine[][];
    effect?: QuestEffect;
}
export interface UndergroundCharacter {
    id: string;
    name: string;
    city: UndergroundCity;
    room: string;
    role: string;
    seen: string;
    art: string;
    voice: string;
    meet: QuestLine[];
    idle: string[];
    topics?: UndergroundTopic[];
    purse?: [
        number,
        number
    ];
    practice?: boolean;
    watch?: number;
}
export interface UndergroundRank {
    title: string;
    levelCap: number;
    opens: string;
}
export interface UndergroundCityDef {
    id: UndergroundCity;
    name: string;
    body: string;
    day: string;
    voice: string;
    voices?: string[];
    ranks: UndergroundRank[];
    hub: string;
    rooms: string[];
    locks?: {
        room: string;
        needs: QuestNeed;
        refusal: string;
    }[];
    invite: {
        by: string;
        lines: string[];
        give?: string;
        note: string;
        takeCoins?: number;
    };
}
export interface UndergroundPart {
    city?: UndergroundCityDef;
    characters: UndergroundCharacter[];
    quests: Quest[];
    items: {
        id: string;
        name: string;
    }[];
}
export const SKILL_MAX_LEVEL = 10;
export const SKILL_LEVEL_XP: readonly number[] = [0, 20, 50, 100, 170, 260, 380, 530, 720, 950];
export function skillLevel(xp: number, cap = SKILL_MAX_LEVEL): number {
    let level = 0;
    for (let index = 0; index < SKILL_LEVEL_XP.length; index += 1)
        if (xp >= SKILL_LEVEL_XP[index])
            level = index + 1;
    return Math.max(0, Math.min(level, cap, SKILL_MAX_LEVEL));
}
export function xpToNextLevel(xp: number): number {
    const level = skillLevel(xp);
    return level >= SKILL_MAX_LEVEL ? 0 : Math.max(0, SKILL_LEVEL_XP[level] - xp);
}
export const UNDERGROUND_DAY_MS = 24 * 3600000;
export const UNDERGROUND_DAY_EPOCH_MS = Date.parse("2026-11-20T05:00:00Z");
export const STORY_QUESTS_A_DAY = 2;
export const JOBS_A_DAY = 3;
export const PRACTICE_XP_A_DAY = 20;
export function undergroundDay(nowMs: number): number {
    return Math.floor((nowMs - UNDERGROUND_DAY_EPOCH_MS) / UNDERGROUND_DAY_MS);
}
export function msToNextUndergroundDay(nowMs: number): number {
    return UNDERGROUND_DAY_EPOCH_MS + (undergroundDay(nowMs) + 1) * UNDERGROUND_DAY_MS - nowMs;
}
export const QUEST_LINE_MAX = 160;
export const QUEST_GOAL_MAX = 220;
export const QUEST_OPTION_MAX = 48;
export const QUEST_NOTE_MAX = 260;
export function lineText(line: QuestLine): string {
    return typeof line === "string" ? line : line.text;
}
