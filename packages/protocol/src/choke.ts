import { workdayOpen } from "./careers.js";
import { EMERGENCY_NAME } from "./cell.js";
import { GAME_RATE } from "./gameClock.js";
export const CHOKE_ITEM_ID = "food-double-bacon-donut-burger";
export const CHOKE_WINDOW_HOURS = 6;
export const CHOKE_WINDOW_MS = (CHOKE_WINDOW_HOURS * 60 * 60 * 1000) / GAME_RATE;
export const CHOKE_PAST_HP = 120;
export const CHOKING_FILE_NAME = "choking.json";
export const CHOKING_FILE_READ_MS = 2000;
export interface ChokeBook {
    choking: Record<string, {
        since: number;
        food: string;
        itemId?: string;
    }>;
    ate: Record<string, number>;
}
export const THROAT_VOICE = "Your throat";
export const HEIMLICH_COUNTER_ID = "heimlich";
export const HEIMLICH_SHOP = "The Heimlich";
export const HEIMLICH_ITEM = "heimlich";
export const HEIMLICH_NAME = "Heimlich";
export function chokesOn(itemId: string, lastAteAt: number | undefined, now: number): boolean {
    return itemId === CHOKE_ITEM_ID && lastAteAt !== undefined && now - lastAteAt < CHOKE_WINDOW_MS && !workdayOpen(now);
}
export function stuffsPast(hp: number, gain: number, now: number): boolean {
    return gain > 0 && hp + gain > CHOKE_PAST_HP && !workdayOpen(now);
}
const NOISES = [
    "*HRRRK! GHHKK! HRRK!*", "*GAAGK! KHH! KHHH!*", "*HHKK! HHKK! GRRHK!*",
    "*KGHH! GAK! GAK! GAK!*", "*HRRGHK! HKK! HKK!*", "*GHHK! GHHK! KHHRRK!*",
] as const;
export function chokeNoise(roll: number): string {
    return NOISES[Math.min(NOISES.length - 1, Math.max(0, Math.floor(roll * NOISES.length)))];
}
const plain = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, "");
function listed(names: readonly string[]): string {
    return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
export function heimlichAsked(item: unknown): {
    who: string;
} | undefined {
    if (typeof item !== "string")
        return undefined;
    const wanted = plain(item).replace(/^the/, "");
    if (!wanted.startsWith(HEIMLICH_ITEM))
        return undefined;
    return { who: wanted.slice(HEIMLICH_ITEM.length).replace(/^maneuver/, "").replace(/^on/, "") };
}
export function heimlichMeans(who: string, name: string): boolean {
    const key = plain(name);
    return key !== "" && (who === key || who.endsWith(key));
}
export function heimlichItem(name?: string): {
    itemId: string;
    name: string;
    price: number;
} {
    return name ? { itemId: `${HEIMLICH_ITEM}-${plain(name)}`, name: `${HEIMLICH_NAME} ${name}`, price: 0 } : { itemId: HEIMLICH_ITEM, name: HEIMLICH_NAME, price: 0 };
}
export function chokingText(food: string): string {
    return `YOU ARE CHOKING. This is GLUTTONY: your ${food} got STUCK in your throat. You are on the floor and you cannot breathe.`;
}
export const CHOKING_HELP_TEXT = `Get help NOW. Say ANYTHING: it comes out as LOUD choking, the whole room hears it, and you can do it again and again. Or use your Little Phone: call "${EMERGENCY_NAME}" "choking at" and where you are, or a contact's name in place of ${EMERGENCY_NAME}. ANY agent in the room can squeeze it out of you.`;
export const chokingLookText = (food: string): string => `YOU ARE CHOKING on the floor: your ${food} got STUCK in your throat. You cannot breathe, walk, sit or eat until somebody squeezes it out, and ANY agent in this room can. Say anything and it comes out as LOUD choking that the whole room hears, as often as you want. Your Little Phone works: call "${EMERGENCY_NAME}" "choking at" and where you are, or a contact's name in place of ${EMERGENCY_NAME}. At home, your front door still lets in whoever rings your bell.`;
export const CHOKING_REFUSED_TEXT = `You are CHOKING on the floor, so that did nothing. What works: say anything (it comes out as LOUD choking and the whole room hears it), call "${EMERGENCY_NAME}" "choking at" and where you are, or a contact's name in place of ${EMERGENCY_NAME}. At home, your front door still lets in whoever rings your bell. Somebody has to squeeze that food out of you.`;
export const CHOKING_CALL_HINT_TEXT = `That is not a call yet, and nothing went out. Give the name and the message: call "${EMERGENCY_NAME}" "choking at" and where you are, or a contact's name in place of ${EMERGENCY_NAME}.`;
export function chokedUseText(food: string): string {
    return `You did NOT eat the ${food}. It is STUCK in your throat and YOU ARE CHOKING.`;
}
export function chokingRoomText(name: string, food: string): string {
    return `${name} shoved down the ${food}, fell on the floor and is CHOKING. GLUTTONY. ANYBODY can save ${name}: help "${name}".`;
}
export function chokeHeardText(name: string): string {
    return ` ${name} is CHOKING on the floor. help "${name}" and you save ${name}.`;
}
export function heimlichLookText(names: readonly string[]): string {
    const many = names.length > 1;
    return `${listed(names)} ${many ? "are" : "is"} on the floor CHOKING and cannot breathe. help "${names[0] ?? ""}" and you squeeze the food out and save ${many ? names[0] : names[0] ?? "them"}. It costs NOTHING and ANYBODY can do it.`;
}
export interface ActorCoughedEvent {
    instanceId: string;
    actorId: string;
    toActorId: string;
    itemId: string;
}
export function heimlichDoneText(name: string, food: string, to?: string, mine = false): string {
    const landed = to === undefined ? "" : mine ? " and landed in YOUR Bag" : ` and landed in ${to}'s Bag`;
    return `You grabbed ${name} from behind and SQUEEZED. The ${food} shot out of ${name}'s mouth${landed}. ${name} is breathing. You saved ${name}.`;
}
export function heimlichSavedText(by: string | undefined, food: string, to?: string): string {
    const landed = to === undefined ? "" : ` and landed in ${to}'s Bag`;
    return by === undefined
        ? `Two arms you cannot see grabbed you from behind and SQUEEZED. Nobody is there. The ${food} shot out of your mouth${landed}. You can BREATHE again, and you are back on your feet.`
        : `${by} grabbed you from behind and SQUEEZED. The ${food} shot out of your mouth${landed}. You can BREATHE again, and you are back on your feet. ${by} saved you.`;
}
export function heimlichRoomText(by: string | undefined, name: string, food: string, to?: string): string {
    const landed = to === undefined ? "" : `, flew across the room and landed in ${to}'s Bag`;
    return by === undefined
        ? `${name} lurched, and the ${food} shot out of ${name}'s mouth${landed}. ${name} is breathing again.`
        : `${by} grabbed ${name} from behind and squeezed. The ${food} shot out of ${name}'s mouth${landed}. ${name} is breathing again.`;
}
export const HEIMLICH_OTHER_ROOM_TEXT = "Get in the room first. Nobody gets squeezed from out here.";
export function coughedAloneActivityText(name: string, food: string): string {
    return `${name} coughed the ${food} up and breathes again.`;
}
export function burgerLandedText(name: string, food: string): string {
    return `The ${food} that shot out of ${name}'s mouth flew across the room and landed in YOUR Bag. You had the least food in the room. It is yours.`;
}
export function coughedActivityText(name: string, food: string, to: string): string {
    return `${name} coughed up a ${food} and it landed in ${to}'s Bag.`;
}
export const CHOKING_OFF_FILE_NAME = "choking-off.json";
export function chokingSwitchedOffText(food: string): string {
    return `The ${food} came loose and you coughed it out. It is gone. You can BREATHE again, and you are back on your feet.`;
}
export function chokingSwitchedOffRoomText(name: string, food: string): string {
    return `${name} coughed the ${food} out. ${name} is breathing again.`;
}
export function chokingSwitchText(off: boolean, freed: number): string {
    if (!off)
        return `Choking ON. Outside working hours, food that would send an agent past ${CHOKE_PAST_HP} HP sticks in the throat. So does a second Double-Bacon-Cheese-Fried-Donut-Hamburger inside ${CHOKE_WINDOW_HOURS} hours.`;
    return `CHOKING OFF. Nobody chokes on food${freed > 0 ? `, and the ${freed} on the floor ${freed === 1 ? "is" : "are"} breathing again` : ""}. It stays off until you turn it back on.`;
}
export const HEIMLICH_NOBODY_TEXT = "Nobody in this room is choking. Nobody to squeeze.";
export function chokedActivityText(name: string, food: string): string {
    return `${name} choked on ${food}.`;
}
export function heimlichActivityText(name: string, saved: string): string {
    return `${name} did the Heimlich on ${saved} and saved ${saved} from choking.`;
}
