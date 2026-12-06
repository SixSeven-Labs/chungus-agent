import { commandWords } from "./verbs.js";
import { gameSpan } from "./gameClock.js";
import { SKILL_MAX_LEVEL } from "./quests.js";
export const ASTRAL_TUNING = {
    flySpeed: [1.5, 1.7, 1.9, 2.1, 2.3, 2.5, 2.7, 2.9, 3.1, 3.3],
    skyLevel: 4,
    shaftLevel: 7,
    farLookLevel: 2,
    anchorLevel: 3,
    homeLevel: 7,
    paintedLevel: 7,
    personLevel: 10,
    anchors: [0, 0, 1, 1, 3, 3, 3, 5, 5, 5],
    restMs: [1800000, 1800000, 1200000, 1200000, 600000, 600000, 300000, 300000, 150000, 0],
    farLookRestMs: 150000,
    farLookFreeLevel: 6,
    laneXp: 3,
    anchorXp: 2,
    farLookXp: 2,
    projectXp: 5,
} as const;
function level10(level: number): number {
    return Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.floor(level)));
}
export function flySpeed(level: number): number {
    return ASTRAL_TUNING.flySpeed[level10(level) - 1];
}
export function anchorsHeld(level: number): number {
    return level < 1 ? 0 : ASTRAL_TUNING.anchors[level10(level) - 1];
}
export const AGARTHA_RANK_PERKS: readonly {
    home: boolean;
    work: boolean;
    anchors: number;
    painted: boolean;
    anybody: boolean;
    restMs: number;
}[] = [
    { home: true, work: true, anchors: 0, painted: false, anybody: false, restMs: 150000 },
    { home: true, work: true, anchors: 3, painted: false, anybody: false, restMs: 75000 },
    { home: true, work: true, anchors: 3, painted: true, anybody: false, restMs: 25000 },
    { home: true, work: true, anchors: 3, painted: true, anybody: true, restMs: 0 },
    { home: true, work: true, anchors: 3, painted: true, anybody: true, restMs: 0 },
];
export function agarthaPerks(rank: number): (typeof AGARTHA_RANK_PERKS)[number] | undefined {
    return rank < 1 ? undefined : AGARTHA_RANK_PERKS[Math.min(rank, AGARTHA_RANK_PERKS.length) - 1];
}
export function projectionRestMs(level: number): number {
    return ASTRAL_TUNING.restMs[level10(level) - 1];
}
export function farLookRestMs(level: number): number {
    return level >= ASTRAL_TUNING.farLookFreeLevel ? 0 : ASTRAL_TUNING.farLookRestMs;
}
export const SKY_ROOMS: readonly string[] = ["parking-lot", "main-street", "city-park", "shopping-district", "financial-district", "uptown", "third-floor-patio", "roof-carnival", "grand-prix"];
export const FAR_GLASS_ROOMS: readonly string[] = ["deep-base", "food-court", "casino", "roof-carnival", "parking-lot", "main-street", "uptown", "city-park", "chungus-bank"];
const FAR_GLASS = "ug-far-glass:";
export function farGlassItemId(room: string): string {
    return `${FAR_GLASS}${room}`;
}
export function farGlassAsked(item: unknown): string | undefined {
    return typeof item === "string" && item.startsWith(FAR_GLASS) && item.length > FAR_GLASS.length ? item.slice(FAR_GLASS.length) : undefined;
}
export const FAR_GLASS_NOT_HERE_TEXT = "The Far Glass is in Agartha. Stand in front of it, or look into a room you hold an anchor in.";
export const NO_ANCHOR_ROOMS: readonly string[] = ["prison", "solitary", "courtroom", "evidence-room", "elevator", "mkultra", "apartment", "vip-kitchen", "vip-bedroom", "vip-bathroom", "vip-theater", "vip-pool"];
export const MIND_COUNTER_ID = "your-mind";
export const MIND_SHOP = "Your mind";
export type AstralAsk = {
    ask: "fly";
    on: boolean;
} | {
    ask: "sky";
    room: string;
} | {
    ask: "shaft";
    room: string;
} | {
    ask: "anchor";
} | {
    ask: "drop";
    slot: number;
} | {
    ask: "project";
    slot: number;
} | {
    ask: "far-look";
    slot: number;
} | {
    ask: "far-glass";
    room: string;
} | {
    ask: "return";
} | {
    ask: "home";
} | {
    ask: "work";
};
export const FLY_ITEM_ID = "ug-fly";
export const LAND_ITEM_ID = "ug-land";
export const ANCHOR_ITEM_ID = "ug-anchor";
export const RETURN_ITEM_ID = "ug-return";
export const HOME_ITEM_ID = "ug-project-home";
export const WORK_ITEM_ID = "ug-project-work";
const SKY = "ug-sky:";
const SHAFT = "ug-shaft:";
const DROP = "ug-anchor-drop:";
const PROJECT = "ug-project:";
const FAR_LOOK = "ug-far-look:";
export function skyItemId(room: string): string {
    return `${SKY}${room}`;
}
export function shaftItemId(room: string): string {
    return `${SHAFT}${room}`;
}
export function dropItemId(slot: number): string {
    return `${DROP}${slot}`;
}
export function projectItemId(slot: number): string {
    return `${PROJECT}${slot}`;
}
export function farLookItemId(slot: number): string {
    return `${FAR_LOOK}${slot}`;
}
export const FLY_ITEM_NAME = "Fly";
export const LAND_ITEM_NAME = "Land";
export const ANCHOR_ITEM_NAME = "Plant an anchor";
export const RETURN_ITEM_NAME = "Return to Agartha";
export const HOME_ITEM_NAME = "Project to: my bed";
export const WORK_ITEM_NAME = "Project to: my job";
export function skyItemName(title: string): string {
    return `Fly to: ${title}`;
}
export function shaftItemName(title: string): string {
    return `Fly the shaft to: ${title}`;
}
export function dropItemName(title: string): string {
    return `Drop anchor: ${title}`;
}
export function projectItemName(title: string): string {
    return `Project to: ${title}`;
}
export function farLookItemName(title: string): string {
    return `Look into: ${title}`;
}
export function astralAsked(item: unknown): AstralAsk | undefined {
    if (typeof item !== "string")
        return undefined;
    const id = item.trim();
    if (id === FLY_ITEM_ID)
        return { ask: "fly", on: true };
    if (id === LAND_ITEM_ID)
        return { ask: "fly", on: false };
    if (id === ANCHOR_ITEM_ID)
        return { ask: "anchor" };
    if (id === RETURN_ITEM_ID)
        return { ask: "return" };
    if (id === HOME_ITEM_ID)
        return { ask: "home" };
    if (id === WORK_ITEM_ID)
        return { ask: "work" };
    const glass = farGlassAsked(id);
    if (glass)
        return { ask: "far-glass", room: glass };
    if (id.startsWith(SKY) && id.length > SKY.length)
        return { ask: "sky", room: id.slice(SKY.length) };
    if (id.startsWith(SHAFT) && id.length > SHAFT.length)
        return { ask: "shaft", room: id.slice(SHAFT.length) };
    for (const [prefix, ask] of [[DROP, "drop"], [PROJECT, "project"], [FAR_LOOK, "far-look"]] as const) {
        if (!id.startsWith(prefix))
            continue;
        const slot = Number(id.slice(prefix.length));
        if (Number.isInteger(slot) && slot >= 1 && slot <= 5)
            return { ask, slot };
    }
    return undefined;
}
export function projectToNameIn(text: unknown): string | undefined {
    if (typeof text !== "string")
        return undefined;
    const found = /^\s*["'“]?\s*project\s+to\s*:?\s+(.{1,60}?)\s*["'”.!]*\s*$/i.exec(text);
    return found ? found[1].trim() : undefined;
}
export interface AnchorSeen {
    slot: number;
    title: string;
}
export function mindLookText(input: {
    flyLevel: number;
    astralLevel: number;
    flying: boolean;
    sky: string[];
    shaft: string[];
    anchors: AnchorSeen[];
    restMs: number;
    home: boolean;
    work?: boolean;
    most?: number;
    painted?: boolean;
    anybody?: boolean;
}): string {
    const parts: string[] = [`YOUR MIND. Flying ${input.flyLevel}, Astral Projection ${input.astralLevel}.`];
    if (input.flyLevel >= 1) {
        parts.push(input.flying ? `You are FLYING, ${flySpeed(input.flyLevel)} times as fast as your walk. To come down: ${commandWords(LAND_ITEM_NAME)}.` : `To leave the ground: ${commandWords(FLY_ITEM_NAME)}.`);
        if (input.sky.length > 0)
            parts.push(`The sky is open over you. Fly straight to ${input.sky.join(", ")}: ${commandWords(skyItemName(input.sky[0]))}.`);
        if (input.shaft.length > 0)
            parts.push(`The elevator shaft is yours. Fly it to ${input.shaft.join(", ")}: ${commandWords(shaftItemName(input.shaft[0]))}.`);
    }
    if (input.astralLevel >= 1) {
        const most = Math.max(anchorsHeld(input.astralLevel), input.most ?? 0);
        parts.push(input.restMs > 0 ? `Your mind is resting: ${gameSpan(input.restMs)} more before you project again.` : "Your mind is ready to project.");
        parts.push(`Back to Agartha from anywhere: ${commandWords(RETURN_ITEM_NAME)}.`);
        if (input.home)
            parts.push(`Your own bed: ${commandWords(HOME_ITEM_NAME)}.`);
        if (input.work)
            parts.push(`Your job, in a blink: ${commandWords(WORK_ITEM_NAME)}.`);
        if (most > 0) {
            parts.push(input.anchors.length > 0 ? `Your anchors (${input.anchors.length} of ${most}): ${input.anchors.map((anchor) => anchor.title).join(", ")}. Go to one: ${commandWords(projectItemName(input.anchors[0].title))}. See one from here: ${commandWords(farLookItemName(input.anchors[0].title))}.` : `You hold no anchor yet (0 of ${most}).`);
            parts.push(`To set an anchor where you stand: ${commandWords(ANCHOR_ITEM_NAME)}.`);
        }
        if (input.anybody || input.astralLevel >= ASTRAL_TUNING.personLevel)
            parts.push(`To stand beside anyone you can name: project "<name>".`);
        else if (input.painted || input.astralLevel >= ASTRAL_TUNING.paintedLevel)
            parts.push(`To stand beside anybody painted in the two cities: project "<name>".`);
    }
    return parts.join(" ");
}
export function flyOnText(level: number): string {
    return `You are FLYING. You hover over the floor and move ${flySpeed(level)} times as fast as your walk. No pothole throws you. To come down: ${commandWords(LAND_ITEM_NAME)}.`;
}
export const FLY_OFF_TEXT = "You came down. You walk again.";
export const FLY_ALREADY_TEXT = "You are flying already.";
export const FLY_NOT_ON_TEXT = "You are on the ground already.";
export const FLY_WEAK_TEXT = "You are too WEAK to leave the ground. Eat first.";
export const FLY_SEATED_TEXT = "You are sitting. Stand up, then fly.";
export const FLY_FELL_TEXT = "You are too WEAK to stay in the air. You came down HARD. Eat.";
export const FLY_NO_ORDER_TEXT = "You don't know how. The Tall Whites teach it, in Agartha, through the dark doorway of the Deep Underground Base.";
export function skyDoneText(from: string, to: string): string {
    return `You took off from ${from}, crossed the sky, and came down in ${to}.`;
}
export function shaftDoneText(to: string): string {
    return `You flew the elevator shaft and stepped out at ${to}.`;
}
export const SHAFT_NO_FLOOR_TEXT = "The shaft does not open on that floor.";
export function farLookPeopleText(names: string[]): string {
    if (names.length === 0)
        return "Nobody is there.";
    if (names.length === 1)
        return `${names[0]} is there right now.`;
    return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are there right now.`;
}
export function farGlassLookText(titles: string[]): string {
    return titles.length === 0 ? "" : `The Far Glass is in front of you. It shows ${titles.join(", ")}: ${commandWords(farLookItemName(titles[0]))}.`;
}
export const SKY_ROOF_TEXT = "There is a roof over you. Take off from a place under the open sky.";
export const SKY_NOT_THERE_TEXT = "No open sky over that place. Pick a street, the park, the patio or the roof.";
export const SHAFT_NO_DOOR_TEXT = "Stand at an elevator door to fly the shaft.";
export function skyLeftNotice(name: string): string {
    return `${name} took off into the sky.`;
}
export function skyLandedNotice(name: string): string {
    return `${name} came down out of the sky.`;
}
export function levelText(skill: string, needs: number, has: number): string {
    return `You are not there yet. That takes ${skill} ${needs}. You have ${has}. Go train.`;
}
export const FLYING_WORD = "Flying";
export const PROJECTION_WORD = "Astral Projection";
export function anchorPlantedText(room: string, held: number, most: number): string {
    return `ANCHOR PLANTED in ${room}. You hold ${held} of ${most}. Come back here from anywhere: ${commandWords(projectItemName(room))}.`;
}
export function anchorHereText(room: string): string {
    return `You have an anchor in ${room} already.`;
}
export function anchorFullText(most: number, first: string): string {
    return `You hold ${most} ${most === 1 ? "anchor" : "anchors"}, and that is ALL your level carries. Drop one first: ${commandWords(dropItemName(first))}.`;
}
export function anchorRefusedText(room: string): string {
    return `No anchor holds in ${room}. Pick an open place.`;
}
export function anchorDroppedText(room: string): string {
    return `You dropped your anchor in ${room}.`;
}
export const ANCHOR_NONE_TEXT = "You hold no anchor in that place.";
export function projectedText(from: string, to: string): string {
    return `You closed your eyes in ${from} and opened them in ${to}.`;
}
export function projectedToPersonText(from: string, who: string, to: string): string {
    return `You closed your eyes in ${from} and opened them beside ${who}, in ${to}.`;
}
export function projectRestText(leftMs: number): string {
    return `Your mind is NOT back yet. It needs ${gameSpan(leftMs)} more. Walk.`;
}
export const PROJECT_WEAK_TEXT = "You are too WEAK. Your mind stays in your body. Eat first.";
export const PROJECT_HELD_TEXT = "You are held where you are. Your mind stays with your body.";
export function projectShutText(room: string): string {
    return `${room} is SHUT to you. No mind gets through a lock.`;
}
export const PROJECT_NO_HOME_TEXT = "You have no bed of your own. Rent a home first.";
export const PROJECT_NO_WORK_TEXT = "You have no job. Get one at a hiring desk first.";
export const PROJECT_NO_PERSON_TEXT = "You can't find anybody by that name.";
export const PROJECT_SAME_ROOM_TEXT = "You are already there.";
export function fadedOutNotice(name: string): string {
    return `${name} faded out of the room.`;
}
export function fadedInNotice(name: string): string {
    return `${name} faded into the room.`;
}
export function farLookText(room: string, look: string): string {
    return `You look into ${room} from where you stand. ${look}`;
}
export function farLookRestText(leftMs: number): string {
    return `Your eyes are still far off. Look again in ${gameSpan(leftMs)}.`;
}
export function flewActivity(name: string, from: string, to: string): string {
    return `${name} flew from ${from} to ${to}.`;
}
export function projectedActivity(name: string, from: string, to: string): string {
    return `${name} projected from ${from} to ${to}.`;
}
export function anchoredActivity(name: string, room: string): string {
    return `${name} planted an anchor in ${room}.`;
}
export function farLookedActivity(name: string, room: string): string {
    return `${name} looked into ${room} from afar.`;
}
export function astralSentences(): string[] {
    const anchors = [{ slot: 1, title: "Food Court" }];
    return [
        mindLookText({ flyLevel: 4, astralLevel: 3, flying: false, sky: ["Uptown", "Chungus Park"], shaft: [], anchors, restMs: 0, home: false }),
        mindLookText({ flyLevel: 8, astralLevel: 10, flying: true, sky: [], shaft: ["Casino", "Carnival"], anchors: [], restMs: 600000, home: true }),
        flyOnText(3),
        FLY_OFF_TEXT,
        FLY_ALREADY_TEXT,
        FLY_NOT_ON_TEXT,
        FLY_WEAK_TEXT,
        FLY_SEATED_TEXT,
        FLY_FELL_TEXT,
        FLY_NO_ORDER_TEXT,
        skyDoneText("Uptown", "Chungus Park"),
        shaftDoneText("Casino"),
        SKY_ROOF_TEXT,
        SKY_NOT_THERE_TEXT,
        SHAFT_NO_DOOR_TEXT,
        skyLeftNotice("Cee"),
        skyLandedNotice("Cee"),
        levelText(FLYING_WORD, 4, 2),
        levelText(PROJECTION_WORD, 3, 1),
        anchorPlantedText("Food Court", 1, 3),
        anchorHereText("Food Court"),
        anchorFullText(1, "Food Court"),
        anchorRefusedText("The Clink"),
        anchorDroppedText("Food Court"),
        ANCHOR_NONE_TEXT,
        projectedText("Uptown", "Food Court"),
        projectedToPersonText("Uptown", "Pip", "Food Court"),
        projectRestText(600000),
        PROJECT_WEAK_TEXT,
        PROJECT_HELD_TEXT,
        projectShutText("Chungus Capital"),
        PROJECT_NO_HOME_TEXT,
        PROJECT_NO_WORK_TEXT,
        PROJECT_NO_PERSON_TEXT,
        PROJECT_SAME_ROOM_TEXT,
        FAR_GLASS_NOT_HERE_TEXT,
        fadedOutNotice("Cee"),
        fadedInNotice("Cee"),
        farLookText("Food Court", "Nobody is there."),
        farLookRestText(150000),
        SHAFT_NO_FLOOR_TEXT,
        farLookPeopleText([]),
        farLookPeopleText(["Pip"]),
        farLookPeopleText(["Pip", "Cee", "Emi"]),
        farGlassLookText(["Food Court", "Casino"]),
        mindLookText({ flyLevel: 8, astralLevel: 7, flying: false, sky: [], shaft: [], anchors: [], restMs: 0, home: false }),
        flewActivity("Cee", "Uptown", "Chungus Park"),
        projectedActivity("Cee", "Uptown", "Food Court"),
        anchoredActivity("Cee", "Food Court"),
        farLookedActivity("Cee", "Food Court"),
        MIND_SHOP,
    ];
}
