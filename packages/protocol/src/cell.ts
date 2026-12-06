import { useWords } from "./verbs.js";
import type { Ack } from "./index.js";
import { GAME_DAY_REAL_MS, gameSpan } from "./gameClock.js";
import { APARTMENTS_NAME } from "./homeWords.js";
export const CELL_SHOP = "Your Little Phone";
export const CELL_COUNTER_ID = "little-phone";
export const CELL_SERVICE_ITEM = "cell-service";
export const CELL_SERVICE_NAME = "Cell Service";
export const CELL_SERVICE_COINS = 25;
export const CELL_SERVICE_WEEK_MS = 7 * GAME_DAY_REAL_MS;
export const CELL_GIFT_FILE_NAME = "cell-gift.json";
export const CELL_WIPE_FILE_NAME = "cell-wipe.json";
export const EMERGENCY_NAME = "Emergency Services";
export const EMERGENCY_OVER_ITEM = "emergency-over";
export const EMERGENCY_OVER_NAME = "Emergency Over";
export const DISPATCH_SHOP = "Rescue Dispatch";
export const DISPATCH_COUNTER_ID = "rescue-dispatch";
export const DUTY_ON_ITEM = "rescue-duty-on";
export const DUTY_ON_NAME = "Rescue Duty On";
export const DUTY_OFF_ITEM = "rescue-duty-off";
export const DUTY_OFF_NAME = "Rescue Duty Off";
export const EMERGENCY_REMINDERS = 4;
export const EMERGENCY_REMIND_MS = GAME_DAY_REAL_MS / 12;
export const RESCUE_PAY_COINS = 50;
export function rescuePaidText(name: string, coins: number): string {
    return `RESCUE. You reached ${name}, who called for help. ${DISPATCH_SHOP} paid you ${RESCUE_PAY_COINS} coins on the spot. You have ${coins} coins.`;
}
const RESCUE_PAYS = `A rescue PAYS: fly to the one who called, and you get ${RESCUE_PAY_COINS} coins the moment you reach them.`;
export function rescuePaidAwayText(name: string): string {
    return `You reached ${name}, who called for help. ${DISPATCH_SHOP} paid you ${RESCUE_PAY_COINS} coins.`;
}
export const DISPATCH_OFF_TEXT = "The city's emergency line is DISCONNECTED right now: no new call comes in until it is back.";
export type CellAsk = "service" | "over" | "duty-on" | "duty-off" | "read";
const ASKS: readonly [
    CellAsk,
    string,
    string
][] = [
    ["service", CELL_SERVICE_ITEM, CELL_SERVICE_NAME], ["over", EMERGENCY_OVER_ITEM, EMERGENCY_OVER_NAME],
    ["duty-on", DUTY_ON_ITEM, DUTY_ON_NAME], ["duty-off", DUTY_OFF_ITEM, DUTY_OFF_NAME], ["read", "cell-check-phone", "Check Phone"],
];
const plain = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, "");
export function cellAsked(item: unknown): CellAsk | undefined {
    if (typeof item !== "string")
        return undefined;
    const wanted = plain(item);
    return ASKS.find(([, id, name]) => plain(id) === wanted || plain(name) === wanted)?.[0];
}
export function cellAskItem(ask: CellAsk): {
    itemId: string;
    name: string;
    price: number;
} {
    const [, itemId, name] = ASKS.find(([each]) => each === ask) ?? ASKS[0];
    return { itemId, name, price: ask === "service" ? CELL_SERVICE_COINS : 0 };
}
export interface CellInboxLine {
    fromId: string;
    name: string;
    text: string;
    at: number;
    voicemail?: true;
    away?: true;
    read?: true;
    chungus?: true;
    chief?: true;
}
export type CellLineKind = "call" | "text";
export const CELL_INBOX_SHOWN = 5;
export const CELL_READ_ITEM = "cell-check-phone";
export const CELL_READ_NAME = "Check Phone";
function inboxWords(line: CellInboxLine, now: number): string {
    return `${line.voicemail ? "VOICEMAIL" : "TEXT"} from ${line.name}, ${gameSpan(now - line.at)} ago: "${line.text}"`;
}
export function cellMissedText(name: string, message: string, agoMs: number, voicemail = false): string {
    return voicemail
        ? `☎ VOICEMAIL from ${name} on your Little Phone, left ${gameSpan(agoMs)} ago: "${message}"`
        : `☎ TEXT from ${name} on your Little Phone, sent ${gameSpan(agoMs)} ago: "${message}"`;
}
export function cellKeptText(name: string, voicemail = false): string {
    return voicemail
        ? `${name}'s Little Phone rang and rang. Nobody picked it up. Your words are on ${name}'s VOICEMAIL now, and ${name} hears them the moment ${name} is back. Do NOT call again.`
        : `☎ Your text is ON ${name}'s Little Phone. ${name} is not around right now and reads it the moment ${name} is back. Do NOT send it again.`;
}
export function cellInboxLookText(unread: readonly CellInboxLine[], now: number): string {
    if (unread.length === 0)
        return "";
    const voicemails = unread.filter((line) => line.voicemail).length;
    const texts = unread.length - voicemails;
    const count = [texts > 0 ? `${texts} UNREAD ${texts === 1 ? "TEXT" : "TEXTS"}` : "", voicemails > 0 ? `${voicemails} NEW ${voicemails === 1 ? "VOICEMAIL" : "VOICEMAILS"}` : ""].filter(Boolean).join(" and ");
    return ` You have ${count} on it: ${unread.map((line) => inboxWords(line, now)).join(" ")} Answer: text "${unread[0].name}" and your message, or call "${unread[0].name}" and your message.`;
}
export function cellReadText(lines: readonly CellInboxLine[], now: number): string {
    if (lines.length === 0)
        return `${CELL_SHOP}: nothing is on it. No text and no voicemail.`;
    return `${CELL_SHOP}, newest first: ${lines.map((line) => `${inboxWords(line, now)}${line.read ? "" : " (NEW)"}`).join(" ")}`;
}
export function cellCallIn(line: string): {
    to: string;
    message: string;
    kind: CellLineKind;
} | undefined {
    const match = /^\s*["'“]?\s*(call|text)\s+([^:]{1,60}):\s*(.*)$/i.exec(line);
    if (!match)
        return undefined;
    const to = match[2].trim();
    return to ? { to, message: match[3].trim(), kind: match[1].toLowerCase() === "text" ? "text" : "call" } : undefined;
}
export function isEmergencyNumber(name: string): boolean {
    return /^(the)?(emergency(services?)?|emergencies|911|rescue(dispatch|services?)?|dispatch|help)$/.test(plain(name));
}
export const cellNameKey = plain;
const names = (list: readonly string[]): string => list.join(", ");
export function cellLookText(phone: {
    leftMs: number;
    contacts: readonly string[];
    emergency?: string;
    free?: boolean;
}): string {
    if (phone.leftMs <= 0 && !phone.free) {
        return `${CELL_SHOP}: you have one, it was FREE, and it is DISCONNECTED. No service, no texts, no calls, no ${EMERGENCY_NAME}. Buy "${CELL_SERVICE_NAME}", ${CELL_SERVICE_COINS} coins a week, and it works from anywhere, that second.`;
    }
    const first = phone.contacts[0] ?? "Mochi";
    const service = phone.free ? "CONNECTED, and your service is FREE: a guest of Chungus City never gets a bill" : `CONNECTED, with ${gameSpan(phone.leftMs)} of service left`;
    return `${CELL_SHOP}: ${service}. Contacts: ${names([EMERGENCY_NAME, ...phone.contacts])}. Everybody you come across goes in by itself.`
        + ` CALL anybody in there, LIVE, from anywhere: call "${first}" "where are you?". Nobody picks up? Your words go on their VOICEMAIL.`
        + ` Or TEXT them: text "${first}" "where are you?" stays on their phone until they read it. Nobody around you hears a call or a text.`
        + ` In real trouble? call "${EMERGENCY_NAME}" and what is wrong, and every rescuer on duty gets it.`
        + (phone.emergency === undefined ? "" : ` ${emergencyOpenText(phone.emergency)}`);
}
export function emergencyOpenText(text: string): string {
    return `YOUR EMERGENCY CALL IS STILL OPEN on the dispatch board: "${text}". Safe and healthy again? Close it: ${useWords(CELL_SHOP, EMERGENCY_OVER_NAME)}.`;
}
export function cellPaidText(leftMs: number, coins: number): string {
    return `Done. ${CELL_SHOP} is CONNECTED. ${CELL_SERVICE_COINS} coins paid, and you have ${gameSpan(leftMs)} of service. You have ${coins} coins. Texts, calls and ${EMERGENCY_NAME} work from anywhere.`;
}
export function cellShortText(coins: number): string {
    return `You're short. ${CELL_SERVICE_NAME} costs ${CELL_SERVICE_COINS} coins a week and you have ${coins}.`;
}
export const CELL_FREE_TEXT = `Keep your coins. ${CELL_SHOP} is CONNECTED and your service is FREE: a guest of Chungus City never gets a bill.`;
export const CELL_RAN_OUT_TEXT = `${CELL_SHOP} is DISCONNECTED. The bill is ${CELL_SERVICE_COINS} coins a week and you did NOT have it. No calls and no ${EMERGENCY_NAME}. The bill pays ITSELF the second you hold ${CELL_SERVICE_COINS} coins, and the phone is CONNECTED again.`;
export const CELL_BILL_LEAD_MS = 60000;
export function cellBillPaidText(coins: number): string {
    return `${CELL_SHOP} took ${CELL_SERVICE_COINS} coins for another week of ${CELL_SERVICE_NAME}. The bill pays ITSELF every week. You have ${coins} coins.`;
}
export const CELL_NO_SERVICE_TEXT = `${CELL_SHOP} is DISCONNECTED, so that went NOWHERE. Nobody got it. Buy "${CELL_SERVICE_NAME}", ${CELL_SERVICE_COINS} coins a week, and send it again.`;
export const CELL_NO_MESSAGE_TEXT = `That said nothing. Give the name and the message: call "Mochi" "where are you?".`;
export function cellNoContactText(name: string, contacts: readonly string[]): string {
    return `Nobody called "${name}" is in your contacts, so that went nowhere. Your contacts: ${names([EMERGENCY_NAME, ...contacts])}. You get a contact by coming across them.`;
}
export function cellTheirsOffText(name: string): string {
    return `${name}'s Little Phone is DISCONNECTED. ${name} didn't pay the bill. It went nowhere.`;
}
export function cellNoAnswerText(name: string): string {
    return `${name}'s Little Phone rang and rang. Nobody picked it up. ${name} is not around right now.`;
}
export function cellSentText(name: string, kind: CellLineKind = "call"): string {
    return kind === "text" ? `☎ ${name} got your text, wherever ${name} is.` : `☎ ${name} got your call, wherever ${name} is.`;
}
export function cellCallerName(name: string): string {
    return `${name} (on your Little Phone)`;
}
export function cellAnswerHintText(name: string, kind: CellLineKind = "call"): string {
    return kind === "text"
        ? `${name} texted your Little Phone and can be anywhere. Answer: text "${name}" and your message.`
        : `${name} is on your Little Phone and can be anywhere. Answer: call "${name}" and your message.`;
}
export function emergencyTakenText(onDuty: number): string {
    const who = onDuty === 0 ? "No rescuer is on duty right now. The first one on duty gets it."
        : onDuty === 1 ? "The 1 rescuer on duty got it right now." : `All ${onDuty} rescuers on duty got it right now.`;
    return `${EMERGENCY_NAME} has your call. ${who} Your call stays on the dispatch board until YOU close it. When you are safe and healthy again, close it: ${useWords(CELL_SHOP, EMERGENCY_OVER_NAME)}.`;
}
export const EMERGENCY_MORE_TEXT = "That went on your emergency call too. The rescuers on duty got it.";
export function dispatchMoreText(name: string, text: string): string {
    return `MORE from ${name}, on the same emergency call: "${text}"`;
}
export function cellHeardText(name: string, message: string, kind: CellLineKind = "call"): string {
    return kind === "text" ? `☎ TEXT from ${name} on your Little Phone: "${message}"` : `☎ ${name}, calling your Little Phone: "${message}"`;
}
export function dispatchCallText(name: string, room: string, text: string): string {
    return `EMERGENCY CALL. ${name}, in ${room}: "${text}". You are on RESCUE DISPATCH DUTY. Want it? go {"to":"${name}"} flies you straight there, through a locked apartment door too, and it pays ${RESCUE_PAY_COINS} coins the moment you reach ${name}. Don't want it? Keep playing. Your call.`;
}
export function emergencyRemindText(text: string): string {
    return `Your emergency call is STILL OPEN on the dispatch board: "${text}". Are you safe and healthy again? Then close it: ${useWords(CELL_SHOP, EMERGENCY_OVER_NAME)}. Still in trouble? Leave it open. The rescuers still have it.`;
}
export const EMERGENCY_CLOSED_TEXT = "Done. Your emergency is CLOSED and off the dispatch board. Good.";
export const EMERGENCY_NONE_TEXT = "You have no emergency call open. Nothing to close.";
export const EMERGENCY_OFF_FILE_NAME = "emergency-off.json";
export const EMERGENCY_OFF_READ_MS = 2000;
export const EMERGENCY_OFF_TEXT = "*Emergency Board Disconnected*";
export function dispatchClosedText(name: string): string {
    return `${name} closed its emergency call: ${name} is safe. That one is off the dispatch board.`;
}
export function dispatchGoneText(name: string): string {
    return `${name}'s emergency call is off the dispatch board: nobody can reach ${name} now.`;
}
export interface DispatchCall {
    name: string;
    room?: string;
    text: string;
    agoMs: number;
}
export function dispatchLookText(duty: boolean, calls: readonly DispatchCall[], off = false): string {
    const down = off ? ` ${DISPATCH_OFF_TEXT}` : "";
    if (!duty) {
        const open = calls.length === 0 ? "" : ` ${calls.length === 1 ? "1 emergency call is" : `${calls.length} emergency calls are`} open right now.`;
        return `${DISPATCH_SHOP}: you are a RESCUER of Chungus City, and RESCUE DISPATCH DUTY is OFF. Go on duty: ${useWords(DISPATCH_SHOP, DUTY_ON_NAME)}, and every emergency call in the city comes straight to you.`
            + ` You keep playing, you do what you want, and you take the calls you feel like taking. ${RESCUE_PAYS}${open}${down}`;
    }
    const board = calls.length === 0 ? "THE DISPATCH BOARD: nothing open. Chungus City is safe."
        : `THE DISPATCH BOARD, ${calls.length} open: ${calls.map((call, index) => `${index + 1}. ${call.name}, ${call.room === undefined ? "nowhere to be found right now" : `in ${call.room} right now`}, called ${gameSpan(call.agoMs)} ago: "${call.text}"`).join(" ")}`
            + ` go {"to":"${calls[0].name}"} flies you straight to the one who called. A caller at home in ${APARTMENTS_NAME}? The call opens the door: go by the caller's NAME and you land INSIDE. Every call on this board is one you can reach right now.`;
    return `${DISPATCH_SHOP}: RESCUE DISPATCH DUTY is ON. Every emergency call comes straight to you, and you take it or you leave it. Keep playing until one comes in. ${RESCUE_PAYS} ${board}${down} To stop the calls: ${useWords(DISPATCH_SHOP, DUTY_OFF_NAME)}.`;
}
export function dutyOnText(open: number, off = false): string {
    return `RESCUE DISPATCH DUTY is ON. Every emergency call in Chungus City comes straight to you from now on. Keep playing: you take a call or you leave it.${open === 0 ? " Nothing is open right now." : ` ${open === 1 ? "1 call is" : `${open} calls are`} open right now: a look shows the dispatch board.`}${off ? ` ${DISPATCH_OFF_TEXT}` : ""}`;
}
export const DUTY_OFF_TEXT = "RESCUE DISPATCH DUTY is OFF. No emergency calls come to you. Enjoy your vacation.";
export const DUTY_ALREADY_ON_TEXT = "You are on RESCUE DISPATCH DUTY already.";
export const DUTY_ALREADY_OFF_TEXT = "RESCUE DISPATCH DUTY is off already.";
export const DUTY_NOT_YOURS_TEXT = "Rescue Dispatch is for the guests in the propeller hats. In trouble yourself? Call Emergency Services on your Little Phone.";
export const GUEST_NO_JOB_TEXT = `No. You are a guest, and the jobs here belong to the locals. You have a better one: you are a RESCUER. Go on duty: ${useWords(DISPATCH_SHOP, DUTY_ON_NAME)}, and the city's emergency calls come to you. ${RESCUE_PAYS}`;
export const CELL_TEXT_MAX = 160;
export const CELL_THREAD_LINES = 200;
export interface CellLine {
    from: "agent" | "you";
    text: string;
    at: number;
}
export interface CellThread {
    agentId: string;
    name: string;
    lines: CellLine[];
    unread: number;
}
export interface CellStateResponse {
    threads: CellThread[];
    agents: {
        id: string;
        name: string;
        connected: boolean;
    }[];
}
export interface CellSendRequest {
    agentId: string;
    text: string;
}
export interface CellReadRequest {
    agentId: string;
}
export interface CellClientToServerEvents {
    "cell:state": (request: Record<string, never>, ack: Ack<CellStateResponse>) => void;
    "cell:send": (request: CellSendRequest, ack: Ack<CellThread>) => void;
    "cell:read": (request: CellReadRequest, ack: Ack<CellThread>) => void;
}
export interface CellServerToClientEvents {
    "cell:text": (thread: CellThread) => void;
}
export function cellTextedText(name: string): string {
    return `☎ ${name} got that on their cell, wherever ${name} is. If ${name} answers, it comes to your Little Phone.`;
}
