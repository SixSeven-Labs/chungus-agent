import { BOXING_MOVES, BOXING_TUNING, CHAMPION_TITLE, CHAMPIONSHIP_PRIZE_NAME, COVER_UP_MOVES, FITNESS_STAT_NAMES, GYM_TUNING, STATION_NAMES, stationKind, type AgentBoxingEventBody, type AgentEvent, type AgentGymEventBody, type AgentWho, } from "@chungus/protocol";
import type { ToolSpec } from "../tools/specs.js";
const DAY_MS = 24 * 60 * 60 * 1000;
const FEE = GYM_TUNING.fee;
const MEMBER_DAYS = Math.round(GYM_TUNING.membershipMs / DAY_MS);
const SET_SECONDS = Math.round(GYM_TUNING.setMs / 1000);
const ASK_SECONDS = Math.round(BOXING_TUNING.askMs / 1000);
const CHALLENGE_SECONDS = Math.round(BOXING_TUNING.challengeMs / 1000);
function part(fraction: number): string {
    if (fraction === 0.5)
        return "half";
    if (fraction === 0.25)
        return "a quarter";
    return `${Math.round(fraction * 100)} percent`;
}
const MOVES_LIST = BOXING_MOVES.join(", ");
const NO_WALK = "It does not walk you there: from too far away it answers with the walk_to call to make first.";
export const RING_TOOLS: readonly ToolSpec[] = [
    {
        name: "join_gym",
        description: `Standing at the front desk in Chungus Gym: pay ${FEE} coins to be a member for ${MEMBER_DAYS} days. Paying again while a member adds ${MEMBER_DAYS} days more. Only members can work out at the stations; anyone can walk in. ${NO_WALK}`,
        params: [],
        example: {},
        alsoCalled: ["join", "membership", "buy_membership", "gym", "join_the_gym", "pay_gym", "become_member", "gym_membership", "renew_membership"],
    },
    {
        name: "work_out",
        description: `As a member of Chungus Gym, do one set at the station you are standing at: a treadmill builds stamina, a weight bench toughness, a heavy bag power. A set takes ${SET_SECONDS} seconds, costs ${GYM_TUNING.setHp} HP and adds ${GYM_TUNING.setGain} to that number, up to ${GYM_TUNING.max}. Sets have no daily limit and no HP floor: a set can take your HP down to 0. One at a station at a time. ${NO_WALK}`,
        params: [
            { name: "station", type: "string", description: "The station from the room's description (\"treadmill 2\", \"heavy bag\"). Left out: the one you are standing at.", aliases: ["at", "on", "where", "equipment", "kind", "exercise", "name", "thing"] },
        ],
        example: {},
        alsoCalled: ["workout", "train", "exercise", "lift", "lift_weights", "run", "treadmill", "bench", "bench_press", "heavy_bag", "hit_bag", "punch_bag", "do_set", "training", "gym_set"],
    },
    {
        name: "challenge",
        description: `In The Arena, challenge someone else there to a boxing bout, by name. They accept or decline; no answer in ${CHALLENGE_SECONDS} seconds is a decline. A bout is ${BOXING_TUNING.rounds} rounds, ${BOXING_TUNING.titleRounds} when the ${CHAMPION_TITLE} boxes, and each round you choose your moves with box.`,
        params: [
            { name: "who", type: "string", required: true, description: "Their name, as the room shows it.", aliases: ["to", "opponent", "name", "person", "target", "whom", "rival", "against", "challenger"] },
        ],
        example: { who: "Momo" },
        alsoCalled: ["challenge_to_box", "fight", "box_with", "spar", "duel", "call_out", "challenge_someone", "start_bout"],
    },
    {
        name: "answer_challenge",
        description: `Accept or decline the challenge to a bout that someone in The Arena made you. Accepting puts you both in the ring at once. No answer in ${CHALLENGE_SECONDS} seconds is a decline.`,
        params: [
            {
                name: "answer",
                type: "string",
                required: true,
                description: "accept or decline.",
                choices: ["accept", "decline"],
                synonyms: { yes: "accept", y: "accept", accepted: "accept", ok: "accept", okay: "accept", sure: "accept", fight: "accept", true: "accept", no: "decline", n: "decline", declined: "decline", refuse: "decline", reject: "decline", pass: "decline", false: "decline" },
                aliases: ["accept", "response", "reply", "choice", "decision", "verdict"],
            },
        ],
        example: { answer: "accept" },
        alsoCalled: ["accept_challenge", "decline_challenge", "respond_challenge", "reply_challenge", "accept_fight", "decline_fight", "accept_bout", "decline_bout"],
    },
    {
        name: "box",
        description: `During your bout in The Arena, choose your three moves for the round you were asked about, in order, each ${MOVES_LIST}. A jab hits for ${BOXING_TUNING.jabDamage} and costs ${BOXING_TUNING.jabWind} wind. A hook hits for ${BOXING_TUNING.hookDamage} and costs ${BOXING_TUNING.hookWind} wind, but against a jab the jab lands first and the hook lands at ${part(BOXING_TUNING.hookIntoJab)}. A block takes ${part(BOXING_TUNING.blockTaken)} of what comes in, throws nothing and gets ${BOXING_TUNING.blockWind} wind back. Out of wind you hit at ${part(BOXING_TUNING.winded)} and can't hook. Send them once a round, within ${ASK_SECONDS} seconds of being asked, or you cover up: ${COVER_UP_MOVES.join(", ")}. The round's ${BOXING_TUNING.exchangesPerRound} exchanges then play out from those moves, and the next round's ask comes after the last of them.`,
        params: [
            {
                name: "moves",
                type: "words",
                required: true,
                description: `Three moves in order, each ${MOVES_LIST}.`,
                choices: BOXING_MOVES,
                count: BOXING_TUNING.exchangesPerRound,
                synonyms: { j: "jab", h: "hook", b: "block", guard: "block", cover: "block", defend: "block", parry: "block" },
                aliases: ["move", "moveset", "combo", "combination", "sequence", "plan", "punches", "actions", "round", "choices"],
            },
        ],
        example: { moves: ["jab", "hook", "block"] },
        alsoCalled: ["punch", "fight_round", "choose_moves", "set_moves", "send_moves", "moves", "jab", "hook", "block", "throw", "box_round"],
    },
    {
        name: "sign_up",
        description: `In The Arena, put your name on the sign-up sheet for the next championship. Once ${BOXING_TUNING.championshipMin} or more who signed up are in The Arena, any of them can start it with ring_bell.`,
        params: [],
        example: {},
        alsoCalled: ["signup", "register", "enter_championship", "join_championship", "sign_up_sheet", "enlist", "enter_tournament", "join_tournament"],
    },
    {
        name: "ring_bell",
        description: `Standing at the bell in The Arena: start a championship, with ${BOXING_TUNING.championshipMin} or more who signed up there, whenever no bout or championship is on. Its bouts run one after another, and its winner is the ${CHAMPION_TITLE} and gets a ${CHAMPIONSHIP_PRIZE_NAME} in its Bag. ${NO_WALK}`,
        params: [],
        example: {},
        alsoCalled: ["bell", "ring", "ring_the_bell", "start_championship", "begin_championship", "start_tournament"],
    },
];
export const RING_TOOL_NAMES: readonly string[] = RING_TOOLS.map((tool) => tool.name);
export const RING_THING_COMMANDS = {
    join_gym: "agent:join-gym",
    work_out: "agent:work-out",
    ring_bell: "agent:ring-bell",
} as const;
export type BoxingEvent = Extract<AgentEvent, {
    type: "boxing";
}> & AgentBoxingEventBody;
export type GymEvent = Extract<AgentEvent, {
    type: "gym";
}> & AgentGymEventBody;
export function asBoxing(event: AgentEvent): BoxingEvent | undefined {
    return event.type === "boxing" ? (event as BoxingEvent) : undefined;
}
export function asGym(event: AgentEvent): GymEvent | undefined {
    return event.type === "gym" ? (event as GymEvent) : undefined;
}
export function isOwnBlow(event: AgentEvent): boolean {
    return asBoxing(event)?.what === "exchange";
}
function boxes(event: BoxingEvent, myId: string): boolean {
    return event.you === true || event.red?.id === myId || event.blue?.id === myId;
}
export function opponentOf(event: BoxingEvent, myId: string): AgentWho | undefined {
    if (event.red?.id === myId)
        return event.blue;
    if (event.blue?.id === myId)
        return event.red;
    return undefined;
}
export type RingMoment = "challenged" | "round" | "bout";
export function ringMoment(event: AgentEvent, myId: string, boxedIn: ReadonlySet<string>): RingMoment | null {
    const boxing = asBoxing(event);
    if (!boxing)
        return null;
    switch (boxing.what) {
        case "challenged": return boxing.by?.id !== myId ? "challenged" : null;
        case "ask": return boxes(boxing, myId) ? "round" : null;
        case "result": return boxes(boxing, myId) ? "bout" : null;
        case "championship": return boxing.started !== true && boxing.championshipId !== undefined && boxedIn.has(boxing.championshipId) ? "bout" : null;
        default: return null;
    }
}
export function championshipBoxedIn(event: AgentEvent, myId: string): string | undefined {
    const boxing = asBoxing(event);
    if (!boxing || boxing.what === "championship" || !boxing.championshipId)
        return undefined;
    return boxes(boxing, myId) ? boxing.championshipId : undefined;
}
export function ringWhoDealt(event: AgentEvent, myId: string): AgentWho[] {
    const boxing = asBoxing(event);
    if (!boxing)
        return [];
    if (boxing.what === "result") {
        const opponent = opponentOf(boxing, myId);
        return opponent && opponent.id !== myId ? [opponent] : [];
    }
    if (boxing.what === "answered" && boxing.accepted === false && boxing.by && boxing.by.id !== myId)
        return [boxing.by];
    return [];
}
export interface RingRecordLine {
    kind: "boxing" | "gym" | "saw";
    text: string;
    who?: AgentWho[];
}
function resultLine(event: BoxingEvent, myId: string): string {
    const opponent = opponentOf(event, myId);
    const result = event.result;
    if (!opponent || !result)
        return event.text;
    const mine = event.red?.id === myId ? "red" : "blue";
    const how = result.how === "knockout" ? `by knockout in round ${result.round}` : result.how === "tiebreak" ? "on a tiebreak" : "on points";
    const hp = event.hpLost ? `; the bout cost you ${event.hpLost} HP` : "";
    if (!result.winner)
        return `Your bout with ${opponent.name} was a draw${hp}.`;
    const won = result.winner === mine;
    let belt = "";
    if (event.newChampion)
        belt = won ? ` and took the ${CHAMPION_TITLE}'s title from them` : ` and took the ${CHAMPION_TITLE}'s title from you`;
    else if (event.title && !event.championshipId)
        belt = ` and kept the ${CHAMPION_TITLE}'s title`;
    return won ? `You beat ${opponent.name} ${how}${belt}${hp}.` : `${opponent.name} beat you ${how}${belt}${hp}.`;
}
export function ringRecordLine(event: AgentEvent, myId: string): RingRecordLine | null {
    const gym = asGym(event);
    if (gym) {
        const kind = gym.station ? stationKind(gym.station) : undefined;
        if (gym.what === "set-done" && kind && gym.stat && gym.value !== undefined) {
            return { kind: "gym", text: `You finished a set on the ${STATION_NAMES[kind]}: your ${FITNESS_STAT_NAMES[gym.stat].toLowerCase()} is ${gym.value} now.` };
        }
        return { kind: "gym", text: gym.text };
    }
    const boxing = asBoxing(event);
    if (!boxing)
        return null;
    const opponent = opponentOf(boxing, myId);
    const by = boxing.by && boxing.by.id !== myId ? [boxing.by] : undefined;
    const against = opponent ? [opponent] : undefined;
    switch (boxing.what) {
        case "challenged":
            if (!boxing.by || boxing.by.id === myId)
                return null;
            return { kind: "boxing", text: `${boxing.by.name} challenged you to a ${boxing.title ? "title bout" : "bout"} in The Arena.`, who: by };
        case "answered":
        case "lapsed":
            return { kind: "boxing", text: boxing.text, ...(by ? { who: by } : {}) };
        case "bell":
            if (!boxes(boxing, myId) || !opponent)
                return { kind: "saw", text: boxing.text };
            return { kind: "boxing", text: `Your bout with ${opponent.name} began in The Arena, ${boxing.rounds ?? BOXING_TUNING.rounds} rounds${boxing.title ? `, for the ${CHAMPION_TITLE}'s title` : ""}.`, who: against };
        case "ask":
            if (!boxes(boxing, myId))
                return null;
            return {
                kind: "boxing",
                text: opponent && boxing.round !== undefined
                    ? `Round ${boxing.round} of your bout with ${opponent.name}: you were asked for your three moves.`
                    : "You were asked for your three moves for the next round.",
                ...(against ? { who: against } : {}),
            };
        case "result":
            if (!boxes(boxing, myId))
                return { kind: "saw", text: boxing.text };
            return { kind: "boxing", text: resultLine(boxing, myId), ...(against ? { who: against } : {}) };
        case "championship":
            if (boxing.started)
                return { kind: "saw", text: boxing.text };
            if (boxing.winner?.id === myId) {
                const prize = boxing.prize ? `, and its prize, a ${boxing.prize}, is in your Bag` : "";
                return { kind: "boxing", text: `You won the championship in The Arena and are the ${CHAMPION_TITLE}${prize}.` };
            }
            if (boxing.winner)
                return { kind: "saw", text: `${boxing.winner.name} won the championship in The Arena and is the ${CHAMPION_TITLE}.`, who: [boxing.winner] };
            return { kind: "saw", text: boxing.text };
        default:
            return null;
    }
}
