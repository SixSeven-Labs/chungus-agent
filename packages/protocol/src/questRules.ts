import { GAME_RATE, gameHour } from "./gameClock.js";
import { talkWords } from "./verbs.js";
import type { UndergroundContent } from "./questCheck.js";
import { JOBS_A_DAY, PRACTICE_XP_A_DAY, SKILLS_OF_CITY, SKILL_LEVEL_XP, SKILL_MAX_LEVEL, STORY_QUESTS_A_DAY, UNDERGROUND_CITIES, leakedFlag, lineText, msToNextUndergroundDay, skillLevel, undergroundDay, xpToNextLevel, type FlagValue, type PlantOn, type Quest, type QuestDeed, type QuestEffect, type QuestLine, type QuestNeed, type QuestStep, type UndergroundCharacter, type UndergroundCity, type UndergroundCityDef, type UndergroundKind, type UndergroundSkill, } from "./quests.js";
import { DROP_OPTION_LABEL, TALK_GONE_TEXT, TALK_NOBODY_TEXT, TALK_OPTIONS_MOST, bringShortText, dayDoneText, gotItemText, levelHeldText, levelUpText, paidText, practiceDoneText, questBusyText, questDoneText, questDroppedText, questFailedText, questTakenText, rankUpText, stepDoneText, talkOptionId, talkOptionOf, titleEarnedText, tookItemText, xpText, type TalkOption, type UndergroundCityView, type UndergroundSaid, } from "./underground.js";
export const GAME_MINUTE_MS = 60000 / GAME_RATE;
export interface QuestProgress {
    step: number;
    count: number;
    takenAt: number;
    stepAt: number;
    vary?: Record<string, string>;
}
export interface UndergroundRecord {
    rank: Partial<Record<UndergroundCity, number>>;
    xp: Partial<Record<UndergroundSkill, number>>;
    flags: Record<string, FlagValue>;
    active: Record<string, QuestProgress>;
    done: Record<string, {
        at: number;
        times: number;
    }>;
    day: {
        n: number;
        story: Partial<Record<UndergroundCity, number>>;
        jobs: Partial<Record<UndergroundCity, number>>;
        practice: Partial<Record<UndergroundSkill, number>>;
        jobIds: string[];
    };
    met: string[];
    asked: string[];
    topicTimes: Record<string, number>;
    titles: string[];
    title?: string;
    anchors: {
        slot: number;
        room: string;
    }[];
    projectedAt?: number;
    farLookedAt?: number;
    marks: Record<string, number>;
    pickedAt?: number;
    invited: Partial<Record<UndergroundCity, number>>;
    seals: Record<string, number>;
}
export function emptyUndergroundRecord(): UndergroundRecord {
    return { rank: {}, xp: {}, flags: {}, active: {}, done: {}, day: { n: 0, story: {}, jobs: {}, practice: {}, jobIds: [] }, met: [], asked: [], topicTimes: {}, titles: [], anchors: [], marks: {}, invited: {}, seals: {} };
}
export function undergroundRecordOf(saved: unknown): UndergroundRecord {
    const empty = emptyUndergroundRecord();
    if (!saved || typeof saved !== "object")
        return empty;
    const from = saved as Partial<UndergroundRecord>;
    return {
        ...empty,
        ...from,
        day: { ...empty.day, ...(from.day ?? {}) },
        rank: { ...(from.rank ?? {}) },
        xp: { ...(from.xp ?? {}) },
        flags: { ...(from.flags ?? {}) },
        active: { ...(from.active ?? {}) },
        done: { ...(from.done ?? {}) },
        met: [...(from.met ?? [])],
        asked: [...(from.asked ?? [])],
        topicTimes: { ...(from.topicTimes ?? {}) },
        titles: [...(from.titles ?? [])],
        anchors: [...(from.anchors ?? [])],
        marks: { ...(from.marks ?? {}) },
        invited: { ...(from.invited ?? {}) },
        seals: { ...(from.seals ?? {}) },
    };
}
export function sealedWordsHeard(record: UndergroundRecord, text: string): UndergroundRecord | undefined {
    const words = Object.keys(record.seals ?? {});
    if (words.length === 0)
        return undefined;
    const heard = text.toLowerCase();
    const leaked = words.filter((word) => new RegExp(`\\b${word}\\b`).test(heard));
    if (leaked.length === 0)
        return undefined;
    const copy = undergroundRecordOf(structuredClone(record));
    for (const word of leaked) {
        const flag = leakedFlag(word);
        copy.flags[flag] = (typeof copy.flags[flag] === "number" ? (copy.flags[flag] as number) : 0) + 1;
    }
    return copy;
}
export interface QuestActor {
    kind: UndergroundKind;
    coins: number;
    items: Readonly<Record<string, number>>;
    here?: {
        room: string;
        sneaking: boolean;
        flying: boolean;
    };
}
export interface QuestIndex {
    content: UndergroundContent;
    quests: ReadonlyMap<string, Quest>;
    characters: ReadonlyMap<string, UndergroundCharacter>;
    cities: ReadonlyMap<UndergroundCity, UndergroundCityDef>;
    itemNames: ReadonlyMap<string, string>;
    roomTitle: (room: string) => string;
    itemName: (item: string) => string;
}
export function questIndex(content: UndergroundContent, names: {
    roomTitle?: (room: string) => string;
    itemName?: (item: string) => string;
} = {}): QuestIndex {
    const itemNames = new Map(content.items.map((item) => [item.id, item.name]));
    return {
        content,
        quests: new Map(content.quests.map((quest) => [quest.id, quest])),
        characters: new Map(content.characters.map((who) => [who.id, who])),
        cities: new Map(content.cities.map((city) => [city.id, city])),
        itemNames,
        roomTitle: names.roomTitle ?? ((room) => room),
        itemName: (item) => itemNames.get(item) ?? names.itemName?.(item) ?? item,
    };
}
export type WalletOp = {
    coins: number;
} | {
    give: string;
} | {
    take: string;
};
export interface QuestOutcome {
    record: UndergroundRecord;
    said: UndergroundSaid[];
    told: string[];
    wallet: WalletOp[];
    notes: string[];
    refused?: string;
    changed: boolean;
}
export type QuestEvent = {
    type: "enter";
    room: string;
    from?: string;
    sneaking: boolean;
    flying: boolean;
    unseen: boolean;
} | {
    type: "tick";
    seated?: {
        room: string;
        seat: string;
        sinceMs: number;
    };
    flyingSinceMs?: number;
} | {
    type: "picked";
    clean: boolean;
    from: "mark" | "agent";
    markId?: string;
    victimKind?: UndergroundKind;
    room: string;
    coins: number;
    item?: string;
    sneaking: boolean;
} | {
    type: "planted";
    clean: boolean;
    item: string;
    onMark?: string;
    room: string;
} | {
    type: "gave";
    to: "agent" | "chungus";
    item?: string;
    coins?: number;
} | {
    type: "said";
    text: string;
    room: string;
} | {
    type: "anchored";
    room: string;
} | {
    type: "projected";
    room: string;
    look: boolean;
} | {
    type: "deed";
    deed: QuestDeed;
    room?: string;
    item?: string;
};
export function cityOfSkill(skill: UndergroundSkill): UndergroundCity {
    return SKILLS_OF_CITY.undercity.includes(skill) ? "undercity" : "agartha";
}
export function rankOf(record: UndergroundRecord, city: UndergroundCity): number {
    return Math.max(0, Math.floor(record.rank[city] ?? 0));
}
export function levelCapOf(index: QuestIndex, record: UndergroundRecord, city: UndergroundCity): number {
    const rank = rankOf(record, city);
    if (rank < 1)
        return 0;
    return index.cities.get(city)?.ranks[Math.min(rank, 5) - 1]?.levelCap ?? SKILL_MAX_LEVEL;
}
export function levelOf(index: QuestIndex, record: UndergroundRecord, skill: UndergroundSkill): number {
    const cap = levelCapOf(index, record, cityOfSkill(skill));
    return cap < 1 ? 0 : skillLevel(record.xp[skill] ?? 0, cap);
}
export function rankTitleOf(index: QuestIndex, record: UndergroundRecord, city: UndergroundCity): string {
    const rank = rankOf(record, city);
    return rank < 1 ? "" : index.cities.get(city)?.ranks[Math.min(rank, 5) - 1]?.title ?? "";
}
function rolled(record: UndergroundRecord, now: number): UndergroundRecord {
    const copy = undergroundRecordOf(structuredClone(record));
    const today = undergroundDay(now);
    if (copy.day.n !== today)
        copy.day = { n: today, story: {}, jobs: {}, practice: {}, jobIds: [] };
    return copy;
}
function fill(text: string, vary: Record<string, string> | undefined, flags?: Record<string, FlagValue>, roomTitle?: (room: string) => string): string {
    if (!text.includes("{"))
        return text;
    return text.replace(/\{([\w-]+)\}/g, (whole, name: string) => {
        if (vary && vary[name] !== undefined)
            return roomTitle && name === "room" ? roomTitle(vary[name]) : vary[name];
        const flag = flags?.[name];
        return typeof flag === "string" || typeof flag === "number" ? String(flag) : whole;
    });
}
function rooms(value: string | string[] | undefined, vary: Record<string, string> | undefined): string[] {
    return (value === undefined ? [] : Array.isArray(value) ? value : [value]).map((room) => fill(room, vary));
}
function inHours(hours: [
    number,
    number
], now: number): boolean {
    const hour = gameHour(now);
    return hours[0] <= hours[1] ? hour >= hours[0] && hour < hours[1] : hour >= hours[0] || hour < hours[1];
}
interface Work {
    index: QuestIndex;
    record: UndergroundRecord;
    actor: QuestActor;
    now: number;
    coins: number;
    items: Record<string, number>;
    said: UndergroundSaid[];
    told: string[];
    wallet: WalletOp[];
    notes: string[];
    changed: boolean;
}
function begin(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, now: number): Work {
    return { index, record: rolled(record, now), actor, now, coins: actor.coins, items: { ...actor.items }, said: [], told: [], wallet: [], notes: [], changed: false };
}
function end(work: Work, refused?: string): QuestOutcome {
    return { record: work.record, said: work.said, told: work.told, wallet: work.wallet, notes: work.notes, changed: work.changed, ...(refused ? { refused } : {}) };
}
function holds(work: Work, need: QuestNeed | undefined): boolean {
    if (!need)
        return true;
    const { record, index } = work;
    for (const city of need.member ?? [])
        if (rankOf(record, city) < 1)
            return false;
    for (const city of need.notMember ?? [])
        if (rankOf(record, city) >= 1)
            return false;
    for (const [city, rank] of Object.entries(need.rank ?? {}))
        if (rankOf(record, city as UndergroundCity) < rank)
            return false;
    for (const [city, rank] of Object.entries(need.rankBelow ?? {}))
        if (rankOf(record, city as UndergroundCity) >= rank)
            return false;
    for (const [skill, level] of Object.entries(need.level ?? {}))
        if (levelOf(index, record, skill as UndergroundSkill) < level)
            return false;
    for (const id of need.done ?? [])
        if (!record.done[id])
            return false;
    for (const id of need.notDone ?? [])
        if (record.done[id])
            return false;
    for (const [flag, wanted] of Object.entries(need.flags ?? {})) {
        const has = record.flags[flag] ?? false;
        if (Array.isArray(wanted) ? !wanted.includes(has) : has !== wanted)
            return false;
    }
    for (const flag of need.noFlags ?? [])
        if (record.flags[flag] !== undefined && record.flags[flag] !== false)
            return false;
    for (const flag of need.hasFlags ?? [])
        if (record.flags[flag] === undefined || record.flags[flag] === false)
            return false;
    for (const item of need.holds ?? [])
        if ((work.items[item] ?? 0) < 1)
            return false;
    for (const item of need.lacks ?? [])
        if ((work.items[item] ?? 0) > 0)
            return false;
    if (need.coins !== undefined && work.coins < need.coins)
        return false;
    if (need.kind && !need.kind.includes(work.actor.kind))
        return false;
    if (need.hours && !inHours(need.hours, work.now))
        return false;
    if (need.any && need.any.length > 0 && !need.any.some((each) => holds(work, each)))
        return false;
    return true;
}
export function needHolds(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, need: QuestNeed | undefined, now: number): boolean {
    return holds(begin(index, record, actor, now), need);
}
function say(work: Work, lines: QuestLine[] | undefined, speaker: string, vary?: Record<string, string>): void {
    for (const line of lines ?? []) {
        const by = typeof line === "string" ? speaker : work.index.characters.get(line.by)?.name ?? line.by;
        work.said.push({ by, text: fill(lineText(line), vary, work.record.flags, work.index.roomTitle) });
    }
}
function gainXp(work: Work, skill: UndergroundSkill, amount: number, practice: boolean): void {
    const { record, index } = work;
    const city = cityOfSkill(skill);
    if (rankOf(record, city) < 1 || amount <= 0)
        return;
    let gain = Math.floor(amount);
    if (practice) {
        const room = PRACTICE_XP_A_DAY - (record.day.practice[skill] ?? 0);
        if (room <= 0) {
            work.told.push(practiceDoneText(skill, index.cities.get(city)?.day ?? "day", msToNextUndergroundDay(work.now)));
            return;
        }
        gain = Math.min(gain, room);
        record.day.practice[skill] = (record.day.practice[skill] ?? 0) + gain;
    }
    const before = levelOf(index, record, skill);
    const rawBefore = skillLevel(record.xp[skill] ?? 0);
    record.xp[skill] = Math.min((record.xp[skill] ?? 0) + gain, SKILL_LEVEL_XP[SKILL_LEVEL_XP.length - 1]);
    const after = levelOf(index, record, skill);
    work.changed = true;
    work.told.push(xpText(skill, gain));
    for (let level = before + 1; level <= after; level += 1)
        work.told.push(levelUpText(skill, level));
    if (after === before && skillLevel(record.xp[skill] ?? 0) > rawBefore) {
        const next = index.cities.get(city)?.ranks[rankOf(record, city)]?.title;
        if (next)
            work.told.push(levelHeldText(skill, after, next));
    }
}
function raiseRank(work: Work, city: UndergroundCity, rank: number): void {
    const { record, index } = work;
    const def = index.cities.get(city);
    if (!def || rankOf(record, city) >= rank)
        return;
    const before = SKILLS_OF_CITY[city].map((skill) => levelOf(index, record, skill));
    record.rank[city] = Math.min(5, rank);
    work.changed = true;
    const made = def.ranks[Math.min(5, rank) - 1];
    if (made)
        work.told.push(rankUpText(def.body, made.title, made.opens));
    SKILLS_OF_CITY[city].forEach((skill, at) => {
        for (let level = before[at] + 1; level <= levelOf(index, record, skill); level += 1)
            work.told.push(levelUpText(skill, level));
    });
}
function apply(work: Work, effect: QuestEffect | undefined): void {
    if (!effect)
        return;
    const { record, index } = work;
    if (effect.join)
        raiseRank(work, effect.join, 1);
    for (const [city, rank] of Object.entries(effect.rank ?? {}))
        raiseRank(work, city as UndergroundCity, rank);
    for (const [flag, value] of Object.entries(effect.flags ?? {})) {
        record.flags[flag] = value;
        work.changed = true;
    }
    if (effect.coins) {
        const moved = effect.coins > 0 ? effect.coins : -Math.min(work.coins, -effect.coins);
        if (moved !== 0) {
            work.coins += moved;
            work.wallet.push({ coins: moved });
            work.told.push(paidText(moved));
        }
    }
    for (const item of effect.take ?? []) {
        if ((work.items[item] ?? 0) < 1)
            continue;
        work.items[item] -= 1;
        work.wallet.push({ take: item });
        work.told.push(tookItemText(index.itemName(item)));
    }
    for (const item of effect.give ?? []) {
        if (index.itemNames.has(item) && (work.items[item] ?? 0) > 0)
            continue;
        work.items[item] = (work.items[item] ?? 0) + 1;
        work.wallet.push({ give: item });
        work.told.push(gotItemText(index.itemName(item)));
    }
    for (const [skill, xp] of Object.entries(effect.xp ?? {}))
        gainXp(work, skill as UndergroundSkill, xp, false);
    if (effect.title && !record.titles.includes(effect.title)) {
        record.titles.push(effect.title);
        record.title ??= effect.title;
        work.told.push(titleEarnedText(effect.title));
        work.changed = true;
    }
    if (effect.note)
        work.notes.push(effect.note);
    if (effect.seal) {
        record.seals[effect.seal] ??= work.now;
        work.changed = true;
    }
}
function speakerOf(work: Work, quest: Quest, step?: QuestStep): string {
    const { index } = work;
    if (step && (step.kind === "talk" || step.kind === "choose" || step.kind === "bring"))
        return index.characters.get(step.who)?.name ?? step.who;
    if (step)
        return index.cities.get(quest.city)?.voice ?? "";
    return index.characters.get(quest.giver)?.name ?? quest.giver;
}
function stepAt(work: Work, quest: Quest, progress: QuestProgress): QuestStep | undefined {
    while (progress.step < quest.steps.length && !holds(work, quest.steps[progress.step].needs))
        progress.step += 1;
    return quest.steps[progress.step];
}
function finish(work: Work, quest: Quest, progress: QuestProgress): void {
    const { record } = work;
    delete record.active[quest.id];
    record.done[quest.id] = { at: work.now, times: (record.done[quest.id]?.times ?? 0) + 1 };
    if (quest.type === "story")
        record.day.story[quest.city] = (record.day.story[quest.city] ?? 0) + 1;
    else {
        record.day.jobs[quest.city] = (record.day.jobs[quest.city] ?? 0) + 1;
        record.day.jobIds.push(quest.id);
    }
    say(work, quest.done, speakerOf(work, quest), progress.vary);
    work.told.push(questDoneText(quest.title));
    apply(work, quest.reward);
    work.changed = true;
}
function visitHolds(work: Work, step: QuestStep, progress: QuestProgress, at: {
    room: string;
    sneaking: boolean;
    flying: boolean;
    unseen: boolean;
}): boolean {
    if (step.kind !== "visit")
        return false;
    if (!rooms(step.room, progress.vary).includes(at.room))
        return false;
    if (step.sneaking && !at.sneaking)
        return false;
    if (step.flying && !at.flying)
        return false;
    if (step.unseen && !at.unseen)
        return false;
    if (step.hours && !inHours(step.hours, work.now))
        return false;
    return true;
}
function completeStep(work: Work, quest: Quest, progress: QuestProgress, step: QuestStep): void {
    say(work, step.lines, speakerOf(work, quest, step), progress.vary);
    apply(work, step.effect);
    progress.step += 1;
    progress.count = 0;
    progress.stepAt = work.now;
    work.changed = true;
    const next = stepAt(work, quest, progress);
    if (!next) {
        finish(work, quest, progress);
        return;
    }
    work.told.push(stepDoneText(fill(next.goal, progress.vary, undefined, work.index.roomTitle)));
    const here = work.actor.here;
    if (here && visitHolds(work, next, progress, { ...here, unseen: false }))
        completeStep(work, quest, progress, next);
}
function failQuest(work: Work, quest: Quest, progress: QuestProgress): void {
    delete work.record.active[quest.id];
    say(work, quest.fail?.lines, speakerOf(work, quest), progress.vary);
    work.told.push(questFailedText(quest.title));
    apply(work, quest.fail?.effect);
    work.changed = true;
}
function activeIn(work: Work, city: UndergroundCity): Quest | undefined {
    for (const id of Object.keys(work.record.active)) {
        const quest = work.index.quests.get(id);
        if (quest?.city === city)
            return quest;
    }
    return undefined;
}
function offerable(work: Work, quest: Quest): boolean {
    const { record } = work;
    if (record.active[quest.id] || activeIn(work, quest.city))
        return false;
    if (quest.type === "story") {
        if (record.done[quest.id])
            return false;
        if ((record.day.story[quest.city] ?? 0) >= STORY_QUESTS_A_DAY)
            return false;
    }
    else {
        if (record.day.jobIds.includes(quest.id))
            return false;
        if ((record.day.jobs[quest.city] ?? 0) >= JOBS_A_DAY)
            return false;
    }
    return holds(work, quest.needs);
}
function offersOf(work: Work, characterId: string): Quest[] {
    const mine = work.index.content.quests.filter((quest) => quest.giver === characterId && offerable(work, quest));
    const story = mine.find((quest) => quest.type === "story");
    const jobs = mine.filter((quest) => quest.type === "job");
    const job = jobs.length > 0 ? jobs[((work.record.day.n % jobs.length) + jobs.length) % jobs.length] : undefined;
    return [story, job].filter((quest): quest is Quest => quest !== undefined);
}
interface Option {
    option: TalkOption;
    label: string;
    give?: string;
}
export function giveLabel(step: {
    items?: string[];
    coins?: number;
}, itemName: (item: string) => string): string {
    return step.items?.length ? itemName(step.items[0]) : `${step.coins ?? 0} coins`;
}
function optionsOf(work: Work, character: UndergroundCharacter): Option[] {
    const { record, index } = work;
    const steps: Option[] = [];
    const drops: Option[] = [];
    for (const [id, progress] of Object.entries(record.active)) {
        const quest = index.quests.get(id);
        if (!quest)
            continue;
        const step = stepAt(work, quest, progress);
        if (step && (step.kind === "talk" || step.kind === "bring") && step.who === character.id)
            steps.push({ option: { kind: "step", questId: id, stepId: step.id }, label: step.option, ...(step.kind === "bring" ? { give: giveLabel(step, index.itemName) } : {}) });
        if (step && step.kind === "choose" && step.who === character.id) {
            for (const choice of step.options)
                if (holds(work, choice.needs))
                    steps.push({ option: { kind: "choice", questId: id, stepId: step.id, choiceId: choice.id }, label: choice.label });
        }
        if (quest.giver === character.id)
            drops.push({ option: { kind: "drop", questId: id }, label: DROP_OPTION_LABEL });
    }
    const offers = offersOf(work, character.id).map((quest) => ({ option: { kind: "offer", questId: quest.id } as TalkOption, label: quest.offer.option }));
    const topics = (character.topics ?? [])
        .filter((topic) => holds(work, topic.needs) && !(topic.once && record.asked.includes(`${character.id}/${topic.id}`)))
        .map((topic) => ({ option: { kind: "topic", topicId: topic.id } as TalkOption, label: topic.option }));
    const room = Math.max(0, TALK_OPTIONS_MOST - steps.length - offers.length - drops.length);
    return [...steps, ...offers, ...topics.slice(0, room), ...drops];
}
export function talkOptions(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, characterId: string, now: number): {
    id: string;
    label: string;
    give?: string;
}[] {
    const character = index.characters.get(characterId);
    if (!character)
        return [];
    return optionsOf(begin(index, record, actor, now), character).map((each) => ({ id: talkOptionId(each.option), label: each.label, ...(each.give ? { give: each.give } : {}) }));
}
function draw(vary: Record<string, string[]> | undefined, roll: number): Record<string, string> | undefined {
    if (!vary)
        return undefined;
    const drawn: Record<string, string> = {};
    Object.entries(vary).forEach(([name, values], at) => {
        const spin = (Math.abs(roll) * (at + 1) * 7.13) % 1;
        drawn[name] = values[Math.min(values.length - 1, Math.floor(spin * values.length))];
    });
    return drawn;
}
export function talk(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, characterId: string, optionId: string | undefined, now: number, roll = 0): QuestOutcome {
    const work = begin(index, record, actor, now);
    const character = index.characters.get(characterId);
    if (!character)
        return end(work, TALK_NOBODY_TEXT);
    const options = optionsOf(work, character);
    const chosen = optionId === undefined ? undefined : options.find((each) => talkOptionId(each.option) === optionId);
    if (optionId !== undefined && !chosen) {
        const asked = talkOptionOf(optionId);
        const quest = asked?.kind === "offer" ? index.quests.get(asked.questId) : undefined;
        if (quest && !work.record.active[quest.id]) {
            const busy = activeIn(work, quest.city);
            if (busy)
                return end(work, questBusyText(busy.title));
            const used = quest.type === "story" ? (work.record.day.story[quest.city] ?? 0) >= STORY_QUESTS_A_DAY : (work.record.day.jobs[quest.city] ?? 0) >= JOBS_A_DAY;
            if (used)
                return end(work, dayDoneText(character.name, index.cities.get(quest.city)?.day ?? "day", msToNextUndergroundDay(now)));
        }
        return end(work, TALK_GONE_TEXT);
    }
    if (!work.record.met.includes(character.id)) {
        work.record.met.push(character.id);
        say(work, character.meet, character.name);
        work.changed = true;
    }
    if (!chosen) {
        if (options.length === 0 && work.said.length === 0 && character.idle.length > 0)
            work.said.push({ by: character.name, text: character.idle[(work.record.day.n + work.record.met.length) % character.idle.length] });
        return end(work);
    }
    const option = chosen.option;
    if (option.kind === "drop") {
        const quest = index.quests.get(option.questId);
        delete work.record.active[option.questId];
        work.told.push(questDroppedText(quest?.title ?? option.questId));
        work.changed = true;
        return end(work);
    }
    if (option.kind === "topic") {
        const topic = character.topics?.find((each) => each.id === option.topicId);
        if (!topic)
            return end(work, TALK_GONE_TEXT);
        const key = `${character.id}/${topic.id}`;
        const versions = [topic.lines, ...(topic.alt ?? [])];
        const times = work.record.topicTimes[key] ?? 0;
        say(work, versions[times % versions.length], character.name);
        if (versions.length > 1)
            work.record.topicTimes[key] = times + 1;
        if (topic.once)
            work.record.asked.push(key);
        const { xp, ...rest } = topic.effect ?? {};
        apply(work, rest);
        for (const [skill, amount] of Object.entries(xp ?? {}))
            gainXp(work, skill as UndergroundSkill, amount, true);
        work.changed = true;
        return end(work);
    }
    if (option.kind === "offer") {
        const quest = index.quests.get(option.questId);
        if (!quest)
            return end(work, TALK_GONE_TEXT);
        const progress: QuestProgress = { step: 0, count: 0, takenAt: now, stepAt: now, vary: draw(quest.vary, roll) };
        work.record.active[quest.id] = progress;
        work.changed = true;
        say(work, quest.offer.lines, character.name, progress.vary);
        const first = stepAt(work, quest, progress);
        if (!first)
            finish(work, quest, progress);
        else {
            work.told.push(questTakenText(quest.title, fill(first.goal, progress.vary, undefined, index.roomTitle)));
            const here = actor.here;
            if (here && visitHolds(work, first, progress, { ...here, unseen: false }))
                completeStep(work, quest, progress, first);
        }
        return end(work);
    }
    const quest = index.quests.get(option.questId);
    const progress = quest ? work.record.active[quest.id] : undefined;
    const step = quest && progress ? stepAt(work, quest, progress) : undefined;
    if (!quest || !progress || !step || step.id !== option.stepId)
        return end(work, TALK_GONE_TEXT);
    if (option.kind === "choice") {
        if (step.kind !== "choose")
            return end(work, TALK_GONE_TEXT);
        const choice = step.options.find((each) => each.id === option.choiceId);
        if (!choice || !holds(work, choice.needs))
            return end(work, TALK_GONE_TEXT);
        say(work, choice.lines, character.name, progress.vary);
        apply(work, choice.effect);
        completeStep(work, quest, progress, step);
        return end(work);
    }
    if (step.kind === "bring") {
        const missing: string[] = [];
        for (const item of step.items ?? [])
            if ((work.items[item] ?? 0) < 1)
                missing.push(index.itemName(item));
        if (step.coins && work.coins < step.coins)
            missing.push(`${step.coins} coins`);
        if (missing.length > 0)
            return end(work, bringShortText(character.name, missing.join(" and ")));
        for (const item of step.items ?? []) {
            work.items[item] -= 1;
            work.wallet.push({ take: item });
        }
        if (step.coins) {
            work.coins -= step.coins;
            work.wallet.push({ coins: -step.coins });
        }
    }
    else if (step.kind !== "talk")
        return end(work, TALK_GONE_TEXT);
    completeStep(work, quest, progress, step);
    return end(work);
}
function stepMeets(work: Work, quest: Quest, progress: QuestProgress, step: QuestStep, event: QuestEvent): "done" | "failed" | "counted" | undefined {
    const vary = progress.vary;
    switch (step.kind) {
        case "visit":
            return event.type === "enter" && visitHolds(work, step, progress, event) ? "done" : undefined;
        case "sit": {
            if (event.type !== "tick" || !event.seated)
                return undefined;
            if (event.seated.room !== fill(step.room, vary) || (step.seat && event.seated.seat !== step.seat))
                return undefined;
            return (work.now - Math.max(event.seated.sinceMs, progress.stepAt)) / GAME_MINUTE_MS >= step.gameMinutes ? "done" : undefined;
        }
        case "pick": {
            if (event.type !== "picked")
                return undefined;
            const from = step.from;
            if ("mark" in from) {
                if (event.from !== "mark" || event.markId !== from.mark)
                    return undefined;
            }
            else if ("marks" in from) {
                if (event.from !== "mark" || work.index.characters.get(event.markId ?? "")?.city !== from.marks)
                    return undefined;
            }
            else if (event.from === "mark") {
                if (!from.orMark || event.markId !== from.orMark)
                    return undefined;
            }
            else {
                if (from.room && !rooms(from.room, vary).includes(event.room))
                    return undefined;
                if (from.kind && (!event.victimKind || !from.kind.includes(event.victimKind)))
                    return undefined;
            }
            if (step.sneaking && !event.sneaking)
                return undefined;
            if (!event.clean)
                return step.clean ? "failed" : undefined;
            if (step.item)
                return event.item === step.item ? "done" : undefined;
            if (step.coins !== undefined) {
                progress.count += event.coins;
                return progress.count >= step.coins ? "done" : "counted";
            }
            progress.count += 1;
            return progress.count >= (step.count ?? 1) ? "done" : "counted";
        }
        case "plant": {
            if (event.type !== "planted" || event.item !== step.item)
                return undefined;
            if ("mark" in step.on) {
                if (event.onMark !== step.on.mark)
                    return undefined;
            }
            else if (event.onMark) {
                if (event.onMark !== step.on.orMark)
                    return undefined;
            }
            else if (step.on.room && !rooms(step.on.room, vary).includes(event.room))
                return undefined;
            return event.clean ? "done" : step.clean ? "failed" : undefined;
        }
        case "give":
            if (event.type !== "gave")
                return undefined;
            if (step.to !== "anyone" && step.to !== event.to)
                return undefined;
            if (step.item && event.item !== step.item)
                return undefined;
            if (step.coins && (event.coins ?? 0) < step.coins)
                return undefined;
            return "done";
        case "say": {
            if (event.type !== "said")
                return undefined;
            const allowed = [...rooms(step.room, vary), ...(step.to ? [work.index.characters.get(step.to)?.room ?? ""] : [])];
            if (allowed.length > 0 && !allowed.includes(event.room))
                return undefined;
            const heard = event.text.toLowerCase();
            const words = step.words.map((word) => fill(word, vary).toLowerCase());
            return (step.all ? words.every((word) => heard.includes(word)) : words.some((word) => heard.includes(word))) ? "done" : undefined;
        }
        case "fly": {
            if (step.gameMinutes !== undefined && step.room === undefined) {
                if (event.type !== "tick" || event.flyingSinceMs === undefined)
                    return undefined;
                return (work.now - Math.max(event.flyingSinceMs, progress.stepAt)) / GAME_MINUTE_MS >= step.gameMinutes ? "done" : undefined;
            }
            if (event.type !== "enter" || !event.flying)
                return undefined;
            if (!rooms(step.room, vary).includes(event.room))
                return undefined;
            if (step.from && event.from !== fill(step.from, vary))
                return undefined;
            return "done";
        }
        case "anchor":
            if (event.type !== "anchored")
                return undefined;
            return step.room === undefined || rooms(step.room, vary).includes(event.room) ? "done" : undefined;
        case "project":
            if (event.type !== "projected")
                return undefined;
            if (event.look && !step.look)
                return undefined;
            return step.room === undefined || rooms(step.room, vary).includes(event.room) ? "done" : undefined;
        case "wait": {
            if (event.type !== "tick")
                return undefined;
            const waited = (work.now - progress.stepAt) / GAME_MINUTE_MS;
            if (step.gameMinutes !== undefined)
                return waited >= step.gameMinutes ? "done" : undefined;
            if (step.untilHour !== undefined)
                return Math.floor(gameHour(work.now)) === step.untilHour || waited >= 24 * 60 ? "done" : undefined;
            return "done";
        }
        case "do": {
            if (event.type !== "deed" || event.deed !== step.deed)
                return undefined;
            if (step.room && (!event.room || !rooms(step.room, vary).includes(event.room)))
                return undefined;
            if (step.item && event.item !== step.item)
                return undefined;
            progress.count += 1;
            return progress.count >= (step.count ?? 1) ? "done" : "counted";
        }
        default:
            return undefined;
    }
}
export function questEvent(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, event: QuestEvent, now: number): QuestOutcome {
    const work = begin(index, record, actor, now);
    for (const id of Object.keys(work.record.active)) {
        const quest = index.quests.get(id);
        const progress = work.record.active[id];
        if (!quest || !progress)
            continue;
        const step = stepAt(work, quest, progress);
        if (!step) {
            finish(work, quest, progress);
            continue;
        }
        const met = stepMeets(work, quest, progress, step, event);
        if (met === "done" && step.kind === "pick" && step.item && (work.items[step.item] ?? 0) < 1) {
            work.items[step.item] = 1;
            work.wallet.push({ give: step.item });
            work.told.push(gotItemText(index.itemName(step.item)));
        }
        if (met === "done")
            completeStep(work, quest, progress, step);
        else if (met === "failed")
            failQuest(work, quest, progress);
        else if (met === "counted")
            work.changed = true;
    }
    return end(work);
}
export function practiced(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, skill: UndergroundSkill, xp: number, now: number): QuestOutcome {
    const work = begin(index, record, actor, now);
    gainXp(work, skill, xp, true);
    return end(work);
}
export function needsTicks(index: QuestIndex, record: UndergroundRecord): boolean {
    for (const [id, progress] of Object.entries(record.active)) {
        const step = index.quests.get(id)?.steps[progress.step];
        if (step && (step.kind === "wait" || step.kind === "sit" || (step.kind === "fly" && step.gameMinutes !== undefined && step.room === undefined)))
            return true;
    }
    return false;
}
export function pickWants(index: QuestIndex, record: UndergroundRecord, markId: string): string | undefined {
    for (const [id, progress] of Object.entries(record.active)) {
        const step = index.quests.get(id)?.steps[progress.step];
        if (step?.kind === "pick" && step.item && "mark" in step.from && step.from.mark === markId)
            return step.item;
    }
    return undefined;
}
export function plantWants(index: QuestIndex, record: UndergroundRecord): {
    questId: string;
    item: string;
    on: PlantOn;
}[] {
    const wants: {
        questId: string;
        item: string;
        on: PlantOn;
    }[] = [];
    for (const [id, progress] of Object.entries(record.active)) {
        const step = index.quests.get(id)?.steps[progress.step];
        if (step?.kind === "plant")
            wants.push({ questId: id, item: step.item, on: step.on });
    }
    return wants;
}
export function cityViewOf(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, city: UndergroundCity, now: number): UndergroundCityView {
    const work = begin(index, record, actor, now);
    const def = index.cities.get(city);
    const rank = rankOf(work.record, city);
    const cap = levelCapOf(index, work.record, city);
    const active = activeIn(work, city);
    const progress = active ? work.record.active[active.id] : undefined;
    const step = active && progress ? stepAt(work, active, progress) : undefined;
    const talkTo = step?.kind === "talk" ? index.characters.get(step.who) : undefined;
    const hereGoal = step?.kind === "talk" && talkTo && actor.here?.room === talkTo.room
        ? `${talkTo.name} is RIGHT HERE, in this room. ${talkWords(talkTo.name, step.option)}.`
        : undefined;
    let hint: UndergroundCityView["work"];
    if (!active) {
        for (const who of index.content.characters) {
            if (offersOf(work, who.id).some((quest) => quest.city === city)) {
                hint = { character: who.name, room: index.roomTitle(who.room) };
                break;
            }
        }
    }
    return {
        city,
        name: def?.name ?? city,
        body: def?.body ?? city,
        member: rank >= 1,
        rank,
        rankTitle: rankTitleOf(index, work.record, city),
        skills: SKILLS_OF_CITY[city].map((skill) => ({ skill, level: levelOf(index, work.record, skill), xp: work.record.xp[skill] ?? 0, toNext: xpToNextLevel(work.record.xp[skill] ?? 0), cap })),
        ...(active && step && progress ? { quest: { id: active.id, title: active.title, type: active.type, goal: hereGoal ?? fill(step.goal, progress.vary, undefined, index.roomTitle) } } : {}),
        ...(hint ? { work: hint } : {}),
        storyLeft: Math.max(0, STORY_QUESTS_A_DAY - (work.record.day.story[city] ?? 0)),
        jobsLeft: Math.max(0, JOBS_A_DAY - (work.record.day.jobs[city] ?? 0)),
        day: def?.day ?? "day",
        nextDayMs: msToNextUndergroundDay(now),
    };
}
export function cityViews(index: QuestIndex, record: UndergroundRecord, actor: QuestActor, now: number): UndergroundCityView[] {
    return UNDERGROUND_CITIES.filter((city) => index.cities.has(city)).map((city) => cityViewOf(index, record, actor, city, now));
}
