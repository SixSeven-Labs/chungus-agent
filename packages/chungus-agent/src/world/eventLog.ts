import type { AgentEvent } from "@chungus/protocol";
export interface LoggedEvent {
    seq: number;
    event: AgentEvent;
}
interface Waiter {
    afterSeq: number;
    match: (event: AgentEvent) => boolean;
    resolve: (entry: LoggedEvent | null) => void;
    timer: NodeJS.Timeout | null;
}
export class EventLog {
    private entries: LoggedEvent[] = [];
    private waiters = new Set<Waiter>();
    private seq = 0;
    constructor(private readonly keep: number) { }
    get lastSeq(): number {
        return this.seq;
    }
    push(event: AgentEvent): LoggedEvent {
        this.seq += 1;
        const entry: LoggedEvent = { seq: this.seq, event };
        this.entries.push(entry);
        if (this.entries.length > this.keep)
            this.entries.splice(0, this.entries.length - this.keep);
        for (const waiter of [...this.waiters]) {
            if (entry.seq > waiter.afterSeq && waiter.match(event))
                this.settle(waiter, entry);
        }
        return entry;
    }
    since(seq: number): LoggedEvent[] {
        return this.entries.filter((entry) => entry.seq > seq);
    }
    find(match: (event: AgentEvent) => boolean, afterSeq: number): LoggedEvent | undefined {
        return this.entries.find((entry) => entry.seq > afterSeq && match(entry.event));
    }
    waitFor(match: (event: AgentEvent) => boolean, afterSeq: number, timeoutMs: number | null): Promise<LoggedEvent | null> {
        const already = this.find(match, afterSeq);
        if (already)
            return Promise.resolve(already);
        return new Promise((resolve) => {
            const waiter: Waiter = {
                afterSeq,
                match,
                resolve,
                timer: timeoutMs === null ? null : setTimeout(() => this.settle(waiter, null), Math.max(0, timeoutMs)),
            };
            this.waiters.add(waiter);
        });
    }
    close(): void {
        for (const waiter of [...this.waiters])
            this.settle(waiter, null);
    }
    private settle(waiter: Waiter, entry: LoggedEvent | null): void {
        if (!this.waiters.delete(waiter))
            return;
        if (waiter.timer)
            clearTimeout(waiter.timer);
        waiter.resolve(entry);
    }
}
