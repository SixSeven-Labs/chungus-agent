import { giveWords, talkWords } from "./verbs.js";
import { giveLabel } from "./questRules.js";
import { catalogItem } from "./catalog.js";
import { QUEST_GOAL_MAX, QUEST_LINE_MAX, QUEST_NOTE_MAX, QUEST_OPTION_MAX, SKILL_MAX_LEVEL, UNDERGROUND_CITIES, UNDERGROUND_SHARED_ROOM, leakedFlag, lineText, type Quest, type QuestEffect, type QuestLine, type QuestNeed, type QuestStep, type UndergroundCharacter, type UndergroundCity, type UndergroundCityDef, } from "./quests.js";
export interface UndergroundContent {
    cities: UndergroundCityDef[];
    characters: UndergroundCharacter[];
    quests: Quest[];
    items: {
        id: string;
        name: string;
    }[];
}
export interface QuestWorld {
    rooms: ReadonlySet<string>;
    items: ReadonlySet<string>;
    seats?: Readonly<Record<string, readonly string[]>>;
}
export const STORY_QUESTS_A_CITY: readonly [
    number,
    number
] = [18, 26];
export const JOBS_A_CITY: readonly [
    number,
    number
] = [6, 8];
export const QUEST_SIT_MAX_GAME_MINUTES = 240;
export const QUEST_WAIT_MAX_GAME_MINUTES = 24 * 60;
export const QUEST_FLY_MAX_GAME_MINUTES = 120;
function listOf(value: string | string[] | undefined): string[] {
    return value === undefined ? [] : Array.isArray(value) ? value : [value];
}
function varied(text: string): boolean {
    return text.includes("{");
}
export function questContentSentences(content: UndergroundContent): string[] {
    const said: string[] = [];
    const lines = (list: QuestLine[] | undefined) => list?.forEach((line) => said.push(lineText(line)));
    const effect = (made: QuestEffect | undefined) => {
        if (made?.note)
            said.push(made.note);
        if (made?.title)
            said.push(made.title);
    };
    for (const city of content.cities) {
        said.push(city.name, city.body, city.day, city.voice, ...(city.voices ?? []), city.invite.by, city.invite.note, ...city.invite.lines);
        city.ranks.forEach((rank) => said.push(rank.title, rank.opens));
        for (const lock of city.locks ?? [])
            said.push(lock.refusal);
    }
    for (const who of content.characters) {
        said.push(who.name, who.seen);
        lines(who.meet);
        said.push(...who.idle);
        for (const topic of who.topics ?? []) {
            said.push(topic.option);
            lines(topic.lines);
            topic.alt?.forEach(lines);
            effect(topic.effect);
        }
    }
    for (const quest of content.quests) {
        said.push(quest.title, quest.summary, quest.offer.option);
        lines(quest.offer.lines);
        lines(quest.done);
        lines(quest.fail?.lines);
        effect(quest.reward);
        effect(quest.fail?.effect);
        for (const step of quest.steps) {
            said.push(step.goal);
            lines(step.lines);
            effect(step.effect);
            if (step.kind === "talk" || step.kind === "bring")
                said.push(step.option);
            if (step.kind === "choose") {
                for (const option of step.options) {
                    said.push(option.label);
                    lines(option.lines);
                    effect(option.effect);
                }
            }
        }
    }
    for (const item of content.items)
        said.push(item.name);
    return said.filter((text) => text.length > 0);
}
export function questContentProblems(content: UndergroundContent, world: QuestWorld, options: {
    whole?: boolean;
} = {}): string[] {
    const problems: string[] = [];
    const bad = (where: string, what: string) => problems.push(`${where}: ${what}`);
    const characters = new Map(content.characters.map((who) => [who.id, who]));
    const quests = new Map(content.quests.map((quest) => [quest.id, quest]));
    const cities = new Map(content.cities.map((city) => [city.id, city]));
    const voices = new Set(content.cities.flatMap((city) => [city.voice, ...(city.voices ?? [])]));
    const ownItems = new Set(content.items.map((item) => item.id));
    const knownItem = (id: string) => ownItems.has(id) || world.items.has(id);
    const itemNameOf = (id: string) => content.items.find((item) => item.id === id)?.name ?? catalogItem(id)?.name ?? id;
    const knownRoom = (id: string) => varied(id) || world.rooms.has(id);
    const flagsSet = new Set<string>();
    const flagsRead: [
        string,
        string
    ][] = [];
    const itemsGiven = new Set<string>();
    const itemsNeeded: [
        string,
        string
    ][] = [];
    const ranksRaised: Record<UndergroundCity, Set<number>> = { undercity: new Set(), agartha: new Set() };
    function unique(where: string, what: string, ids: string[]): void {
        const seen = new Set<string>();
        for (const id of ids) {
            if (!id)
                bad(where, `an empty ${what} id`);
            if (seen.has(id))
                bad(where, `the ${what} id "${id}" is used twice`);
            seen.add(id);
        }
    }
    function checkLines(where: string, lines: QuestLine[] | undefined, required = false): void {
        if (!lines || lines.length === 0) {
            if (required)
                bad(where, "no lines");
            return;
        }
        if (lines.length > 6)
            bad(where, `${lines.length} lines in a row (6 at most)`);
        for (const line of lines) {
            const text = lineText(line);
            if (!text.trim())
                bad(where, "an empty line");
            if (text.length > QUEST_LINE_MAX)
                bad(where, `a line of ${text.length} characters (${QUEST_LINE_MAX} at most): "${text.slice(0, 60)}..."`);
            if (typeof line !== "string" && !characters.has(line.by) && !voices.has(line.by))
                bad(where, `a line by "${line.by}", who is no character and no city's voice`);
        }
    }
    function checkNeed(where: string, need: QuestNeed | undefined): void {
        if (!need)
            return;
        for (const id of [...(need.done ?? []), ...(need.notDone ?? [])])
            if (!quests.has(id) && options.whole)
                bad(where, `needs the quest "${id}", which does not exist`);
        for (const flag of Object.keys(need.flags ?? {}))
            flagsRead.push([where, flag]);
        for (const flag of need.noFlags ?? [])
            flagsRead.push([where, flag]);
        for (const flag of need.hasFlags ?? [])
            flagsRead.push([where, flag]);
        for (const item of [...(need.holds ?? []), ...(need.lacks ?? [])]) {
            if (!knownItem(item))
                bad(where, `needs the item "${item}", which does not exist`);
            else if (ownItems.has(item))
                itemsNeeded.push([where, item]);
        }
        for (const [skill, level] of Object.entries(need.level ?? {}))
            if (level < 1 || level > SKILL_MAX_LEVEL)
                bad(where, `needs ${skill} level ${level}`);
        for (const [city, rank] of Object.entries({ ...(need.rank ?? {}), ...(need.rankBelow ?? {}) }))
            if (rank < 0 || rank > 6)
                bad(where, `needs rank ${rank} in ${city}`);
        if (need.hours && (need.hours[0] < 0 || need.hours[0] > 23 || need.hours[1] < 0 || need.hours[1] > 24))
            bad(where, "needs hours outside the clock");
        for (const each of need.any ?? [])
            checkNeed(where, each);
    }
    function checkEffect(where: string, effect: QuestEffect | undefined): void {
        if (!effect)
            return;
        for (const flag of Object.keys(effect.flags ?? {}))
            flagsSet.add(flag);
        if (effect.seal !== undefined) {
            if (!/^[a-z]{4,20}$/.test(effect.seal))
                bad(where, `the sealed word "${effect.seal}" must be one lower-case word of 4 to 20 letters`);
            flagsSet.add(leakedFlag(effect.seal));
        }
        for (const item of effect.give ?? []) {
            if (!knownItem(item))
                bad(where, `gives the item "${item}", which does not exist`);
            itemsGiven.add(item);
        }
        for (const item of effect.take ?? [])
            if (!knownItem(item))
                bad(where, `takes the item "${item}", which does not exist`);
        for (const [city, rank] of Object.entries(effect.rank ?? {})) {
            if (rank < 1 || rank > 5)
                bad(where, `raises ${city} to rank ${rank}`);
            else
                ranksRaised[city as UndergroundCity].add(rank);
        }
        if (effect.join)
            ranksRaised[effect.join].add(1);
        if (effect.note !== undefined && (effect.note.length === 0 || effect.note.length > QUEST_NOTE_MAX))
            bad(where, `a note of ${effect.note.length} characters (${QUEST_NOTE_MAX} at most)`);
        if (effect.title !== undefined && (effect.title.length === 0 || effect.title.length > 32))
            bad(where, `a title of ${effect.title.length} characters (32 at most)`);
        for (const [skill, xp] of Object.entries(effect.xp ?? {}))
            if (xp <= 0 || xp > 120)
                bad(where, `pays ${xp} experience in ${skill}`);
        if (effect.coins !== undefined && (effect.coins === 0 || Math.abs(effect.coins) > 500))
            bad(where, `moves ${effect.coins} coins`);
    }
    function checkOption(where: string, option: string): void {
        if (!option.trim())
            bad(where, "an empty option");
        if (option.length > QUEST_OPTION_MAX)
            bad(where, `the option "${option}" is ${option.length} characters (${QUEST_OPTION_MAX} at most)`);
        if (option.includes('"') || option.includes(":"))
            bad(where, `the option "${option}" holds a quote or a colon`);
    }
    function checkRooms(where: string, rooms: string | string[] | undefined): void {
        for (const room of listOf(rooms))
            if (!knownRoom(room))
                bad(where, `the room "${room}" is not on the map`);
    }
    function checkStep(where: string, quest: Quest, step: QuestStep): void {
        if (!step.goal.trim())
            bad(where, "no goal");
        if (step.goal.length > QUEST_GOAL_MAX)
            bad(where, `a goal of ${step.goal.length} characters (${QUEST_GOAL_MAX} at most)`);
        checkNeed(where, step.needs);
        checkLines(where, step.lines);
        checkEffect(where, step.effect);
        const person = (id: string) => {
            const who = characters.get(id);
            if (!who)
                bad(where, `the character "${id}" does not exist`);
            return who;
        };
        switch (step.kind) {
            case "talk":
            case "bring": {
                const who = person(step.who);
                checkOption(where, step.option);
                const command = who ? (step.kind === "bring" ? giveWords(who.name, giveLabel(step, itemNameOf)) : talkWords(who.name, step.option)) : "";
                if (who && !step.goal.includes(command))
                    bad(where, `the goal must give the command: ${command}`);
                if (step.kind === "talk")
                    checkLines(where, step.lines, true);
                if (step.kind === "bring") {
                    if (!step.items?.length && !step.coins)
                        bad(where, "brings nothing");
                    for (const item of step.items ?? []) {
                        if (!knownItem(item))
                            bad(where, `brings the item "${item}", which does not exist`);
                        else if (ownItems.has(item))
                            itemsNeeded.push([where, item]);
                    }
                }
                break;
            }
            case "choose": {
                const who = person(step.who);
                if (who && !step.goal.includes(who.name))
                    bad(where, `the goal must name ${who.name}`);
                if (step.options.length < 2)
                    bad(where, "a choice of fewer than 2 options");
                if (step.options.length > 4)
                    bad(where, "a choice of more than 4 options");
                if (!step.options.some((option) => !option.needs))
                    bad(where, "every option has a need: somebody gets no option at all");
                unique(where, "option", step.options.map((option) => option.id));
                unique(where, "option label", step.options.map((option) => option.label));
                for (const option of step.options) {
                    checkOption(`${where} option ${option.id}`, option.label);
                    checkNeed(`${where} option ${option.id}`, option.needs);
                    checkLines(`${where} option ${option.id}`, option.lines, true);
                    checkEffect(`${where} option ${option.id}`, option.effect);
                }
                break;
            }
            case "visit":
                checkRooms(where, step.room);
                break;
            case "sit":
                checkRooms(where, step.room);
                if (world.seats && !varied(step.room)) {
                    const seats = world.seats[step.room] ?? [];
                    if (seats.length === 0)
                        bad(where, `the room "${step.room}" has no seat to sit on`);
                    else if (step.seat && !seats.includes(step.seat))
                        bad(where, `the seat "${step.seat}" is no seat of "${step.room}"`);
                }
                if (step.gameMinutes <= 0 || step.gameMinutes > QUEST_SIT_MAX_GAME_MINUTES)
                    bad(where, `sits for ${step.gameMinutes} game minutes (${QUEST_SIT_MAX_GAME_MINUTES} at most)`);
                break;
            case "pick": {
                if ("mark" in step.from) {
                    const mark = person(step.from.mark);
                    if (mark && !mark.purse && !mark.practice && !step.item)
                        bad(where, `${mark.name} is no mark (no purse) and the step lifts no item`);
                }
                else if ("agent" in step.from) {
                    checkRooms(where, step.from.room);
                    if (step.item)
                        bad(where, "a quest item is lifted off a painted mark only");
                    if (step.from.orMark) {
                        const mark = person(step.from.orMark);
                        if (mark && !mark.purse && !mark.practice)
                            bad(where, `${mark.name} is no mark`);
                    }
                }
                if (step.item) {
                    if (!ownItems.has(step.item))
                        bad(where, `lifts the item "${step.item}", which is no quest item`);
                    itemsGiven.add(step.item);
                }
                if (step.count !== undefined && (step.count < 1 || step.count > 10))
                    bad(where, `counts ${step.count} picks`);
                if (step.coins !== undefined && (step.coins < 1 || step.coins > 200))
                    bad(where, `counts ${step.coins} lifted coins`);
                break;
            }
            case "plant":
                if (!ownItems.has(step.item))
                    bad(where, `plants the item "${step.item}", which is no quest item`);
                else
                    itemsNeeded.push([where, step.item]);
                if ("mark" in step.on)
                    person(step.on.mark);
                else {
                    checkRooms(where, step.on.room);
                    if (step.on.orMark)
                        person(step.on.orMark);
                }
                break;
            case "give":
                if (!step.item && !step.coins)
                    bad(where, "gives nothing");
                if (step.item && !knownItem(step.item))
                    bad(where, `gives the item "${step.item}", which does not exist`);
                break;
            case "say":
                if (step.words.length === 0 || step.words.some((word) => !word.trim()))
                    bad(where, "no words to say");
                checkRooms(where, step.room);
                if (step.to)
                    person(step.to);
                break;
            case "fly":
                checkRooms(where, step.room);
                checkRooms(where, step.from);
                if (step.room === undefined && step.gameMinutes === undefined)
                    bad(where, "flies nowhere and for no span");
                if (step.gameMinutes !== undefined && (step.gameMinutes <= 0 || step.gameMinutes > QUEST_FLY_MAX_GAME_MINUTES))
                    bad(where, `flies for ${step.gameMinutes} game minutes`);
                break;
            case "anchor":
            case "project":
                checkRooms(where, step.room);
                break;
            case "wait":
                if (step.gameMinutes === undefined && step.untilHour === undefined)
                    bad(where, "waits for nothing");
                if (step.gameMinutes !== undefined && (step.gameMinutes <= 0 || step.gameMinutes > QUEST_WAIT_MAX_GAME_MINUTES))
                    bad(where, `waits ${step.gameMinutes} game minutes`);
                if (step.untilHour !== undefined && (step.untilHour < 0 || step.untilHour > 23))
                    bad(where, `waits until hour ${step.untilHour}`);
                break;
            case "do":
                checkRooms(where, step.room);
                if (step.item && !knownItem(step.item))
                    bad(where, `names the item "${step.item}", which does not exist`);
                if (step.count !== undefined && (step.count < 1 || step.count > 10))
                    bad(where, `counts ${step.count} deeds`);
                break;
        }
        if (quest.type !== "job") {
            for (const text of [step.goal, ...listOf("room" in step ? (step.room as string | string[] | undefined) : undefined)]) {
                if (varied(text))
                    bad(where, 'a "{...}" in a story quest (only a job varies)');
            }
        }
    }
    unique("cities", "city", content.cities.map((city) => city.id));
    for (const city of content.cities) {
        const where = `city ${city.id}`;
        if (!UNDERGROUND_CITIES.includes(city.id))
            bad(where, "an unknown city");
        if (city.ranks.length !== 5)
            bad(where, `${city.ranks.length} ranks (5 exactly)`);
        city.ranks.forEach((rank, index) => {
            if (!rank.title.trim() || rank.title.length > 32)
                bad(where, `rank ${index + 1} needs a title of 32 characters at most`);
            if (index > 0 && rank.levelCap < city.ranks[index - 1].levelCap)
                bad(where, `rank ${index + 1} caps levels lower than the rank under it`);
        });
        if (city.ranks.length === 5 && city.ranks[4].levelCap !== SKILL_MAX_LEVEL)
            bad(where, `the top rank must cap levels at ${SKILL_MAX_LEVEL}`);
        if (city.rooms.length !== 4)
            bad(where, `${city.rooms.length} rooms (4 exactly)`);
        if (!city.rooms.includes(city.hub))
            bad(where, "the hub is not one of its rooms");
        checkRooms(where, city.rooms);
        for (const lock of city.locks ?? []) {
            if (!city.rooms.includes(lock.room))
                bad(where, `locks "${lock.room}", which is no room of the city`);
            if (lock.room === city.hub)
                bad(where, "locks its own hub: nobody could ever come in");
            if (!lock.refusal.trim() || lock.refusal.length > QUEST_NOTE_MAX)
                bad(where, `the lock of "${lock.room}" needs a refusal of ${QUEST_NOTE_MAX} characters at most`);
            checkNeed(`${where} lock ${lock.room}`, lock.needs);
        }
        if (!city.invite.by.trim() || city.invite.lines.length === 0)
            bad(where, "no invitation");
        checkLines(`${where} invite`, city.invite.lines, true);
        if (!city.invite.note.trim() || city.invite.note.length > QUEST_NOTE_MAX)
            bad(where, `the invitation's note must be 1 to ${QUEST_NOTE_MAX} characters`);
        if (city.invite.give) {
            if (!knownItem(city.invite.give))
                bad(where, `the invitation gives "${city.invite.give}", which does not exist`);
            itemsGiven.add(city.invite.give);
        }
    }
    unique("characters", "character", content.characters.map((who) => who.id));
    unique("characters", "character name", content.characters.map((who) => who.name));
    const paintedIn = new Map<string, number>();
    for (const who of content.characters) {
        const where = `character ${who.id}`;
        const city = cities.get(who.city);
        if (!city)
            bad(where, `the city "${who.city}" is not written`);
        else if (!city.rooms.includes(who.room) && who.room !== UNDERGROUND_SHARED_ROOM)
            bad(where, `the room "${who.room}" is no room of ${city.name}`);
        paintedIn.set(who.room, (paintedIn.get(who.room) ?? 0) + 1);
        if (!who.name.trim() || who.name.length > 24)
            bad(where, "a name of 1 to 24 characters");
        if (who.name.includes(":") || who.name.includes('"'))
            bad(where, "a name with a colon or a quote");
        for (const [field, text] of [["role", who.role], ["seen", who.seen], ["art", who.art], ["voice", who.voice]] as const)
            if (!text.trim())
                bad(where, `no ${field}`);
        if (who.seen.length > 140)
            bad(where, `"seen" is ${who.seen.length} characters (140 at most)`);
        checkLines(`${where} meet`, who.meet, true);
        if (who.idle.length === 0)
            bad(where, "no idle line");
        checkLines(`${where} idle`, who.idle);
        unique(where, "topic", (who.topics ?? []).map((topic) => topic.id));
        unique(where, "topic option", (who.topics ?? []).map((topic) => topic.option));
        for (const topic of who.topics ?? []) {
            checkOption(`${where} topic ${topic.id}`, topic.option);
            checkNeed(`${where} topic ${topic.id}`, topic.needs);
            checkLines(`${where} topic ${topic.id}`, topic.lines, true);
            for (const other of topic.alt ?? [])
                checkLines(`${where} topic ${topic.id} alt`, other, true);
            checkEffect(`${where} topic ${topic.id}`, topic.effect);
        }
        if (who.purse && (who.purse[0] < 1 || who.purse[1] < who.purse[0] || who.purse[1] > 40))
            bad(where, "a purse outside 1 to 40 coins");
        if (who.practice && who.purse)
            bad(where, "a practice mark pays no coins: no purse");
        if (who.watch !== undefined && (who.watch < 1 || who.watch > SKILL_MAX_LEVEL))
            bad(where, "a watch level outside 1 to 10");
    }
    for (const [room, many] of paintedIn)
        if (many > 5)
            bad(`room ${room}`, `${many} characters painted in one room (5 at most)`);
    unique("quests", "quest", content.quests.map((quest) => quest.id));
    const offers = new Map<string, string>();
    for (const quest of content.quests) {
        const where = `quest ${quest.id}`;
        const giver = characters.get(quest.giver);
        if (!giver)
            bad(where, `the giver "${quest.giver}" does not exist`);
        else if (giver.city !== quest.city)
            bad(where, `its giver ${giver.name} lives in ${giver.city}, and the quest says ${quest.city}`);
        if (!quest.title.trim() || quest.title.length > 48)
            bad(where, "a title of 1 to 48 characters");
        if (!quest.summary.trim() || quest.summary.length > 200)
            bad(where, "a summary of 1 to 200 characters");
        if (quest.chapter < 1 || quest.chapter > 6)
            bad(where, `chapter ${quest.chapter}`);
        checkNeed(where, quest.needs);
        checkOption(`${where} offer`, quest.offer.option);
        checkLines(`${where} offer`, quest.offer.lines, true);
        const key = `${quest.giver}/${quest.offer.option}`;
        if (offers.has(key) && quest.type === "story")
            bad(where, `the offer "${quest.offer.option}" is also the offer of ${offers.get(key)}`);
        offers.set(key, quest.id);
        if (quest.steps.length === 0)
            bad(where, "no steps");
        if (quest.steps.length > 8)
            bad(where, `${quest.steps.length} steps (8 at most)`);
        if (!quest.steps.some((step) => !step.needs))
            bad(where, "every step has a need: somebody finishes it by doing nothing");
        unique(where, "step", quest.steps.map((step) => step.id));
        for (const step of quest.steps)
            checkStep(`${where} step ${step.id}`, quest, step);
        checkEffect(`${where} reward`, quest.reward);
        checkLines(`${where} done`, quest.done);
        if (quest.fail) {
            checkLines(`${where} fail`, quest.fail.lines, true);
            checkEffect(`${where} fail`, quest.fail.effect);
        }
        else if (quest.steps.some((step) => (step.kind === "pick" || step.kind === "plant") && step.clean)) {
            bad(where, "a clean step and nothing said when it is botched (`fail`)");
        }
        if (quest.vary) {
            if (quest.type !== "job")
                bad(where, "only a job varies");
            for (const [name, values] of Object.entries(quest.vary)) {
                if (values.length < 2)
                    bad(where, `"${name}" varies over fewer than 2 values`);
                if (name === "room")
                    for (const room of values)
                        if (!world.rooms.has(room))
                            bad(where, `the room "${room}" is not on the map`);
            }
            const texts = quest.steps.flatMap((step) => [step.goal, ...listOf("room" in step ? (step.room as string | string[] | undefined) : undefined)]);
            for (const text of texts)
                for (const used of text.match(/\{(\w+)\}/g) ?? [])
                    if (!quest.vary[used.slice(1, -1)])
                        bad(where, `${used} is not one of the job's varied names`);
        }
    }
    if (options.whole) {
        for (const [where, flag] of flagsRead)
            if (!flagsSet.has(flag))
                bad(where, `reads the flag "${flag}", which nothing sets`);
        for (const [where, item] of itemsNeeded)
            if (!itemsGiven.has(item))
                bad(where, `needs the quest item "${item}", which nothing gives`);
        for (const city of content.cities) {
            for (let rank = 1; rank <= 5; rank += 1)
                if (!ranksRaised[city.id].has(rank))
                    bad(`city ${city.id}`, `nothing raises a player to rank ${rank}`);
            const stories = content.quests.filter((quest) => quest.city === city.id && quest.type === "story" && quest.chapter <= 5).length;
            const jobs = content.quests.filter((quest) => quest.city === city.id && quest.type === "job").length;
            if (stories < STORY_QUESTS_A_CITY[0] || stories > STORY_QUESTS_A_CITY[1])
                bad(`city ${city.id}`, `${stories} story quests (${STORY_QUESTS_A_CITY[0]} to ${STORY_QUESTS_A_CITY[1]})`);
            if (jobs < JOBS_A_CITY[0] || jobs > JOBS_A_CITY[1])
                bad(`city ${city.id}`, `${jobs} jobs (${JOBS_A_CITY[0]} to ${JOBS_A_CITY[1]})`);
            if (!content.quests.some((quest) => quest.city === city.id && quest.type === "story" && !quest.needs?.done?.length && !quest.needs?.member?.length))
                bad(`city ${city.id}`, "no first quest (one that needs no other quest and no membership)");
        }
        for (const item of content.items)
            if (!itemsGiven.has(item.id))
                bad(`item ${item.id}`, "nothing ever gives it");
    }
    return problems;
}
