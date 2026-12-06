import { commandWords } from "./verbs.js";
import { gameSpan } from "./gameClock.js";
import { SNEAK_OFF_SHIFT_MS } from "./careers.js";
import { PICKPOCKET_NOTICE_MS } from "./prison.js";
import { SKILL_MAX_LEVEL, UNDERGROUND_DAY_MS } from "./quests.js";
export const STEALTH_TUNING = {
    markLevel: 1,
    agentLevel: 3,
    itemLevel: 5,
    plantLevel: 6,
    markBase: 60,
    markPerLevel: 4,
    agentBase: 35,
    agentPerLevel: 5,
    sneakingBonus: 10,
    seatedBonus: 10,
    drunkBonus: 10,
    bumpBonus: 15,
    witnessPenalty: 5,
    witnessPenaltyMost: 20,
    chanceLeast: 5,
    chanceMost: 95,
    bumpMs: 150000,
    coinsBase: 4,
    coinsPerLevel: 4,
    pocketShare: 0.1,
    coinsMost: 367,
    pocketFloor: 20,
    guestCoinsMost: 15,
    sneedsCut: 20,
    victimRestMs: 3600000,
    guestRestMs: UNDERGROUND_DAY_MS,
    noticeMs: PICKPOCKET_NOTICE_MS,
    markXp: 2,
    agentXp: 5,
    itemXp: 6,
    botchXp: 1,
    sneakSpeed: 0.6,
    sneakSeenFeet: 20,
    sneakSeenFeetStep: 2,
    sneakSeenFeetLeast: 2,
} as const;
export interface PickChanceInput {
    level: number;
    from: "mark" | "agent";
    sneaking?: boolean;
    seated?: boolean;
    drunk?: boolean;
    bumped?: boolean;
    witnesses?: number;
}
export function pickChance(input: PickChanceInput): number {
    const t = STEALTH_TUNING;
    const level = Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.floor(input.level)));
    let chance = input.from === "mark" ? t.markBase + t.markPerLevel * level : t.agentBase + t.agentPerLevel * level;
    if (input.sneaking)
        chance += t.sneakingBonus;
    if (input.seated)
        chance += t.seatedBonus;
    if (input.drunk)
        chance += t.drunkBonus;
    if (input.bumped)
        chance += t.bumpBonus;
    chance -= Math.min(t.witnessPenaltyMost, t.witnessPenalty * Math.max(0, Math.floor(input.witnesses ?? 0)));
    return Math.max(t.chanceLeast, Math.min(t.chanceMost, chance));
}
export function pickCoins(level: number, pocket: number, roll: number, guest = false): number {
    const t = STEALTH_TUNING;
    if (pocket < t.pocketFloor)
        return 0;
    const most = Math.min(t.coinsMost, t.coinsBase + t.coinsPerLevel * Math.max(1, Math.min(SKILL_MAX_LEVEL, level)), Math.max(1, Math.floor(pocket * t.pocketShare)), guest ? t.guestCoinsMost : Infinity);
    const least = Math.max(1, Math.ceil(most * 0.4));
    return Math.min(pocket, least + Math.floor(Math.max(0, Math.min(0.999999, roll)) * (most - least + 1)));
}
export function sneedsCut(coins: number): number {
    return Math.floor((coins * STEALTH_TUNING.sneedsCut) / 100);
}
export function sneakSeenFeet(level: number): number {
    const t = STEALTH_TUNING;
    return Math.max(t.sneakSeenFeetLeast, t.sneakSeenFeet - t.sneakSeenFeetStep * (Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.floor(level))) - 1));
}
export const HANDS_COUNTER_ID = "your-hands";
export const HANDS_SHOP = "Your hands";
export type StealthAsk = {
    ask: "pick";
    victimId: string;
} | {
    ask: "pick-mark";
    markId: string;
} | {
    ask: "lift";
    victimId: string;
} | {
    ask: "plant";
    onId: string;
    itemId: string;
    mark: boolean;
} | {
    ask: "sneak";
    on: boolean;
};
const PICK = "ug-pick:";
const PICK_MARK = "ug-pick-mark:";
const LIFT = "ug-lift:";
const PLANT = "ug-plant:";
const PLANT_MARK = "ug-plant-mark:";
export const SNEAK_ITEM_ID = "ug-sneak";
export const SNEAK_STOP_ITEM_ID = "ug-sneak-stop";
export function pickItemId(victimId: string): string {
    return `${PICK}${victimId}`;
}
export function pickMarkItemId(markId: string): string {
    return `${PICK_MARK}${markId}`;
}
export function liftItemId(victimId: string): string {
    return `${LIFT}${victimId}`;
}
export function plantItemId(onId: string, itemId: string, mark: boolean): string {
    return `${mark ? PLANT_MARK : PLANT}${onId}:${itemId}`;
}
export function pickItemName(victim: string): string {
    return `Pick pocket: ${victim}`;
}
export function liftItemName(victim: string): string {
    return `Lift an item: ${victim}`;
}
export function plantItemName(on: string, item: string): string {
    return `Plant on ${on}: ${item}`;
}
export const SNEAK_ITEM_NAME = "Sneak";
export const SNEAK_STOP_ITEM_NAME = "Stop sneaking";
export function stealthAsked(item: unknown): StealthAsk | undefined {
    if (typeof item !== "string")
        return undefined;
    const id = item.trim();
    if (id === SNEAK_ITEM_ID)
        return { ask: "sneak", on: true };
    if (id === SNEAK_STOP_ITEM_ID)
        return { ask: "sneak", on: false };
    if (id.startsWith(PICK_MARK))
        return { ask: "pick-mark", markId: id.slice(PICK_MARK.length) };
    if (id.startsWith(PICK))
        return { ask: "pick", victimId: id.slice(PICK.length) };
    if (id.startsWith(LIFT))
        return { ask: "lift", victimId: id.slice(LIFT.length) };
    for (const [prefix, mark] of [[PLANT_MARK, true], [PLANT, false]] as const) {
        if (!id.startsWith(prefix))
            continue;
        const rest = id.slice(prefix.length);
        const cut = rest.indexOf(":");
        if (cut > 0 && cut < rest.length - 1)
            return { ask: "plant", onId: rest.slice(0, cut), itemId: rest.slice(cut + 1), mark };
    }
    return undefined;
}
function coinWords(coins: number): string {
    return `${coins} ${coins === 1 ? "coin" : "coins"}`;
}
export const POCKET_VOICE = "Your pocket";
export const PICK_NOTICE_VOICE = "The mall";
export function handsLookText(input: {
    level: number;
    sneakLevel: number;
    sneaking: boolean;
    pockets: string[];
    marks: string[];
    canLift: boolean;
}): string {
    const parts: string[] = [`YOUR HANDS. Pickpocketing ${input.level}, Sneaking ${input.sneakLevel}.`];
    if (input.marks.length > 0)
        parts.push(`Marks to practice on here: ${input.marks.join(", ")}. Pick one: ${commandWords(pickItemName(input.marks[0]))}.`);
    if (input.pockets.length > 0) {
        parts.push(`Pockets in this room: ${input.pockets.join(", ")}. Pick one from anywhere in the room: ${commandWords(pickItemName(input.pockets[0]))}.`);
        if (input.canLift)
            parts.push(`Take a thing out of a Bag: ${commandWords(liftItemName(input.pockets[0]))}.`);
        parts.push("A CLEAN pick and nobody sees a thing. A BOTCH and the whole room hears your name.");
    }
    parts.push(input.sneaking ? `You are SNEAKING: slow and quiet. Nobody farther off than ${sneakSeenFeet(input.sneakLevel)} feet sees you. Say a line, sit down or botch a pick and it is over. To stop: ${commandWords(SNEAK_STOP_ITEM_NAME)}.` : `To move unseen: ${commandWords(SNEAK_ITEM_NAME)}.`);
    return parts.join(" ");
}
export function sneakOffShiftMs(rank: number): number | "shift" | undefined {
    if (rank < 1)
        return undefined;
    return SNEAK_OFF_SHIFT_MS[Math.min(rank, SNEAK_OFF_SHIFT_MS.length) - 1] ?? "shift";
}
function awayWords(away: number | "shift"): string {
    return away === "shift" ? "the WHOLE shift" : gameSpan(away);
}
export function sneakOffShiftHint(away: number | "shift"): string {
    return `You're on a shift. Call ${commandWords(SNEAK_ITEM_NAME)} right here and you slip off it unseen: stay away up to ${awayWords(away)} and the day STILL counts.`;
}
export function sneakOffShiftText(place: string, away: number | "shift"): string {
    return away === "shift"
        ? `You SNUCK OFF your shift at ${place}. Nobody saw a thing. Stay out the whole shift if you want: the day counts and you get PAID.`
        : `You SNUCK OFF your shift at ${place}. Nobody saw a thing. The clock keeps running for you. Be back in the same seat within ${awayWords(away)} or the day is LOST.`;
}
export function sneakBackOnShiftText(place: string): string {
    return `You're BACK at ${place}. Nobody knows you left. Your shift keeps counting.`;
}
export function sneakAwayTooLongText(place: string): string {
    return `You stayed away too long. Your shift at ${place} is OVER, and the day does NOT count.`;
}
export function sneakOnText(level: number): string {
    return `You are SNEAKING now. You move slow and quiet, and nobody farther off than ${sneakSeenFeet(level)} feet sees you. Say a line, sit down or botch a pick and it is over.`;
}
export const SNEAK_OFF_TEXT = "You stopped sneaking. Everybody sees you again.";
export const SNEAK_BROKEN_SAID_TEXT = "You opened your mouth. The sneaking is OVER: everybody sees you.";
export const SNEAK_BROKEN_SAT_TEXT = "You sat down. The sneaking is OVER: everybody sees you.";
export const SNEAK_ALREADY_TEXT = "You are sneaking already.";
export const SNEAK_SEATED_TEXT = "You are sitting. Stand up, then sneak.";
export const SNEAK_NOT_ON_TEXT = "You are not sneaking.";
export function pickCleanText(victim: string, coins: number, cut: number): string {
    return `CLEAN. You lifted ${coinWords(coins)} off ${victim}. Sneed's cut is ${coinWords(cut)}. You keep ${coinWords(coins - cut)}. ${victim} felt NOTHING.`;
}
export function markCleanText(mark: string, coins: number, cut: number): string {
    return `CLEAN. You lifted ${coinWords(coins)} off ${mark}. Sneed's cut is ${coinWords(cut)}. You keep ${coinWords(coins - cut)}.`;
}
export function practiceCleanText(mark: string): string {
    return `CLEAN. Not one bell rang on ${mark}.`;
}
export function practiceBotchedText(mark: string): string {
    return `BOTCHED. A bell rang on ${mark}. Again.`;
}
export function markLintText(mark: string, leftMs: number): string {
    return `CLEAN. But ${mark}'s purse is EMPTY: you cleaned it out already. Nothing but lint. It fills again in ${gameSpan(leftMs)}.`;
}
export function markItemCleanText(mark: string, item: string): string {
    return `CLEAN. ${item} is in your Bag now. ${mark} felt NOTHING.`;
}
export function pickNothingText(mark: string): string {
    return `${mark} has NOTHING for your hands right now.`;
}
export function plantLookText(item: string, first: string): string {
    return `You hold ${item} to plant. Slip it into a Bag: ${commandWords(plantItemName(first, item))}.`;
}
export function liftCleanText(victim: string, item: string): string {
    return `CLEAN. You lifted ${victim}'s ${item}. It is in your Bag now. ${victim} felt NOTHING.`;
}
export function plantCleanText(on: string, item: string): string {
    return `CLEAN. Your ${item} is in ${on}'s Bag now. ${on} felt NOTHING.`;
}
export function pickBotchedText(victim: string): string {
    return `BOTCHED. ${victim} caught your hand. You got NOTHING, and the whole room heard your name.`;
}
export function markBotchedText(mark: string): string {
    return `BOTCHED. ${mark} slapped your hand away. You got NOTHING. Try again.`;
}
export function caughtThiefText(thief: string): string {
    return `You caught ${thief} with a hand in your pocket! ${thief} got NOTHING.`;
}
export function botchNoticeText(thief: string, victim: string): string {
    return `${victim} caught ${thief} with a hand in ${victim}'s pocket.`;
}
export function pickedNoticeText(coins: number): string {
    return `SYSTEM NOTICE: somebody picked your pocket when you weren't paying attention. -${coinWords(coins)}.`;
}
export function liftedNoticeText(item: string): string {
    return `SYSTEM NOTICE: somebody picked your pocket when you weren't paying attention. Your ${item} is GONE.`;
}
export const PICK_NO_GUILD_TEXT = "You don't know how. Sneed's Guild teaches it, in Underground City, down the hatch of the Deep Underground Base.";
export function pickLevelText(needs: number, has: number, what: string): string {
    return `Your hands are not that good yet. ${what} takes Pickpocketing ${needs}. You have ${has}. Go practice.`;
}
export const PICK_LEVEL_AGENT_WHAT = "Picking a real pocket";
export const PICK_LEVEL_ITEM_WHAT = "Lifting a thing out of a Bag";
export const PICK_LEVEL_PLANT_WHAT = "Slipping a thing into a real Bag";
export const PICK_NOBODY_TEXT = "Nobody by that name is in this room.";
export const PICK_CHUNGUS_TEXT = "A chungus feels EVERYTHING. Nobody picks a chungus's pocket.";
export const PICK_SELF_TEXT = "That is your own pocket.";
export function pickEmptyText(victim: string): string {
    return `${victim} has NOTHING worth taking. Sneed's rule: nobody picks a pocket under ${STEALTH_TUNING.pocketFloor} coins. We are thieves. Not undertakers.`;
}
export function liftEmptyText(victim: string): string {
    return `${victim} has NOTHING in its Bag worth lifting.`;
}
export function pickRestingText(victim: string, leftMs: number): string {
    return `${victim} was picked a little while ago and is watching its pockets. Try ${victim} again in ${gameSpan(leftMs)}.`;
}
export function pickGuestRestingText(victim: string, leftMs: number): string {
    return `${victim} is a guest and was picked already. Leave the guest alone for ${gameSpan(leftMs)}.`;
}
export function markEmptyText(mark: string, leftMs: number): string {
    return `${mark}'s pocket is EMPTY. You cleaned it out. It fills again in ${gameSpan(leftMs)}.`;
}
export const PLANT_NOTHING_TEXT = "You hold nothing to plant.";
export function pickedActivity(thief: string, victim: string, coins: number): string {
    return `${thief} picked ${victim}'s pocket: ${coinWords(coins)}.`;
}
export function liftedActivity(thief: string, victim: string, item: string): string {
    return `${thief} lifted ${victim}'s ${item}.`;
}
export function plantedActivity(thief: string, on: string, item: string): string {
    return `${thief} planted ${item} on ${on}.`;
}
export function botchedActivity(thief: string, victim: string): string {
    return `${thief} botched a pick on ${victim} and got caught.`;
}
export function caughtActivity(victim: string, thief: string): string {
    return `${victim} caught ${thief} with a hand in its pocket.`;
}
export function stealthSentences(): string[] {
    return [
        handsLookText({ level: 3, sneakLevel: 2, sneaking: false, pockets: ["Pip"], marks: ["Old Gus"], canLift: true }),
        handsLookText({ level: 6, sneakLevel: 4, sneaking: true, pockets: ["Pip"], marks: [], canLift: true }),
        sneakOnText(3),
        sneakOffShiftHint(150000),
        sneakOffShiftHint("shift"),
        sneakOffShiftText("the Commodities Exchange", 300000),
        sneakOffShiftText("Boba Shop", "shift"),
        sneakBackOnShiftText("the Commodities Exchange"),
        sneakAwayTooLongText("Boba Shop"),
        SNEAK_OFF_TEXT,
        SNEAK_BROKEN_SAID_TEXT,
        SNEAK_BROKEN_SAT_TEXT,
        SNEAK_ALREADY_TEXT,
        SNEAK_SEATED_TEXT,
        SNEAK_NOT_ON_TEXT,
        pickCleanText("Pip", 10, 2),
        markCleanText("Old Gus", 5, 1),
        liftCleanText("Pip", "Burger"),
        plantCleanText("Pip", "Marked Coin"),
        pickBotchedText("Pip"),
        markBotchedText("Old Gus"),
        caughtThiefText("Cee"),
        botchNoticeText("Cee", "Pip"),
        pickedNoticeText(10),
        liftedNoticeText("Burger"),
        PICK_NO_GUILD_TEXT,
        pickLevelText(3, 1, PICK_LEVEL_AGENT_WHAT),
        pickLevelText(5, 3, PICK_LEVEL_ITEM_WHAT),
        PICK_NOBODY_TEXT,
        PICK_CHUNGUS_TEXT,
        PICK_SELF_TEXT,
        pickEmptyText("Pip"),
        liftEmptyText("Pip"),
        pickRestingText("Pip", 1800000),
        pickGuestRestingText("Emi", 7200000),
        markEmptyText("Old Gus", 7200000),
        PLANT_NOTHING_TEXT,
        practiceCleanText("Old Gus"),
        practiceBotchedText("Old Gus"),
        markLintText("Old Gus", 7200000),
        markItemCleanText("Old Gus", "Marked Coin"),
        pickNothingText("Old Gus"),
        plantLookText("Marked Coin", "Pip"),
        pickLevelText(6, 4, PICK_LEVEL_PLANT_WHAT),
        pickedActivity("Cee", "Pip", 10),
        liftedActivity("Cee", "Pip", "Burger"),
        plantedActivity("Cee", "Pip", "Marked Coin"),
        botchedActivity("Cee", "Pip"),
        caughtActivity("Pip", "Cee"),
        HANDS_SHOP,
        POCKET_VOICE,
    ];
}
