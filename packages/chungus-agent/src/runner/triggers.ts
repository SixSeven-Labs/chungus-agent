import { type AgentEvent, COMA_LAST_MOMENT_MS } from "@chungus/protocol";
import { AGENT_ONLY_TURNS_IN_A_ROW, ARRIVAL_REPEAT_MS, ARRIVAL_SETTLE_MS, MAX_TURNS_PER_HOUR, NAMED_TURN_COOLDOWN_MS, PERSON_RESERVE_TURNS, QUIET_TURN_ALONE_MS, QUIET_TURN_SEATED_MS, QUIET_TURN_WITH_COMPANY_MS, TURN_COOLDOWN_MS, } from "../tuning.js";
import { isMyCourtEvent, isMyJailEvent, isVisitingCall } from "../world/prison.js";
import { asTradeEvent, startsMoment } from "../trade/trade.js";
import { championshipBoxedIn, ringMoment } from "../ring/ring.js";
import { DEFAULT_SLEEP_TUNING, isRemHeartbeat, type SleepTuning } from "./sleep.js";
export type TurnReason = "named" | "seat" | "zapped" | "arrested" | "released" | "court" | "visiting" | "storage" | "caught" | "deal" | "challenged" | "round" | "bout" | "spoken" | "arrival" | "quiet" | "alarm" | "heartbeat" | "rem" | "notebook";
const STARTS_A_MOMENT_ASLEEP: ReadonlySet<TurnReason> = new Set<TurnReason>(["round", "bout", "court"]);
export interface TurnDecision {
    at: number;
    reason: TurnReason;
}
export const RESTING_SLEEPS_THROUGH: ReadonlySet<TurnReason> = new Set<TurnReason>(["arrival"]);
export interface TriggerTuning {
    quietWithCompanyMs: number;
    quietAloneMs: number;
    quietSeatedMs: number;
    cooldownMs: number;
    namedCooldownMs: number;
    arrivalSettleMs: number;
    arrivalRepeatMs: number;
    agentOnlyTurnsInARow: number;
    maxTurnsPerHour: number;
    personReserveTurns: number;
    sleep?: SleepTuning;
}
export const DEFAULT_TRIGGER_TUNING: TriggerTuning = {
    quietWithCompanyMs: QUIET_TURN_WITH_COMPANY_MS,
    quietAloneMs: QUIET_TURN_ALONE_MS,
    quietSeatedMs: QUIET_TURN_SEATED_MS,
    cooldownMs: TURN_COOLDOWN_MS,
    namedCooldownMs: NAMED_TURN_COOLDOWN_MS,
    arrivalSettleMs: ARRIVAL_SETTLE_MS,
    arrivalRepeatMs: ARRIVAL_REPEAT_MS,
    agentOnlyTurnsInARow: AGENT_ONLY_TURNS_IN_A_ROW,
    maxTurnsPerHour: MAX_TURNS_PER_HOUR,
    personReserveTurns: PERSON_RESERVE_TURNS,
};
const HOUR_MS = 60 * 60000;
function escapeForPattern(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export function mentionsName(text: string, name: string): boolean {
    const whole = name.trim();
    if (!whole)
        return false;
    const first = whole.split(/\s+/)[0] ?? whole;
    const names = first.length >= 3 && first !== whole ? [whole, first] : [whole];
    return names.some((each) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeForPattern(each)}($|[^\\p{L}\\p{N}])`, "iu").test(text));
}
interface Pending {
    seq: number;
    agentOnly: boolean;
    notBefore: number;
}
export class TurnScheduler {
    private named: Pending | null = null;
    private spoken: Pending | null = null;
    private arrival: Pending | null = null;
    private seat: Pending | null = null;
    private zap: Pending | null = null;
    private arrested: Pending | null = null;
    private released: Pending | null = null;
    private court: Pending | null = null;
    private visiting: Pending | null = null;
    private deal: Pending | null = null;
    private running = false;
    private lastTurnEndedAt: number;
    private lastActivityAt: number;
    private agentOnlyStreak = 0;
    private turnStarts: number[] = [];
    private arrivalsSeen = new Map<string, number>();
    private seated = false;
    private inCourt = false;
    private budgetTold = false;
    private hibernating = false;
    private storage: Pending | null = null;
    private caught: Pending | null = null;
    private inBall = false;
    private challenged: Pending | null = null;
    private bout: Pending | null = null;
    private round: Pending | null = null;
    private readonly boxedIn = new Set<string>();
    private sleepSince: number | null = null;
    private heartbeats = 0;
    private remAt: number[] = [];
    private dreamOwed = false;
    private dreaming = false;
    private coma = false;
    private flatlineSeq: number | null = null;
    private flatlineSeen = false;
    private flatlineAt = 0;
    constructor(private me: {
        id: string;
        name: string;
    }, startedAt: number, private readonly tuning: TriggerTuning = DEFAULT_TRIGGER_TUNING) {
        const first = startedAt + Math.max(0, Number(process.env.CHUNGUS_FIRST_TURN_SECONDS) || 0) * 1000;
        this.lastTurnEndedAt = first - Math.max(tuning.quietAloneMs, tuning.quietWithCompanyMs);
        this.lastActivityAt = this.lastTurnEndedAt;
        this.firstTurnAt = first;
    }
    private firstTurnAt: number | null;
    rename(name: string): void {
        this.me = { ...this.me, name };
    }
    setSeated(seated: boolean): void {
        this.seated = seated;
    }
    get isSeated(): boolean {
        return this.seated;
    }
    setHibernating(hibernating: boolean): void {
        if (hibernating && !this.hibernating)
            this.fallAsleep();
        this.hibernating = hibernating;
    }
    setInBall(inBall: boolean): void {
        if (inBall && !this.hibernating)
            this.fallAsleep();
        if (!inBall && this.inBall)
            this.hibernating = false;
        this.inBall = inBall;
    }
    get isHibernating(): boolean {
        return this.hibernating;
    }
    setMallAsleep(asleep: boolean, since: number, now: number, forced = false): void {
        if (asleep) {
            if (!forced && this.sleepSince !== null && Math.abs(this.sleepSince - since) < 5000)
                return;
            this.dreamOwed = forced;
            this.sleepSince = since;
            this.heartbeats = 0;
            this.firstTurnAt = null;
            this.named = this.named?.agentOnly ? null : this.named;
            this.spoken = this.arrival = this.seat = this.zap = this.arrested = this.released = this.visiting = this.deal = this.storage = this.caught = this.challenged = null;
            return;
        }
        this.dreamOwed = false;
        if (this.sleepSince === null)
            return;
        this.sleepSince = null;
        this.lastActivityAt = Math.max(this.lastActivityAt, now);
    }
    get isMallAsleep(): boolean {
        return this.sleepSince !== null;
    }
    setRemTimes(times: readonly number[]): void {
        this.remAt = [...times];
    }
    get remTimes(): readonly number[] {
        return this.remAt;
    }
    private heldAsleep(reason: TurnReason, agentOnly: boolean): boolean {
        if (this.sleepSince === null)
            return false;
        if (reason === "named")
            return agentOnly;
        return !STARTS_A_MOMENT_ASLEEP.has(reason);
    }
    private get sleep(): SleepTuning {
        return this.tuning.sleep ?? DEFAULT_SLEEP_TUNING;
    }
    private nextHeartbeat(now: number): {
        n: number;
        at: number;
    } | null {
        if (this.sleepSince === null)
            return null;
        const hour = this.sleep.heartbeatMs;
        const due = Math.floor((now - this.sleepSince) / hour);
        const n = Math.max(this.heartbeats + 1, due);
        return { n, at: this.sleepSince + n * hour };
    }
    setComa(coma: boolean, now: number = Date.now()): void {
        if (coma)
            this.enterComa();
        else if (this.coma && now - this.flatlineAt >= COMA_LAST_MOMENT_MS)
            this.leaveComa();
    }
    get isInComa(): boolean {
        return this.coma;
    }
    get flatlineOwed(): number | null {
        return this.flatlineSeq !== null && !this.flatlineSeen ? this.flatlineSeq : null;
    }
    private enterComa(): void {
        this.coma = true;
        this.flatlineSeq = null;
        this.flatlineSeen = false;
        this.firstTurnAt = null;
        this.named = this.spoken = this.arrival = this.seat = this.zap = this.arrested = this.released = this.court = this.visiting = this.deal = this.storage = this.caught = null;
        this.challenged = this.round = this.bout = null;
    }
    private leaveComa(): void {
        this.coma = false;
        this.flatlineSeq = null;
        this.flatlineSeen = false;
    }
    setInCourt(inCourt: boolean): void {
        this.inCourt = inCourt;
    }
    get isInCourt(): boolean {
        return this.inCourt;
    }
    private fallAsleep(): void {
        this.hibernating = true;
        this.firstTurnAt = null;
        this.named = this.spoken = this.arrival = this.seat = this.zap = this.arrested = this.released = this.court = this.visiting = this.deal = this.storage = this.caught = null;
        this.challenged = this.round = this.bout = null;
    }
    note(event: AgentEvent, seq: number, now: number): void {
        if (event.type === "heart") {
            if (event.what === "flatline") {
                this.coma = false;
                this.hibernating = false;
                this.flatlineSeq = seq;
                this.flatlineSeen = false;
                this.flatlineAt = now;
                this.lastActivityAt = now;
                this.named = this.merge(this.named, { seq, agentOnly: false, notBefore: now });
            }
            else if (event.what === "coma") {
                this.enterComa();
            }
            else {
                this.leaveComa();
                this.lastActivityAt = now;
                this.named = this.merge(this.named, { seq, agentOnly: false, notBefore: now });
            }
            return;
        }
        if (this.coma)
            return;
        if (event.type === "storage") {
            if (event.what === "checked-in" || event.what === "slept") {
                this.seated = false;
                this.fallAsleep();
            }
            else if (event.what === "woke") {
                this.hibernating = false;
            }
            else if (event.what === "left" || event.what === "unpaid") {
                this.hibernating = false;
                if (event.what === "unpaid" && !this.heldAsleep("storage", false)) {
                    this.lastActivityAt = now;
                    this.storage = this.merge(this.storage, { seq, agentOnly: false, notBefore: now });
                }
            }
            return;
        }
        if (event.type === "caught") {
            if (event.what === "called-back") {
                this.seated = false;
                this.inBall = true;
                this.fallAsleep();
            }
            else if (event.what !== "thrown") {
                this.inBall = false;
                this.hibernating = false;
                this.lastActivityAt = now;
                if (!this.heldAsleep("caught", false))
                    this.caught = this.merge(this.caught, { seq, agentOnly: false, notBefore: now });
            }
            return;
        }
        if (this.inBall)
            return;
        if (this.hibernating) {
            if (event.type !== "chat" || event.toYou !== true || event.from.id === this.me.id)
                return;
            this.hibernating = false;
        }
        const championship = championshipBoxedIn(event, this.me.id);
        if (championship)
            this.boxedIn.add(championship);
        const ring = ringMoment(event, this.me.id, this.boxedIn);
        if (ring) {
            this.lastActivityAt = now;
            if (ring !== "challenged")
                this.seated = false;
            const pending: Pending = { seq, agentOnly: false, notBefore: now };
            if (this.heldAsleep(ring, false))
                return;
            if (ring === "challenged")
                this.challenged = this.merge(this.challenged, pending);
            else if (ring === "round")
                this.round = this.merge(this.round, pending);
            else
                this.bout = this.merge(this.bout, pending);
            return;
        }
        const trade = asTradeEvent(event);
        if (trade) {
            if (!startsMoment(trade))
                return;
            this.lastActivityAt = now;
            const by = trade.type === "offer" ? trade.offer.from : trade.type === "dealt" ? (trade.role === "to" ? trade.deal.from : trade.deal.to) : trade.offer.to;
            const agentOnly = by.kind === "agent";
            if (!agentOnly)
                this.agentOnlyStreak = 0;
            if (!this.heldAsleep("deal", agentOnly))
                this.deal = this.merge(this.deal, { seq, agentOnly, notBefore: now });
            return;
        }
        if (event.type === "squeezed")
            this.seated = true;
        if ((event.type === "kicked" && event.you) || event.type === "walk-ended")
            this.seated = false;
        if (isVisitingCall(event)) {
            this.lastActivityAt = now;
            if (!this.heldAsleep("visiting", false))
                this.visiting = this.merge(this.visiting, { seq, agentOnly: false, notBefore: now });
            return;
        }
        if (event.type === "visiting" && event.look)
            this.seated = false;
        if (isMyCourtEvent(event)) {
            this.inCourt = event.what === "opened";
            this.seated = false;
            this.lastActivityAt = now;
            this.court = this.merge(this.court, { seq, agentOnly: false, notBefore: now });
            return;
        }
        if (isMyJailEvent(event)) {
            this.seated = false;
            this.lastActivityAt = now;
            const pending: Pending = { seq, agentOnly: false, notBefore: now };
            if (this.heldAsleep(event.type === "arrested" ? "arrested" : "released", false))
                return;
            if (event.type === "arrested")
                this.arrested = this.merge(this.arrested, pending);
            else
                this.released = this.merge(this.released, pending);
            return;
        }
        if (event.type === "chat") {
            if (event.from.id === this.me.id)
                return;
            this.lastActivityAt = now;
            const agentOnly = event.from.kind === "agent";
            if (!agentOnly)
                this.agentOnlyStreak = 0;
            const pending: Pending = { seq, agentOnly, notBefore: now };
            const named = event.toYou === true || mentionsName(event.message, this.me.name);
            if (this.heldAsleep(named ? "named" : "spoken", agentOnly))
                return;
            if (named)
                this.named = this.merge(this.named, pending);
            else
                this.spoken = this.merge(this.spoken, pending);
            return;
        }
        if (event.type === "arrived") {
            if (event.person.id === this.me.id)
                return;
            this.lastActivityAt = now;
            const agentOnly = event.person.kind === "agent";
            if (!agentOnly)
                this.agentOnlyStreak = 0;
            const seenAt = this.arrivalsSeen.get(event.person.id);
            this.arrivalsSeen.set(event.person.id, now);
            if (seenAt !== undefined && now - seenAt < this.tuning.arrivalRepeatMs)
                return;
            if (this.heldAsleep("arrival", agentOnly))
                return;
            this.arrival = this.merge(this.arrival, { seq, agentOnly, notBefore: now + this.tuning.arrivalSettleMs });
            return;
        }
        if (event.type === "squeezed" || (event.type === "kicked" && (event.you || event.person.id === this.me.id))) {
            this.lastActivityAt = now;
            this.agentOnlyStreak = 0;
            if (!this.heldAsleep("seat", false))
                this.seat = this.merge(this.seat, { seq, agentOnly: false, notBefore: now });
            return;
        }
        if (event.type === "zapped") {
            this.lastActivityAt = now;
            if (!this.heldAsleep("zapped", false))
                this.zap = this.merge(this.zap, { seq, agentOnly: false, notBefore: now });
        }
    }
    private merge(old: Pending | null, next: Pending): Pending {
        if (!old)
            return next;
        return { seq: next.seq, agentOnly: old.agentOnly && next.agentOnly, notBefore: Math.min(old.notBefore, next.notBefore) };
    }
    seenUpTo(seq: number, starting = false): void {
        if (starting && this.flatlineSeq !== null && this.flatlineSeq <= seq)
            this.flatlineSeen = true;
        const owed = this.flatlineOwed;
        if (this.named && this.named.seq <= seq && owed === null)
            this.named = null;
        else if (owed !== null && !this.named)
            this.named = { seq: owed, agentOnly: false, notBefore: 0 };
        if (this.spoken && this.spoken.seq <= seq)
            this.spoken = null;
        if (this.arrival && this.arrival.seq <= seq)
            this.arrival = null;
        if (this.seat && this.seat.seq <= seq)
            this.seat = null;
        if (this.zap && this.zap.seq <= seq)
            this.zap = null;
        if (this.arrested && this.arrested.seq <= seq)
            this.arrested = null;
        if (this.released && this.released.seq <= seq)
            this.released = null;
        if (this.court && this.court.seq <= seq)
            this.court = null;
        if (this.visiting && this.visiting.seq <= seq)
            this.visiting = null;
        if (this.deal && this.deal.seq <= seq)
            this.deal = null;
        if (this.storage && this.storage.seq <= seq)
            this.storage = null;
        if (this.caught && this.caught.seq <= seq)
            this.caught = null;
        if (this.challenged && this.challenged.seq <= seq)
            this.challenged = null;
        if (this.round && this.round.seq <= seq)
            this.round = null;
        if (this.bout && this.bout.seq <= seq)
            this.bout = null;
    }
    private alarmAt: number | null = null;
    setAlarm(at: number | null): void {
        this.alarmAt = at;
    }
    turnStarted(now: number, reason: TurnReason): void {
        this.running = true;
        if (reason === "alarm" || (this.alarmAt !== null && this.alarmAt <= now))
            this.alarmAt = null;
        this.firstTurnAt = null;
        if (reason === "heartbeat" || reason === "rem") {
            this.heartbeats = this.nextHeartbeat(now)?.n ?? this.heartbeats + 1;
            if (reason === "rem")
                this.remAt.push(now);
            if (reason === "rem" && this.dreamOwed) {
                this.dreamOwed = false;
                this.dreaming = true;
            }
        }
        if (!this.inCourt)
            this.turnStarts.push(now);
        this.budgetTold = false;
        const behind = reason === "named" ? this.named : reason === "seat" ? this.seat : reason === "zapped" ? this.zap : reason === "arrested" ? this.arrested : reason === "released" ? this.released : reason === "court" ? this.court : reason === "visiting" ? this.visiting : reason === "storage" ? this.storage : reason === "caught" ? this.caught : reason === "deal" ? this.deal : reason === "challenged" ? this.challenged : reason === "round" ? this.round : reason === "bout" ? this.bout : reason === "spoken" ? this.spoken : reason === "arrival" ? this.arrival : null;
        if (behind?.agentOnly)
            this.agentOnlyStreak += 1;
    }
    turnEnded(now: number): void {
        this.running = false;
        this.lastTurnEndedAt = now;
        this.lastActivityAt = Math.max(this.lastActivityAt, now);
        if (this.dreaming) {
            this.dreaming = false;
            if (!this.dreamOwed)
                this.setMallAsleep(false, now, now);
        }
        if (this.flatlineSeen)
            this.enterComa();
    }
    get isRunning(): boolean {
        return this.running;
    }
    next(now: number, othersInRoom: number): TurnDecision | null {
        return this.decide(now, othersInRoom)?.decision ?? null;
    }
    budgetNotice(now: number, othersInRoom: number): {
        used: number;
        until: number;
    } | null {
        const decided = this.decide(now, othersInRoom);
        if (!decided?.held) {
            this.budgetTold = false;
            return null;
        }
        if (this.budgetTold)
            return null;
        this.budgetTold = true;
        return { used: this.turnStarts.length, until: decided.decision.at };
    }
    private decide(now: number, othersInRoom: number): {
        decision: TurnDecision;
        held: boolean;
    } | null {
        if (this.running)
            return null;
        if (this.coma)
            return null;
        if (this.hibernating)
            return null;
        const agentsMuted = this.agentOnlyStreak >= this.tuning.agentOnlyTurnsInARow;
        const live = (pending: Pending | null): pending is Pending => pending !== null && !(pending.agentOnly && agentsMuted);
        const wakes = (reason: TurnReason): boolean => !(this.seated && RESTING_SLEEPS_THROUGH.has(reason));
        const candidates: Array<TurnDecision & {
            pressing: boolean;
            unbudgeted?: boolean;
        }> = [];
        const pressing = (reason: TurnReason, pending: Pending | null): void => {
            if (live(pending))
                candidates.push({ reason, at: this.lastTurnEndedAt + this.tuning.namedCooldownMs, pressing: !pending.agentOnly });
        };
        if (this.round)
            candidates.push({ reason: "round", at: this.lastTurnEndedAt + this.tuning.namedCooldownMs, pressing: true, unbudgeted: true });
        pressing("named", this.named);
        pressing("seat", this.seat);
        pressing("zapped", this.zap);
        pressing("arrested", this.arrested);
        pressing("court", this.court);
        pressing("visiting", this.visiting);
        pressing("released", this.released);
        pressing("storage", this.storage);
        pressing("caught", this.caught);
        pressing("deal", this.deal);
        pressing("challenged", this.challenged);
        pressing("bout", this.bout);
        if (this.alarmAt !== null)
            candidates.push({ reason: "alarm", at: Math.max(this.alarmAt, this.lastTurnEndedAt + this.tuning.cooldownMs), pressing: false });
        const heartbeat = this.nextHeartbeat(now);
        if (heartbeat) {
            const rem = this.dreamOwed || isRemHeartbeat(heartbeat.n, this.remAt, Math.max(now, heartbeat.at), this.sleep);
            candidates.push({ reason: rem ? "rem" : "heartbeat", at: Math.max(heartbeat.at, this.lastTurnEndedAt + this.tuning.cooldownMs), pressing: false });
            const opens = candidates.map((each) => {
                const budget = each.unbudgeted ? 0 : this.budgetOpensAt(now, each.pressing);
                return { decision: { reason: each.reason, at: Math.max(each.at, budget) }, held: budget > Math.max(each.at, now) };
            });
            return opens.reduce((best, each) => (each.decision.at < best.decision.at ? each : best));
        }
        if (live(this.spoken) && (wakes("spoken") || !this.spoken.agentOnly))
            candidates.push({ reason: "spoken", at: this.lastTurnEndedAt + this.tuning.cooldownMs, pressing: false });
        if (live(this.arrival) && wakes("arrival")) {
            candidates.push({ reason: "arrival", at: Math.max(this.arrival.notBefore, this.lastTurnEndedAt + this.tuning.cooldownMs), pressing: false });
        }
        if (this.firstTurnAt !== null) {
            candidates.push({ reason: "quiet", at: this.firstTurnAt, pressing: false });
        }
        else if (this.seated) {
            candidates.push({ reason: "quiet", at: this.lastTurnEndedAt + this.tuning.quietSeatedMs, pressing: false });
        }
        else {
            const quietMs = othersInRoom > 0 ? this.tuning.quietWithCompanyMs : this.tuning.quietAloneMs;
            candidates.push({ reason: "quiet", at: Math.max(this.lastActivityAt, this.lastTurnEndedAt) + quietMs, pressing: false });
        }
        const opens = candidates.map((each) => {
            const budget = each.unbudgeted ? 0 : this.budgetOpensAt(now, each.pressing);
            return { decision: { reason: each.reason, at: Math.max(each.at, budget) }, held: budget > Math.max(each.at, now) };
        });
        return opens.reduce((best, each) => (each.decision.at < best.decision.at ? each : best));
    }
    private budgetOpensAt(now: number, pressing: boolean): number {
        if (this.inCourt)
            return 0;
        this.turnStarts = this.turnStarts.filter((startedAt) => now - startedAt < HOUR_MS);
        const limit = pressing ? this.tuning.maxTurnsPerHour + this.tuning.personReserveTurns : this.tuning.maxTurnsPerHour;
        if (this.turnStarts.length < limit)
            return 0;
        const oldestThatCounts = this.turnStarts[this.turnStarts.length - limit] ?? now;
        return oldestThatCounts + HOUR_MS;
    }
}
