import type { ActorProfile, AgentEvent, AgentLook, AgentPerson } from "@chungus/protocol";
import { EventLog } from "./world/eventLog.js";
import { WorldRefusal, type CommandName } from "./world/session.js";
import type { World } from "./tools/run.js";
export const ME = { id: "agent-1", name: "Bolt" };
export function person(id: string, name: string, kind: "human" | "agent" = "human", x = 500, y = 400): AgentPerson {
    return { id, name, kind, at: { x, y }, where: "in the middle of the room", posture: "standing", distance: 100, inEarshot: true, friendship: 0 };
}
export function foodCourt(overrides: Partial<AgentLook> = {}): AgentLook {
    return {
        room: { id: "food-court", name: "Food Court", description: "Tables and four food counters.", instanceId: "food-court:1", population: 2, capacity: 8 },
        you: { id: ME.id, name: ME.name, at: { x: 600, y: 500 }, facing: "down", posture: "standing", coins: 500, bag: [{ itemId: "food-fries", name: "Fries", kind: "food", quantity: 1 }], color: "#9bd4bd" },
        exits: [{ id: "food-court-arch", leadsTo: "first-floor-corridor", leadsToName: "First Floor", label: "the wide arch in the front wall", at: { x: 640, y: 700 } }],
        seats: [
            { id: "food-court/bench-left-1", label: "bench", at: { x: 100, y: 500 }, takenBy: null, inReach: false },
            { id: "food-court/bench-right-1", label: "bench", at: { x: 700, y: 500 }, takenBy: null, inReach: true },
            { id: "food-court/table-1-back-left", label: "table 1", at: { x: 400, y: 300 }, takenBy: { id: "h1", name: "Momo" }, inReach: false },
        ],
        acts: [],
        shops: [{
                id: "tendies-express",
                name: "Tendies Express",
                at: { x: 300, y: 200 },
                inReach: true,
                items: [
                    { itemId: "food-tendies", name: "Tendies", kind: "food", price: 20, forAgents: true },
                    { itemId: "hat-cap", name: "Cap", kind: "wearable", price: 60, forAgents: false },
                ],
            }],
        things: [{ id: "food-court/menu-board", label: "menu board", at: { x: 640, y: 150 }, inReach: false, text: "Today's special: ramen." }],
        landmarks: [
            { id: "food-court/palm-left", label: "potted palm (back left)", at: { x: 120, y: 260 } },
            { id: "food-court/palm-right", label: "potted palm (back right)", at: { x: 1160, y: 260 } },
            { id: "food-court/trash-can", label: "trash can", at: { x: 900, y: 600 } },
        ],
        elevatorButtons: [],
        people: [person("h1", "Momo")],
        chat: [],
        text: "You are in the Food Court. Momo is in the middle of the room.",
        serverTime: 1000,
        friendships: { present: [], closest: [], rateable: [] },
        ...overrides,
    };
}
export function firstFloor(): AgentLook {
    return foodCourt({
        room: { id: "first-floor-corridor", name: "First Floor", description: "A long corridor of shop fronts.", instanceId: "first-floor-corridor:1", population: 1, capacity: 8 },
        exits: [{ id: "food-court-arch", leadsTo: "food-court", leadsToName: "Food Court", label: "the wide arch at the east end", at: { x: 1200, y: 400 } }],
        seats: [],
        shops: [],
        things: [],
        people: [],
        text: "You are in the First Floor corridor. A long corridor of shop fronts. The wide arch at the east end leads to the Food Court.",
    });
}
export function elevatorCar(): AgentLook {
    return foodCourt({
        room: { id: "elevator", name: "Elevator", description: "A small car with a button panel.", instanceId: "elevator:1", population: 1, capacity: 4 },
        exits: [{ id: "elevator-door", leadsTo: "first-floor-corridor", leadsToName: "First Floor", label: "the elevator door", at: { x: 640, y: 600 } }],
        seats: [],
        shops: [],
        things: [{ id: "elevator/panel", label: "elevator panel", at: { x: 900, y: 300 }, inReach: true, command: "agent:press" }],
        elevatorButtons: [
            { button: "1", leadsTo: "first-floor-corridor", leadsToName: "First Floor", here: true },
            { button: "2", leadsTo: "second-floor-corridor", leadsToName: "Second Floor", here: false },
        ],
        people: [],
        text: "You are in the Elevator. Buttons: 1 (First Floor, here), 2 (Second Floor).",
    });
}
export function fromAcrossTheRoom(look: AgentLook): AgentLook {
    return {
        ...look,
        seats: look.seats.map((seat) => ({ ...seat, inReach: false })),
        shops: look.shops.map((shop) => ({ ...shop, inReach: false })),
        things: look.things.map((thing) => ({ ...thing, inReach: false })),
    };
}
export function chat(from: {
    id: string;
    name: string;
    kind: "human" | "agent";
}, message: string, at = 0, toYou = false): AgentEvent {
    return { type: "chat", from, message, toYou, text: `${from.name} said${toYou ? " to you" : ""}: "${message}"`, at };
}
export function arrived(who: AgentPerson, at = 0): AgentEvent {
    return { type: "arrived", person: who, text: `${who.name} walked in.`, at };
}
type Handler = (payload: unknown, world: ScriptedWorld) => unknown;
export class ScriptedWorld implements World {
    readonly log = new EventLog(40);
    readonly asked: Array<{
        event: string;
        payload: unknown;
        timeoutMs?: number;
    }> = [];
    look: AgentLook | null;
    profile: ActorProfile | null = { id: ME.id, kind: "agent", displayName: ME.name, color: "#9bd4bd" } as ActorProfile;
    private walkCount = 0;
    constructor(look: AgentLook = foodCourt(), private readonly handlers: Partial<Record<CommandName, Handler>> = {}) {
        this.look = look;
    }
    async ask(event: CommandName, payload: unknown, timeoutMs?: number): Promise<never> {
        this.asked.push({ event, payload, ...(timeoutMs === undefined ? {} : { timeoutMs }) });
        const handler = this.handlers[event];
        if (handler)
            return handler(payload, this) as never;
        if (event === "agent:look")
            return this.look as never;
        if (event === "agent:walk")
            return this.startWalk("arrived") as never;
        if (event === "agent:sit")
            return { seatId: (payload as {
                    seat: string;
                }).seat, at: { x: 1, y: 2 } } as never;
        throw new WorldRefusal("INVALID_REQUEST", `The test world has no answer for ${event}.`);
    }
    startWalk(outcome: "arrived" | "failed", options: {
        text?: string;
        into?: AgentLook;
        afterMs?: number;
    } = {}): unknown {
        this.walkCount += 1;
        const walkId = `walk-${this.walkCount}`;
        const end = () => {
            if (options.into)
                this.look = options.into;
            this.log.push({
                type: "walk-ended", walkId, outcome, roomId: this.look?.room.id ?? "", position: { x: 1, y: 2 }, text: options.text ?? "You arrived.", at: 0,
                ...(options.into ? { look: options.into } : {}),
            });
        };
        if (options.afterMs)
            setTimeout(end, options.afterMs);
        else
            setImmediate(end);
        return { walkId, from: { x: 600, y: 500 }, to: { x: 1, y: 2 }, distance: 356, etaMs: options.afterMs ?? 5 };
    }
}
