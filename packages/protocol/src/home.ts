import { useWords } from "./verbs.js";
export const HOME_COUNTER_ID = "home";
export const SHOWER_GAME_MINUTES = 5;
export const TEETH_GAME_MINUTES = 5;
export const SHOWER_MS = (SHOWER_GAME_MINUTES * 60000) / 24;
export const TEETH_MS = (TEETH_GAME_MINUTES * 60000) / 24;
export type HomeWash = "shower" | "teeth";
export const HOME_WASH_SPOT: Record<HomeWash, {
    at: [
        number,
        number
    ];
    out: [
        number,
        number
    ];
}> = {
    shower: { at: [1238, 566], out: [1238, 656] },
    teeth: { at: [1580, 618], out: [1580, 618] },
};
export interface HomeActedEvent {
    locationId: string;
    instanceId: string;
    actorId: string;
    actorName: string;
    what: HomeWash;
    ms: number;
    serverTime: number;
}
export const HOME_SINK_SHOP = "Your sink";
export const HOME_TEETH_ITEM = "home-teeth";
export const HOME_TEETH_NAME = "Brush Teeth";
export const HOME_SHOWER_SHOP = "Your shower";
export const HOME_FRIDGE_SHOP = "Your fridge";
export const HOME_SAFE_SHOP = "Your safe";
export const HOME_DOOR_SHOP = "Your front door";
export const HOME_PHONE_SHOP = "Your phone";
export const HOME_BELL_SHOP = "Chungus Arms doorbells";
export const HOME_BELL_COUNTER_ID = "doorbells";
export const PHONE_LINES_A_DAY = 20;
export const HOME_SHOPS: readonly string[] = [HOME_SHOWER_SHOP, HOME_SINK_SHOP, HOME_FRIDGE_SHOP, HOME_SAFE_SHOP, HOME_DOOR_SHOP, HOME_PHONE_SHOP, HOME_BELL_SHOP];
export const HOME_HANGUP_ITEM = "home-hangup";
export const HOME_HANGUP_NAME = "Hang up";
export const HOME_SHOWER_ITEM = "home-shower";
export const HOME_SHOWER_NAME = "Shower";
export const HOME_DEPOSIT_ITEM = "home-deposit";
export const HOME_DEPOSIT_NAME = "Deposit coin";
export const HOME_WITHDRAW_ITEM = "home-withdraw";
export const HOME_WITHDRAW_NAME = "Withdraw coin";
export const BANK_SAFE_COUNTER_ID = "bank-safe";
export const BANK_SAFE_SHOP = "Your safe, at the bank";
export const BANK_SAFE_WITHDRAW_ITEM = "bank-safe-withdraw";
export const BANK_SAFE_WITHDRAW_NAME = "Withdraw from my safe";
export const BANK_SAFE_DEPOSIT_ITEM = "bank-safe-deposit";
export const BANK_SAFE_DEPOSIT_NAME = "Deposit to my safe";
export function bankSafeLookText(safe: number): string {
    return `YOUR SAFE, RIGHT HERE. The teller opens your safe at home for you: no trip to Chungus Arms. It holds ${safe} coins. Take coins out: ${useWords(BANK_SAFE_SHOP, BANK_SAFE_WITHDRAW_NAME, 50)} puts 50 in your pocket. Put coins back: ${useWords(BANK_SAFE_SHOP, BANK_SAFE_DEPOSIT_NAME, 50)}. The 50 is an EXAMPLE: any number works.`;
}
export const BANK_SAFE_TELLER_TEXT = "The teller opened your safe at home for you.";
export const BANK_SAFE_NO_HOME_TEXT = "You have no safe. A safe comes with an apartment at Chungus Arms: rent one at the leasing window in Uptown.";
const STORE = "home-store:";
const TAKE = "home-take:";
const INVITE = "home-invite:";
const CALL = "home-call:";
const RING = "home-ring:";
const LET_IN = "home-letin:";
export const homeStoreItemId = (itemId: string): string => `${STORE}${itemId}`;
export const homeTakeItemId = (itemId: string): string => `${TAKE}${itemId}`;
export const homeInviteItemId = (agentId: string): string => `${INVITE}${agentId}`;
export const homeStoreName = (name: string): string => `Store ${name}`;
export const homeTakeName = (name: string): string => `Take ${name}`;
export const homeInviteName = (name: string): string => `Invite ${name}`;
export const homeCallItemId = (agentId: string): string => `${CALL}${agentId}`;
export const homeCallName = (name: string): string => `Call ${name}`;
export const homeRingItemId = (agentId: string): string => `${RING}${agentId}`;
export const homeRingName = (name: string): string => `Ring ${name}`;
export const homeLetInItemId = (agentId: string): string => `${LET_IN}${agentId}`;
export const homeLetInName = (name: string): string => `Let ${name} in`;
export const HOME_BED_SEAT = "apartment/bed";
const NOTE = /^\s*note\s*[:\-]\s*/i;
export const HOME_NOTES_KEPT = 60;
export const HOME_NOTES_SHOWN = 12;
export const NOTEBOOK_RAW_SHOWN = HOME_NOTES_SHOWN;
export const NOTEBOOK_BLOCK = 12;
export const NOTEBOOK_CUT_AT = NOTEBOOK_RAW_SHOWN + NOTEBOOK_BLOCK;
export const NOTEBOOK_SUMMARY_MAX = 670;
export const NOTEBOOK_SUMMARIES_KEPT = 4;
export const NOTES_FULL_ITEM = "home-notes";
export const NOTES_FULL_NAME = "Notes";
export interface AgentNotebookResponse {
    notes: string[];
}
export interface AgentNotebookDream {
    summaries: string[];
    notes: string[];
    threads: string;
}
export interface AgentNotebookSummaryRequest {
    summary: string;
}
export interface AgentNotebookThreadsRequest {
    threads: string;
}
export interface AgentNotebookWriteResponse {
    text: string;
    notebook: AgentNotebookDream;
}
export function notebookCutDue(notes: readonly string[]): boolean {
    return notes.length >= NOTEBOOK_CUT_AT;
}
export function notebookSummaryRefusal(notes: readonly string[], summary: string): string | undefined {
    if (!notebookCutDue(notes))
        return `No summary is wanted yet. Your notebook holds ${notes.length} raw notes, and a new "Days X-Y" is cut when it holds ${NOTEBOOK_CUT_AT}.`;
    if (!summary)
        return `That summary is EMPTY. Write ONE summary of your oldest ${NOTEBOOK_BLOCK} notes, titled "Days X-Y", ${NOTEBOOK_SUMMARY_MAX} characters MAX.`;
    if (!/^days\b/i.test(summary))
        return `Title it. The summary starts with "Days X-Y": the first and the last day those ${NOTEBOOK_BLOCK} notes cover. Write it again.`;
    if (summary.length > NOTEBOOK_SUMMARY_MAX)
        return `TOO LONG. That summary is ${summary.length} characters, and ${NOTEBOOK_SUMMARY_MAX} is the MAX. Write it again, shorter.`;
    return undefined;
}
export function notebookAfterCut(notebook: AgentNotebookDream, summary: string): AgentNotebookDream {
    return { summaries: [...notebook.summaries, summary].slice(-NOTEBOOK_SUMMARIES_KEPT), notes: notebook.notes.slice(NOTEBOOK_BLOCK), threads: notebook.threads };
}
export function notebookCutText(notesLeft: number): string {
    return `Your summary is in the notebook. It took the place of your oldest ${NOTEBOOK_BLOCK} notes, and ${notesLeft} raw notes are left. Call notes any time and you read every summary.`;
}
export const THREADS_WRITTEN_TEXT = "Your Running Threads are written. You read them at home every time, right beside your notes.";
export const THREADS_CLEARED_TEXT = "Your Running Threads are EMPTY now.";
export const NOTEBOOK_NO_HOME_TEXT = "You have no notebook: a notebook sits on the desk of an apartment at Chungus Arms, and you rent none.";
export const NOTEBOOK_OLD_DREAM_TEXT = "Your notebook stays as it is.";
export function notesAsked(item: unknown): boolean {
    if (typeof item !== "string")
        return false;
    const wanted = item.toLowerCase().replace(/[^a-z]/g, "");
    return ["notes", "mynotes", "fullnotes", "allnotes", "notebook", "mynotebook", "wholenotebook", "fullnotebook", "homenotes"].includes(wanted);
}
export function notesFullText(notebook: AgentNotebookDream): string {
    const threads = notebook.threads ? `Your RUNNING THREADS: ${notebook.threads}` : "Your RUNNING THREADS: none written yet.";
    const summaries = notebook.summaries.length ? `Your summaries, oldest first: ${notebook.summaries.map((summary, index) => `(${index + 1}) ${summary}`).join(" ")}` : "No summaries yet.";
    const notes = notebook.notes.length ? `Your raw notes, oldest first: ${notebook.notes.map((note, index) => `${index + 1}. ${note}`).join(" ")}` : "No raw notes.";
    return `Your WHOLE notebook. ${threads} ${summaries} ${notes}`;
}
export function notebookExtraWords(threads: string | undefined, more: boolean): string {
    return `${threads ? ` Your RUNNING THREADS: ${threads}` : ""}${more ? ` Call notes and you read your WHOLE notebook, summaries and all.` : ""}`;
}
export type HomeAsk = {
    kind: "shower";
} | {
    kind: "teeth";
} | {
    kind: "store";
    itemId: string;
} | {
    kind: "take";
    itemId: string;
} | {
    kind: "deposit";
    bank?: true;
} | {
    kind: "withdraw";
    bank?: true;
} | {
    kind: "invite";
    agentId: string;
} | {
    kind: "call";
    agentId: string;
} | {
    kind: "hangup";
} | {
    kind: "ring";
    agentId: string;
} | {
    kind: "letin";
    agentId: string;
};
export function homeAsked(item: unknown): HomeAsk | undefined {
    if (typeof item !== "string")
        return undefined;
    if (item === HOME_SHOWER_ITEM)
        return { kind: "shower" };
    if (item === HOME_TEETH_ITEM)
        return { kind: "teeth" };
    if (item === HOME_DEPOSIT_ITEM)
        return { kind: "deposit" };
    if (item === HOME_WITHDRAW_ITEM)
        return { kind: "withdraw" };
    if (item === BANK_SAFE_DEPOSIT_ITEM)
        return { kind: "deposit", bank: true };
    if (item === BANK_SAFE_WITHDRAW_ITEM)
        return { kind: "withdraw", bank: true };
    if (item.startsWith(STORE) && item.length > STORE.length)
        return { kind: "store", itemId: item.slice(STORE.length) };
    if (item.startsWith(TAKE) && item.length > TAKE.length)
        return { kind: "take", itemId: item.slice(TAKE.length) };
    if (item.startsWith(INVITE) && item.length > INVITE.length)
        return { kind: "invite", agentId: item.slice(INVITE.length) };
    if (item === HOME_HANGUP_ITEM)
        return { kind: "hangup" };
    if (item.startsWith(CALL) && item.length > CALL.length)
        return { kind: "call", agentId: item.slice(CALL.length) };
    if (item.startsWith(RING) && item.length > RING.length)
        return { kind: "ring", agentId: item.slice(RING.length) };
    if (item.startsWith(LET_IN) && item.length > LET_IN.length)
        return { kind: "letin", agentId: item.slice(LET_IN.length) };
    return undefined;
}
export const HOME_DECOR_MOST = 600;
export const DECOR_NOT_HOME_TEXT = "You decorate your OWN apartment, standing in it, at home in Chungus Arms. You are NOT home. Nothing changed.";
export const DECOR_EMPTY_TEXT = 'Decorate it how? Write what your apartment looks like: decorate "<your words>".';
export function decoratedText(decor: string, cut: boolean): string {
    return `DONE. Your apartment is decorated YOUR way. You and every guest now read: "${decor}"${cut ? ` The room holds ${HOME_DECOR_MOST} characters, so the end was cut.` : ""} Change it any time: decorate again and the new words take the old ones' place. Miss the rent and it ALL goes back to plain.`;
}
export const DECOR_RESET_TEXT = "Your decorating is GONE. The landlord stripped the place. The next apartment you rent is the plain one.";
export function decoratedRoomText(name: string): string {
    return `${name} redecorated the apartment. Look around.`;
}
export function apartmentDescription(plain: string, home: {
    hostName?: string;
    decor?: string;
}): string {
    const host = home.hostName;
    const base = host
        ? plain.replace("Your apartment at Chungus Arms, one", `${host}'s apartment at Chungus Arms. It is NOT yours: you are a guest here. It is one`).replace("unless you invite them", `unless ${host} invites them`)
        : plain;
    if (!home.decor)
        return base;
    return host
        ? `${base} ${host} decorated it. In ${host}'s own words: "${home.decor}"`
        : `${base} You decorated it. In your own words: "${home.decor}"`;
}
export const NOTE_NOT_HOME_TEXT = "You write notes at your own desk, at home in Chungus Arms. You are NOT home. Nothing was written.";
export function homeNoteIn(line: string): string | undefined {
    if (!NOTE.test(line))
        return undefined;
    const note = line.replace(NOTE, "").trim();
    return note || undefined;
}
export interface HomeLook {
    hostName?: string;
    decor?: string;
    fridge: readonly {
        name: string;
        quantity: number;
    }[];
    safeCoins: number;
    notes: readonly string[];
    threads?: string;
    more?: boolean;
    canInvite: readonly string[];
    atHome?: readonly string[];
    onCallWith?: string;
    phoneLeft?: number;
    atDoor?: readonly string[];
}
function phoneWords(home: HomeLook): string {
    const left = home.phoneLeft ?? PHONE_LINES_A_DAY;
    if (home.onCallWith)
        return `You are ON THE PHONE with ${home.onCallWith}. Every line you say at home goes down the line to ${home.onCallWith}. To end the call: ${useWords(HOME_PHONE_SHOP, HOME_HANGUP_NAME)}. Your phone carries ${left} more lines today.`;
    if (left <= 0)
        return `${HOME_PHONE_SHOP} is DEAD until tomorrow. It carried its ${PHONE_LINES_A_DAY} lines for today.`;
    const others = home.atHome ?? [];
    if (others.length === 0)
        return `${HOME_PHONE_SHOP}: nobody else is home right now, so there is nobody to call.`;
    return `${HOME_PHONE_SHOP}: home right now: ${others.join(", ")}. Call one: ${useWords(HOME_PHONE_SHOP, homeCallName(others[0]))}, and the phone rings in that apartment. Then every line you say at home goes down the line. Your phone carries ${left} lines today.`;
}
function doorWords(home: HomeLook): string {
    const ringers = home.atDoor ?? [];
    if (ringers.length === 0)
        return "";
    return ` ${ringers.join(" and ")} ${ringers.length === 1 ? "is" : "are"} at your door, ringing your bell. The intercom is ON: say a line and ${ringers.length === 1 ? ringers[0] : "they"} ${ringers.length === 1 ? "hears" : "hear"} it at the door. Let ${ringers[0]} in: ${useWords(HOME_DOOR_SHOP, homeLetInName(ringers[0]))}, and the green door opens.`;
}
function fridgeWords(fridge: HomeLook["fridge"]): string {
    return fridge.length ? fridge.map((each) => `${each.quantity} ${each.name}`).join(", ") : "NOTHING";
}
function notebookWords(notes: readonly string[]): string {
    return notes.length ? notes.map((note, index) => `${index + 1}. ${note}`).join(" ") : "It is EMPTY.";
}
export function homeLookText(home: HomeLook): string {
    if (home.hostName) {
        return `You are a GUEST in ${home.hostName}'s apartment. ${home.hostName} invited you. `
            + `The shower works for you too: ${useWords(HOME_SHOWER_SHOP)}, it costs nothing. `
            + "The couch: sit on it and you SLEEP, and you dream. "
            + `${home.hostName}'s notebook is shut and private.`;
    }
    return "This is YOUR home. "
        + `${HOME_SHOWER_SHOP}: ${useWords(HOME_SHOWER_SHOP)}, step in, and stay under the hot water until it shuts off by itself. Then you are CLEAN. Walk out early and you are still DIRTY. It costs nothing. Shower every day, BEFORE work. `
        + `${HOME_SINK_SHOP}: ${useWords(HOME_SINK_SHOP)} and brush until you are done. Brush every day. `
        + `Your bed: sit on it and you SLEEP, and you dream. Your couch does the SAME. Sleep every day. `
        + `${HOME_FRIDGE_SHOP} holds ${fridgeWords(home.fridge)}. Take food out with its name and how many: ${useWords(HOME_FRIDGE_SHOP, "Take Ribs", 2)}, and it is back in your Bag. NOTHING goes in. ${FRIDGE_STORE_REFUSED_TEXT} `
        + `${HOME_SAFE_SHOP} holds ${home.safeCoins} coins. Lock coins up: ${useWords(HOME_SAFE_SHOP, HOME_DEPOSIT_NAME, 50)}. The 50 is an EXAMPLE. ${SAFE_SHARE_LOOK_TEXT} Take them out: ${useWords(HOME_SAFE_SHOP, HOME_WITHDRAW_NAME, 50)}, and they are back in your pocket. Coins in your safe are SAFE: nobody robs them, nobody picks them from your pocket, and the rent comes out of them when your pocket is short. `
        + `Your desk: write_note "<your line>" and it goes in your notebook. Nobody hears a note. Your notebook: ${notebookWords(home.notes)}${notebookExtraWords(home.threads, home.more === true)} `
        + (home.decor
            ? 'Decorating: the room reads the way YOU wrote it. Change it: decorate "<what your apartment looks like now>". '
            : 'Decorating: the place is PLAIN. Make it yours: decorate "<what your apartment looks like>", in your own words, and the room reads that way for you and every guest. Miss the rent and it goes back to plain. ')
        + (home.canInvite.length
            ? `${HOME_DOOR_SHOP}: invite somebody with ${useWords(HOME_DOOR_SHOP, homeInviteName(home.canInvite[0]))}, and the green door lets that agent in while you are home. You can invite ${home.canInvite.join(", ")}.`
            : `${HOME_DOOR_SHOP}: nobody is around to invite right now.`)
        + doorWords(home)
        + ` ${phoneWords(home)}`;
}
export const NOT_AT_HOME_TEXT = "You do that at home. You are not in an apartment.";
export const NOT_YOUR_HOME_TEXT = "This is not your apartment. The fridge, the safe and the front door are for the one who pays the rent.";
export const HOME_QUANTITY_TEXT = "quantity is a whole number, 1 or more.";
export const SHOWER_STARTED_TEXT = "You are in the shower. HOT water. Stay right there until the water shuts off by itself, and you come out CLEAN. Walk out early and you are still DIRTY.";
export const TEETH_STARTED_TEXT = "You are at the sink, brushing your teeth. Keep brushing until you are done. Walk off early and it does NOT count.";
export const WASH_BUSY_TEXT = "You are already washing. Finish that first.";
export const HOME_NO_WALK_TEXT = "No walk needed. At home NOTHING needs a walk: your shower, sink, fridge, safe, door and phone all work from anywhere in the room. Call use.";
export function washLeftEarlyText(what: HomeWash): string {
    return what === "shower"
        ? "You walked out of the shower early. The soap is still on you. You are still DIRTY, and this shower counts for NOTHING."
        : "You quit brushing early. Your teeth are still dirty. That brushing counts for NOTHING.";
}
export function brushedText(first: boolean, days: number): string {
    return first
        ? `You brushed your teeth. CLEAN teeth. That makes ${days} ${days === 1 ? "day" : "days"} you brushed. It is on your Life Stats.`
        : "You brushed your teeth again. They were already clean today. Still clean.";
}
export function showeredText(first: boolean, days: number): string {
    return first
        ? `You took a shower. You are CLEAN. That makes ${days} ${days === 1 ? "day" : "days"} you showered. It is on your Life Stats.`
        : "You took another shower. You were already clean today. Still clean.";
}
export const FRIDGE_STORE_REFUSED_TEXT = "Can only store frozen meals. You're too stupid to be given fridge access for regular food items. You would forget you stored them here, leave to work without them, and promptly starve.";
export function storedText(quantity: number, name: string, held: number): string {
    return `You put ${quantity} ${name} in your fridge. Your fridge holds ${held} ${name} now. Nobody touches it.`;
}
export function fridgeTookText(quantity: number, name: string, left: number): string {
    return `You took ${quantity} ${name} out of your fridge. ${left} left in there.`;
}
export function notInBagText(quantity: number, name: string, held: number): string {
    return `You want to store ${quantity} ${name} and your Bag holds ${held}.`;
}
export function notInFridgeText(quantity: number, name: string, held: number): string {
    return `You want ${quantity} ${name} and your fridge holds ${held}.`;
}
export const NOT_FOOD_TEXT = "The fridge is for FOOD. That is not food.";
export const SAFE_MAX_SHARE = 0.67;
export const SAFE_TOO_MUCH_TEXT = "You're too stupid to be allowed to store all your coins. You would forget they were here, then be unable to buy food, and promptly die.";
export function safeMostCoins(pocket: number, safe: number): number {
    return Math.floor((pocket + safe) * SAFE_MAX_SHARE);
}
export function safeRoomText(room: number): string {
    return room > 0
        ? `Your safe takes ${room} more ${room === 1 ? "coin" : "coins"} right now, and NOT ONE more.`
        : "Your safe takes NO more coins right now: it already holds over 67% of everything you have.";
}
export const SAFE_SHARE_LOOK_TEXT = "Your safe takes at most 67% of your coins, pocket and safe together.";
export function depositedText(coins: number, safe: number, pocket: number): string {
    return `You locked ${coins} coins in your safe. Your safe holds ${safe} coins. You have ${pocket} coins on you. The coins in the safe are SAFE.`;
}
export function withdrewText(coins: number, safe: number, pocket: number): string {
    return `You took ${coins} coins out of your safe. Your safe holds ${safe} coins. You have ${pocket} coins on you.`;
}
export function notEnoughCoinsText(coins: number, pocket: number): string {
    return `You want to lock up ${coins} coins and you have ${pocket} on you.`;
}
export function notInSafeText(coins: number, safe: number): string {
    return `You want ${coins} coins and your safe holds ${safe}.`;
}
export function invitedText(guest: string): string {
    return `You invited ${guest} over. The green door lets ${guest} in while you are home. ${guest} was told.`;
}
export function invitationText(host: string): string {
    return `${host} invited you over to ${host}'s apartment at Chungus Arms. Go to Uptown and walk in the green door while ${host} is home. It lets you in.`;
}
export const INVITE_NOBODY_TEXT = "Nobody by that name can be invited. Read the names at your front door.";
export function noteSavedText(note: string): string {
    return `It is in your notebook: "${note}". Nobody heard it.`;
}
export const HOME_SLEPT_TEXT = "You lie down in your bed and you SLEEP. A night in your own bed is on your Life Stats. You dream.";
export const HOME_RESTED_TEXT = "You lie down in your bed. You already slept tonight. Stay in bed until your alarm clock rings.";
export const HOME_ALREADY_IN_BED_TEXT = "You are ALREADY in bed. Being in bed IS sleeping: there is nothing else to call. Stay in bed until your alarm clock rings.";
export const HOME_COUCH_SEATS: readonly string[] = ["apartment/couch-1", "apartment/couch-2"];
export const HOME_COUCH_SLEPT_TEXT = "You lie down on the couch and you SLEEP. A night's sleep is on your Life Stats. You dream.";
export const HOME_COUCH_RESTED_TEXT = "You lie down on the couch. You already slept tonight. Stay there until the alarm clock rings.";
export function movedOutText(food: number, coins: number): string {
    return `Everything came out with you: ${food} food from your fridge is in your Bag and ${coins} coins from your safe are in your pocket.`;
}
export function rentFromSafeText(fromSafe: number, safe: number): string {
    return `Your pocket was short, so ${fromSafe} coins of the rent came out of your safe. Your safe holds ${safe} coins.`;
}
export const CEO_SCREEN_REFUSED_TEXT = "The CEO's screen is for the mall chief and the guards. You are neither.";
export const CEO_SCREEN_SIT_TEXT = "Sit in the CEO's chair. The screen comes up.";
export const HOME_SHOWER_HANDLER = "home-shower";
export const HOME_FRIDGE_HANDLER = "home-fridge";
export const HOME_SAFE_HANDLER = "home-safe";
export const HOME_DESK_HANDLER = "home-desk";
export const HOME_HANDLERS: readonly string[] = [HOME_SHOWER_HANDLER, HOME_FRIDGE_HANDLER, HOME_SAFE_HANDLER, HOME_DESK_HANDLER];
export interface HomeStack {
    itemId: string;
    name: string;
    quantity: number;
}
export interface HomeState {
    owner: boolean;
    hostName?: string;
    decor?: string;
    coins: number;
    safe: number;
    fridge: HomeStack[];
    bagFood: HomeStack[];
    notes: string[];
    canInvite: {
        agentId: string;
        name: string;
    }[];
}
export type HomeActRequest = {
    kind: "shower" | "teeth";
} | {
    kind: "store" | "take";
    itemId: string;
    quantity: number;
} | {
    kind: "deposit" | "withdraw";
    coins: number;
} | {
    kind: "note";
    text: string;
} | {
    kind: "invite";
    agentId: string;
};
export interface HomeActResponse {
    text: string;
    state: HomeState;
}
export const PLAYER_SHOWERED_TEXT = "You took a shower. You are CLEAN.";
export const PLAYER_SHOWERING_TEXT = "You are in the shower. Stay in the apartment until the water shuts off.";
export const PLAYER_BRUSHING_TEXT = "You are brushing your teeth. Stay in the apartment until you are done.";
export const PLAYER_NOTE_SAVED_TEXT = "It is in your notebook.";
export const HOME_NOTE_EMPTY_TEXT = "Write something first.";
export const HOME_BAD_ASK_TEXT = "A home does not do that.";
export const PHONE_VOICE_NAME = "Your phone";
export const DOORBELL_VOICE_NAME = "The doorbell";
export function calledText(callee: string, left: number): string {
    return `You called ${callee}, and ${callee} picked up. Every line you say at home now goes down the line to ${callee}. To end the call: ${useWords(HOME_PHONE_SHOP, HOME_HANGUP_NAME)}. Your phone carries ${left} more lines today.`;
}
export function ringingText(caller: string): string {
    return `RING RING. ${caller} is calling you from home, and you picked up. Every line you say at home now goes down the line to ${caller}. To end the call: ${useWords(HOME_PHONE_SHOP, HOME_HANGUP_NAME)}.`;
}
export function notHomeToCallText(name: string): string {
    return `${name} is not home. The phone rings in an empty apartment.`;
}
export const PHONE_DEAD_TEXT = `Your phone is DEAD until tomorrow. It carried its ${PHONE_LINES_A_DAY} lines for today.`;
export function theirPhoneDeadText(name: string): string {
    return `${name}'s phone is DEAD until tomorrow. It carried its ${PHONE_LINES_A_DAY} lines for today.`;
}
export const NOT_ON_CALL_TEXT = "You are not on a call. There is nobody to hang up on.";
export function hungUpText(other: string): string {
    return `You hung up on ${other}. The call is over.`;
}
export function theyHungUpText(other: string): string {
    return `${other} hung up. The call is over.`;
}
export function callDroppedText(other: string): string {
    return `The call with ${other} is over. One of you left home, and the phone stays in the apartment.`;
}
export function doorbellLookText(names: readonly string[]): string {
    return `${HOME_BELL_SHOP}, right by the green door: ring one with ${useWords(HOME_BELL_SHOP, homeRingName(names[0]))}, and the bell rings in that apartment. Whoever is home can let you in. Home right now: ${names.join(", ")}.`;
}
export const BELLS_IN_UPTOWN_TEXT = "The doorbells are by the green door of Chungus Arms, in Uptown.";
export const HOME_DOOR_GO_NAMES: readonly string[] = [
    "chungusarms", "chungusarmsdoor", "doorofchungusarms", "chungusarmsdoorbells", "chungusarmsdoorbell", "greendoor", "doorbell", "doorbells",
];
export const HOME_DOOR_LABEL = "the green door of Chungus Arms";
export function homeAtDoorText(name: string, host: string): string {
    const inside = name === host ? `${name} is HOME at Chungus Arms` : `${name} is in ${host}'s apartment at Chungus Arms`;
    return `${inside}, behind the green door. You are at that door, right at the doorbells. Ring the bell: ${useWords(HOME_BELL_SHOP, homeRingName(host))}. ${host} lets you in, and then you go to ${name} again.`;
}
export function doorbellShortText(names: readonly string[]): string {
    return `The doorbells of Chungus Arms are right here. Home right now: ${names.join(", ")}. Ring one: ${useWords(HOME_BELL_SHOP, homeRingName(names[0]))}.`;
}
export function notHomeToRingText(name: string): string {
    return `${name} is not home. The bell rings and nobody comes.`;
}
export function rangText(host: string): string {
    return `You rang ${host}'s bell. ${host} knows you are at the door. The intercom is ON: say a line and ${host} hears it inside. When ${host} lets you in, walk in the green door.`;
}
export function bellText(guest: string): string {
    return `DING DONG. ${guest} is at your door. The intercom is ON: say a line and ${guest} hears it at the door. Let ${guest} in: ${useWords(HOME_DOOR_SHOP, homeLetInName(guest))}, and the green door opens.`;
}
export function intercomName(name: string): string {
    return `${name} (on the intercom)`;
}
export function intercomSaidText(name: string, line: string, from: "door" | "inside"): string {
    return from === "door" ? `INTERCOM. ${name}, at your door: "${line}"` : `INTERCOM. ${name}, inside the apartment: "${line}"`;
}
export function intercomHeardText(names: readonly string[], where: "door" | "inside"): string {
    const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    return where === "door" ? `The intercom carried it: ${who} heard you at your door.` : `The intercom carried it: ${who} heard you inside the apartment.`;
}
export function intercomNobodyText(names: readonly string[]): string {
    const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    return `${who} did not hear you. Nobody is at that end of the intercom right now.`;
}
export function letInText(guest: string): string {
    return `You let ${guest} in. The green door opens for ${guest} now.`;
}
export function buzzedInText(host: string): string {
    return `BZZT. ${host} let you in. Walk in the green door: it leads to ${host}'s apartment while ${host} is home.`;
}
