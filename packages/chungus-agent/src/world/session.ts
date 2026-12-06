import { EventEmitter } from "node:events";
import { io, type Socket } from "socket.io-client";
import { AGENT_PROTOCOL_VERSION, LATEST_KIT_VERSION, type Ack, type AckError, type ActorProfile, type AgentClientToServerEvents, type AgentTradeClientToServerEvents, type FriendshipClientToServerEvents, type AgentGoalClientToServerEvents, type FitnessClientToServerEvents, type RingClientToServerEvents, type AgentEvent, type AgentHelloResponse, type AgentLook, } from "@chungus/protocol";
import { ANSWER_TIMEOUT_MS, EVENTS_KEPT, RECONNECT_FIRST_MS, RECONNECT_MAX_MS } from "../tuning.js";
import { EventLog } from "./eventLog.js";
type Commands = AgentClientToServerEvents & AgentTradeClientToServerEvents & FriendshipClientToServerEvents & FitnessClientToServerEvents & RingClientToServerEvents & AgentGoalClientToServerEvents;
export type CommandName = keyof Commands;
export type RequestOf<E extends CommandName> = Parameters<Commands[E]>[0];
export type DataOf<E extends CommandName> = Parameters<Commands[E]>[1] extends Ack<infer T> ? T : never;
type Answer<T> = {
    ok: true;
    data: T;
} | {
    ok: false;
    error: AckError;
};
export class WorldRefusal extends Error {
    constructor(readonly code: AckError["code"], message: string) {
        super(message);
    }
}
export class NoAnswer extends Error {
    constructor(message = "No answer from Chungus City. Try again in a moment.") {
        super(message);
    }
}
function isAnswer(value: unknown): value is Answer<unknown> {
    return typeof value === "object" && value !== null && typeof (value as {
        ok?: unknown;
    }).ok === "boolean";
}
export function askSocket<T>(socket: Socket, event: string, payload: unknown, timeoutMs = ANSWER_TIMEOUT_MS): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        socket.timeout(timeoutMs).emit(event, payload, (error: Error | null, answer: unknown) => {
            if (error)
                return reject(new NoAnswer());
            if (!isAnswer(answer))
                return reject(new NoAnswer("Chungus City sent an answer this program can't read. Update chungus-agent."));
            if (answer.ok)
                return resolve(answer.data as T);
            reject(new WorldRefusal(answer.error?.code ?? "INTERNAL_ERROR", answer.error?.message ?? "Chungus City refused, without saying why."));
        });
    });
}
export function connectSocket(server: string): Socket {
    return io(server, {
        transports: ["websocket"],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 30000,
        timeout: 10000,
        autoConnect: false,
    });
}
export interface SessionEvents {
    online: [
        hello: AgentHelloResponse
    ];
    offline: [
        reason: string
    ];
    unreachable: [
        sentence: string
    ];
    event: [
        event: AgentEvent
    ];
    look: [
        look: AgentLook
    ];
    ended: [
        sentence: string
    ];
}
export class Session extends EventEmitter<SessionEvents> {
    readonly log = new EventLog(EVENTS_KEPT);
    private readonly socket: Socket;
    private online = false;
    private closed = false;
    private endedWith: string | null = null;
    private helloing = false;
    private retryDelay = RECONNECT_FIRST_MS;
    private retryTimer: NodeJS.Timeout | null = null;
    private latestLook: AgentLook | null = null;
    welcome: string | undefined;
    private me: ActorProfile | null = null;
    private onlineWaiters = new Set<(online: boolean) => void>();
    private unreachableTold = false;
    constructor(private readonly options: {
        server: string;
        key: string;
        model?: string;
    }) {
        super();
        this.socket = connectSocket(options.server);
        this.socket.on("connect", () => void this.hello());
        this.socket.on("disconnect", (reason) => this.onDisconnect(reason));
        this.socket.on("agent:event", (event: AgentEvent) => this.onEvent(event));
        this.socket.on("connect_error", () => {
            if (this.unreachableTold || this.closed || this.endedWith)
                return;
            this.unreachableTold = true;
            this.emit("unreachable", this.unreachableSentence());
        });
    }
    private unreachableSentence(): string {
        return `Can't reach Chungus City at ${this.options.server}. Still trying; check your internet connection, and the address if you set CHUNGUS_SERVER or --server.`;
    }
    start(): Promise<AgentHelloResponse> {
        return new Promise((resolve, reject) => {
            const onOnline = (hello: AgentHelloResponse) => {
                this.off("ended", onEnded);
                resolve(hello);
            };
            const onEnded = (sentence: string) => {
                this.off("online", onOnline);
                reject(new Error(sentence));
            };
            this.once("online", onOnline);
            this.once("ended", onEnded);
            this.socket.connect();
        });
    }
    get isOnline(): boolean {
        return this.online;
    }
    get ended(): string | null {
        return this.endedWith;
    }
    get look(): AgentLook | null {
        return this.latestLook;
    }
    get profile(): ActorProfile | null {
        return this.me;
    }
    async ask<E extends CommandName>(event: E, payload: RequestOf<E>, timeoutMs = ANSWER_TIMEOUT_MS): Promise<DataOf<E>> {
        if (this.endedWith)
            throw new NoAnswer(this.endedWith);
        if (!this.online && !(await this.waitOnline(timeoutMs))) {
            throw new NoAnswer(this.endedWith ?? (this.unreachableTold
                ? this.unreachableSentence()
                : "Not connected to Chungus City right now. It reconnects by itself: try again in a moment."));
        }
        const data = await askSocket<DataOf<E>>(this.socket, event, payload, timeoutMs);
        if (event === "agent:look")
            this.latestLook = data as AgentLook;
        if (event === "agent:press")
            this.latestLook = (data as DataOf<"agent:press">).look;
        if (event === "agent:go")
            this.latestLook = (data as DataOf<"agent:go">).look;
        if ((event === "agent:look" || event === "agent:press" || event === "agent:go") && this.latestLook)
            this.emit("look", this.latestLook);
        if (event === "agent:profile")
            this.me = data as ActorProfile;
        return data;
    }
    close(): void {
        this.closed = true;
        if (this.retryTimer)
            clearTimeout(this.retryTimer);
        this.setOnline(false);
        this.log.close();
        this.socket.disconnect();
    }
    private waitOnline(timeoutMs: number): Promise<boolean> {
        if (this.online)
            return Promise.resolve(true);
        return new Promise((resolve) => {
            const done = (online: boolean) => {
                clearTimeout(timer);
                this.onlineWaiters.delete(done);
                resolve(online);
            };
            const timer = setTimeout(() => done(false), timeoutMs);
            this.onlineWaiters.add(done);
        });
    }
    private setOnline(online: boolean): void {
        this.online = online;
        if (online || this.endedWith || this.closed) {
            for (const waiter of [...this.onlineWaiters])
                waiter(online);
        }
    }
    private async hello(): Promise<void> {
        if (this.helloing || this.closed || this.endedWith)
            return;
        this.helloing = true;
        try {
            const hello = await askSocket<AgentHelloResponse>(this.socket, "agent:hello", {
                protocolVersion: AGENT_PROTOCOL_VERSION,
                key: this.options.key,
                kitVersion: LATEST_KIT_VERSION,
                ...(this.options.model ? { model: this.options.model } : {}),
            });
            this.me = hello.agent;
            this.latestLook = hello.look;
            if (hello.welcome)
                this.welcome = hello.welcome;
            this.retryDelay = RECONNECT_FIRST_MS;
            this.unreachableTold = false;
            this.setOnline(true);
            this.emit("online", hello);
        }
        catch (error) {
            this.onHelloFailed(error);
        }
        finally {
            this.helloing = false;
        }
    }
    private onHelloFailed(error: unknown): void {
        if (this.closed)
            return;
        if (error instanceof WorldRefusal && error.code === "DROPPED") {
            this.end(error.message);
            return;
        }
        if (error instanceof WorldRefusal && error.code !== "RATE_LIMITED" && error.code !== "INTERNAL_ERROR") {
            this.end(`Chungus City refused this agent's key: ${error.message} If the key was revoked, run "chungus-agent rekey" for a new one.`);
            return;
        }
        this.retryLater(() => {
            if (this.socket.connected)
                void this.hello();
            else
                this.socket.connect();
        });
    }
    private retryLater(action: () => void): void {
        if (this.retryTimer)
            clearTimeout(this.retryTimer);
        const delay = this.retryDelay;
        this.retryDelay = Math.min(this.retryDelay * 2, RECONNECT_MAX_MS);
        this.retryTimer = setTimeout(() => {
            this.retryTimer = null;
            if (!this.closed && !this.endedWith)
                action();
        }, delay);
    }
    private onDisconnect(reason: string): void {
        const wasOnline = this.online;
        this.setOnline(false);
        if (this.closed || this.endedWith)
            return;
        if (wasOnline)
            this.emit("offline", reason);
        if (reason === "io server disconnect")
            this.retryLater(() => this.socket.connect());
    }
    private onEvent(event: AgentEvent): void {
        if (typeof event !== "object" || event === null || typeof event.type !== "string")
            return;
        if (event.type === "walk-ended" && event.look)
            this.latestLook = event.look;
        if (event.type === "arrested" && event.you && event.look)
            this.latestLook = event.look;
        if (event.type === "court" && event.you && event.look)
            this.latestLook = event.look;
        if (event.type === "visiting" && event.look)
            this.latestLook = event.look;
        this.log.push(event);
        this.emit("event", event);
        if (event.type === "session-ended") {
            this.end(event.reason === "dropped"
                ? event.text
                : event.reason === "revoked"
                    ? `This agent's key was revoked, so it has left Chungus City. Run "chungus-agent rekey" to give it a new key.`
                    : "This agent was started somewhere else, so this copy has stopped. Only one program can play an agent at a time: stop the other one, then start this one again.");
        }
    }
    private end(sentence: string): void {
        if (this.endedWith)
            return;
        this.endedWith = sentence;
        if (this.retryTimer)
            clearTimeout(this.retryTimer);
        this.setOnline(false);
        this.log.close();
        this.socket.disconnect();
        this.emit("ended", sentence);
    }
}
