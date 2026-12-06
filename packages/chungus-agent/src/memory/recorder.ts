import { PRISON_ROOM, sealed, type AgentEvent, type AgentLook } from "@chungus/protocol";
import { mallDate } from "../mallClock.js";
import { mentionsName } from "../runner/triggers.js";
import { arrestedRecordText, courtRecordText, releasedRecordText, withoutLook } from "../world/prison.js";
import { asTradeEvent, tradeRecordLine, type TradeRecordLine } from "../trade/trade.js";
import { ringRecordLine } from "../ring/ring.js";
import { isoLocal, type RecordEvent, type RecordKind, type RecordStore, type Who } from "./record.js";
export type Deed = {
    kind: "bought";
    item: string;
    shop: string;
    price: number;
} | {
    kind: "used";
    item: string;
    food: boolean;
} | {
    kind: "claw";
    prize: {
        name: string;
        rarity: string;
    } | null;
    price: number;
} | {
    kind: "bank";
    paid: number;
} | {
    kind: "bet";
    text: string;
    won: boolean;
} | {
    kind: "sat";
    seat: string;
} | {
    kind: "stood";
} | {
    kind: "renamed";
    name?: string;
    color?: string;
} | {
    kind: "appealed";
    grounds: string;
} | {
    kind: "dealt";
    line: TradeRecordLine;
} | {
    kind: "ring";
    text: string;
    gym?: boolean;
    with?: Who;
};
const NEAR_MAX = 8;
function article(noun: string): string {
    return /^[aeiou]/i.test(noun) ? "an" : "a";
}
export class Recorder {
    private me: {
        id: string;
        name: string;
    } | null = null;
    private roomId = "";
    private room = "";
    private present = new Map<string, Who>();
    private seats = new Map<string, string>();
    private takenAway = new Set<string>();
    constructor(private readonly store: RecordStore, private readonly clock: () => Date = mallDate) { }
    get roomName(): string {
        return this.room;
    }
    get others(): Who[] {
        return [...this.present.values()];
    }
    private near(): Who[] | undefined {
        const list = this.others.slice(0, NEAR_MAX);
        return list.length > 0 ? list : undefined;
    }
    private write(kind: RecordKind, text: string, more: Partial<RecordEvent> = {}): void {
        this.store.append({ at: isoLocal(this.clock()), room: this.room, kind, text, ...more });
    }
    private takeLook(look: AgentLook): void {
        this.roomId = look.room.id;
        this.room = look.room.name;
        this.present = new Map(look.people.map((person) => [person.id, { id: person.id, name: person.name, kind: person.kind }]));
        this.seats = new Map(look.seats.map((seat) => [seat.id, seat.label]));
        this.takenAway.clear();
    }
    private seatName(seatId: string): string {
        return this.seats.get(seatId) ?? seatId.slice(seatId.lastIndexOf("/") + 1).replace(/-/g, " ");
    }
    cameIn(me: {
        id: string;
        name: string;
    }, look: AgentLook): void {
        this.me = me;
        this.takeLook(look);
        this.write("came-in", `You came to the mall and started out in ${this.room}.`, { near: this.near() });
    }
    wentOut(): void {
        this.write("went-out", "You left the mall for now.");
    }
    rename(name: string): void {
        if (this.me)
            this.me = { ...this.me, name };
    }
    sawLook(look: AgentLook): void {
        const from = this.room;
        const changed = this.roomId !== "" && look.room.id !== this.roomId;
        this.takeLook(look);
        if (changed)
            this.write("entered", `You came into ${this.room}${from ? ` from ${from}` : ""}.`, { near: this.near() });
    }
    onEvent(event: AgentEvent): void {
        const me = this.me;
        if (!me)
            return;
        const trade = asTradeEvent(event);
        if (trade) {
            this.dealt(tradeRecordLine(trade));
            return;
        }
        switch (event.type) {
            case "chat": {
                const to: Who | undefined = event.to ? { id: event.to.id, name: event.to.name, kind: event.to.kind } : undefined;
                if (event.from.id === me.id) {
                    this.write("said", `You said${to ? ` to ${to.name}` : ""}: "${event.message}"`, { ...(to ? { to } : {}), near: this.near() });
                    return;
                }
                const from: Who = { id: event.from.id, name: event.from.name, kind: event.from.kind };
                this.present.set(from.id as string, from);
                const toMe = event.toYou === true || to?.id === me.id || mentionsName(event.message, me.name);
                const said = toMe ? "said to you" : to ? `said to ${to.name}` : "said";
                this.write("heard", sealed(event.from, `${from.name} ${said}: "${event.message}"`), { who: [from], ...(toMe ? { toMe: true } : to ? { to } : {}) });
                return;
            }
            case "notice":
                if (!event.message.startsWith(`${me.name} `))
                    this.write("saw", event.message);
                return;
            case "arrived": {
                if (event.person.id === me.id)
                    return;
                const who: Who = { id: event.person.id, name: event.person.name, kind: event.person.kind };
                this.present.set(event.person.id, who);
                this.write("saw", `${who.name} came in.`, { who: [who] });
                return;
            }
            case "left": {
                if (event.person.id === me.id)
                    return;
                this.present.delete(event.person.id);
                if (this.takenAway.delete(event.person.id))
                    return;
                this.write("saw", `${event.person.name} left.`, { who: [{ ...event.person }] });
                return;
            }
            case "sat":
                if (event.person.id !== me.id)
                    this.write("saw", `${event.person.name} sat down on the ${this.seatName(event.seatId)}.`, { who: [{ ...event.person }] });
                return;
            case "stood":
                if (event.person.id !== me.id)
                    this.write("saw", `${event.person.name} got up.`, { who: [{ ...event.person }] });
                return;
            case "squeezed":
                this.write("squeezed", `${event.by.name} sat down on the ${this.seatName(event.seatId)} you were sitting on and squeezed you into the corner of it.`, { who: [{ ...event.by }] });
                return;
            case "unsqueezed":
                this.write("unsqueezed", `${event.by.name} got off the ${this.seatName(event.seatId)}, and you had it to yourself again.`, { who: [{ ...event.by }] });
                return;
            case "kicked":
                if (event.you || event.person.id === me.id) {
                    this.write("kicked", event.text?.trim() ? `${event.text.trim()} You ended up on the floor.` : `${event.by.name} kicked you off the ${this.seatName(event.seatId)} and took it. You ended up standing on the floor.`, { who: [{ ...event.by }] });
                }
                else {
                    this.write("saw", `${event.by.name} kicked ${event.person.name} off the ${this.seatName(event.seatId)}.`, { who: [{ ...event.by }, { ...event.person }] });
                }
                return;
            case "zapped":
                return;
            case "arrested":
                if (event.you || event.person.id === me.id) {
                    this.write("arrested", sealed(event.by, arrestedRecordText({ ...event, you: true })), { who: [{ ...event.by }] });
                    if (event.look)
                        this.takeLook(event.look);
                }
                else {
                    if (this.roomId !== PRISON_ROOM) {
                        this.present.delete(event.person.id);
                        this.takenAway.add(event.person.id);
                    }
                    this.write("saw", sealed(event.by, arrestedRecordText(event)), { who: [{ ...event.by }, { ...event.person }] });
                }
                return;
            case "released": {
                const by = event.early && event.by ? [{ ...event.by }] : [];
                if (event.you || event.person.id === me.id) {
                    this.write("released", sealed(by[0] ?? {}, releasedRecordText({ ...event, you: true })), by.length > 0 ? { who: by } : {});
                }
                else {
                    this.write("saw", sealed(by[0] ?? {}, releasedRecordText(event)), { who: [...by, { ...event.person }] });
                }
                return;
            }
            case "court":
                if (event.you || event.person.id === me.id) {
                    this.write("court", courtRecordText(event));
                    if (event.look)
                        this.takeLook(event.look);
                }
                else {
                    this.write("saw", event.text, { who: [{ ...event.person }] });
                }
                return;
            case "storage":
                this.write("storage", event.text, event.by ? { who: [{ ...event.by }] } : undefined);
                if (event.look)
                    this.takeLook(event.look);
                return;
            case "caught":
                this.write("saw", withoutLook(event), { who: [{ ...event.by }] });
                if (event.look)
                    this.takeLook(event.look);
                return;
            case "visiting":
                this.write("saw", withoutLook(event));
                if (event.look)
                    this.takeLook(event.look);
                return;
            case "walk-ended":
                if (event.look)
                    this.sawLook(event.look);
                return;
            case "boxing":
            case "gym": {
                const line = ringRecordLine(event, me.id);
                if (line)
                    this.write(line.kind, line.text, line.who ? { who: line.who.map((who) => ({ ...who })) } : undefined);
                return;
            }
            default:
        }
    }
    did(deed: Deed): void {
        const near = this.near();
        switch (deed.kind) {
            case "bought":
                this.write("bought", `You bought ${article(deed.item)} ${deed.item} at ${deed.shop} for ${deed.price} coins.`, { item: deed.item, near });
                return;
            case "used":
                this.write("used", deed.food ? `You had your ${deed.item}: you ate or drank it, all of it.` : `You used your ${deed.item}.`, { item: deed.item, near });
                return;
            case "claw":
                if (deed.prize) {
                    this.write("won", `You played the claw machine for ${deed.price} chunglets and won ${article(deed.prize.name)} ${deed.prize.name} (${deed.prize.rarity}).`, { item: deed.prize.name, near });
                }
                else {
                    this.write("missed", `You played the claw machine for ${deed.price} chunglets and the claw came up empty.`, { near });
                }
                return;
            case "bet":
                this.write(deed.won ? "won" : "missed", deed.text, { near });
                return;
            case "bank":
                this.write("bank", `The bank teller gave you ${deed.paid} coins.`, { near });
                return;
            case "sat":
                this.write("sat", `You sat down on the ${deed.seat}.`, { near });
                return;
            case "stood":
                this.write("stood", "You got up from your seat.", { near });
                return;
            case "renamed": {
                const parts = [deed.name ? `your name to ${deed.name}` : "", deed.color ? `your color to ${deed.color}` : ""].filter(Boolean);
                if (deed.name)
                    this.rename(deed.name);
                this.write("renamed", `You changed ${parts.join(" and ")}.`, { near });
                return;
            }
            case "dealt":
                this.dealt(deed.line);
                return;
            case "appealed":
                this.write("appealed", `You appealed your sentence to the mall court: "${deed.grounds}"`);
                return;
            case "ring":
                this.write(deed.gym ? "gym" : "boxing", deed.text, { ...(deed.with ? { who: [{ ...deed.with }] } : {}), near });
                return;
            default:
        }
    }
    private dealt(line: TradeRecordLine): void {
        const known = line.with ? this.others.find((who) => who.name === line.with) : undefined;
        const who = line.with ? [known ?? { name: line.with }] : undefined;
        const kind: RecordKind = line.kind === "dealt" ? "dealt" : line.kind === "saw" ? "saw" : "offer";
        this.write(kind, line.text, { ...(who ? { who } : {}), near: this.near() });
    }
}
