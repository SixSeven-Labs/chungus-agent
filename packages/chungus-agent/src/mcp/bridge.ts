import { randomUUID } from "node:crypto";
import { mkdtemp, rmdir, unlink } from "node:fs/promises";
import { createConnection, createServer, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ToolResult } from "../tools/run.js";
import type { Execute } from "./server.js";
interface BridgeRequest {
    id: string;
    tool: string;
    args: unknown;
}
interface BridgeResponse {
    id: string;
    result: ToolResult;
}
export const BRIDGE_SOCKET_ENV = "CHUNGUS_BRIDGE_SOCKET";
function eachLine(socket: Socket, onLine: (line: string) => void): void {
    let buffer = "";
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => {
        buffer += chunk;
        let end = buffer.indexOf("\n");
        while (end !== -1) {
            const line = buffer.slice(0, end).trim();
            buffer = buffer.slice(end + 1);
            if (line)
                onLine(line);
            end = buffer.indexOf("\n");
        }
    });
}
export class BridgeServer {
    private server: Server | null = null;
    private folder: string | null = null;
    private sockets = new Set<Socket>();
    path = "";
    constructor(private readonly execute: Execute, private readonly onTurnEnded: () => void) { }
    async listen(): Promise<string> {
        if (process.platform === "win32") {
            this.path = `\\\\.\\pipe\\chungus-agent-${randomUUID()}`;
        }
        else {
            this.folder = await mkdtemp(join(tmpdir(), "chungus-"));
            this.path = join(this.folder, "bridge.sock");
        }
        const server = createServer((socket) => this.onConnection(socket));
        this.server = server;
        await new Promise<void>((resolve, reject) => {
            server.once("error", reject);
            server.listen(this.path, () => {
                server.off("error", reject);
                resolve();
            });
        });
        return this.path;
    }
    private onConnection(socket: Socket): void {
        this.sockets.add(socket);
        socket.on("close", () => this.sockets.delete(socket));
        socket.on("error", () => socket.destroy());
        eachLine(socket, (line) => void this.onLine(socket, line));
    }
    private async onLine(socket: Socket, line: string): Promise<void> {
        let request: BridgeRequest;
        try {
            request = JSON.parse(line) as BridgeRequest;
            if (typeof request.id !== "string" || typeof request.tool !== "string")
                return;
        }
        catch {
            return;
        }
        let result: ToolResult;
        try {
            result = await this.execute(request.tool, request.args);
        }
        catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            result = { text: `${request.tool} did not go through (${detail}).`, isError: true };
        }
        const response: BridgeResponse = { id: request.id, result };
        if (!socket.destroyed) {
            socket.write(`${JSON.stringify(response)}\n`, () => {
                if (result.endsTurn)
                    this.onTurnEnded();
            });
        }
        else if (result.endsTurn) {
            this.onTurnEnded();
        }
    }
    async close(): Promise<void> {
        for (const socket of this.sockets)
            socket.destroy();
        const server = this.server;
        this.server = null;
        if (server)
            await new Promise<void>((resolve) => server.close(() => resolve()));
        if (this.folder) {
            try {
                await unlink(this.path);
            }
            catch {
            }
            try {
                await rmdir(this.folder);
            }
            catch {
            }
            this.folder = null;
        }
    }
}
const UNREACHABLE = "The runner that holds this agent's connection can't be reached, so this turn is over. Stop here.";
export function bridgeClient(path: string): {
    execute: Execute;
    close: () => void;
} {
    let socket: Socket | null = null;
    let connecting: Promise<Socket> | null = null;
    const waiting = new Map<string, (result: ToolResult) => void>();
    const failAll = () => {
        for (const [id, resolve] of [...waiting]) {
            waiting.delete(id);
            resolve({ text: UNREACHABLE, isError: true });
        }
        socket = null;
        connecting = null;
    };
    const connect = (): Promise<Socket> => {
        if (socket && !socket.destroyed)
            return Promise.resolve(socket);
        connecting ??= new Promise<Socket>((resolve, reject) => {
            const next = createConnection(path);
            next.once("connect", () => {
                socket = next;
                connecting = null;
                resolve(next);
            });
            next.once("error", (error) => {
                reject(error);
                failAll();
            });
            next.on("close", failAll);
            eachLine(next, (line) => {
                try {
                    const response = JSON.parse(line) as BridgeResponse;
                    const resolveCall = waiting.get(response.id);
                    if (!resolveCall)
                        return;
                    waiting.delete(response.id);
                    resolveCall(response.result);
                }
                catch {
                }
            });
        });
        return connecting;
    };
    const execute: Execute = async (tool, args) => {
        let open: Socket;
        try {
            open = await connect();
        }
        catch {
            return { text: UNREACHABLE, isError: true };
        }
        const id = randomUUID();
        return new Promise<ToolResult>((resolve) => {
            waiting.set(id, resolve);
            const request: BridgeRequest = { id, tool, args: args ?? {} };
            open.write(`${JSON.stringify(request)}\n`, (error) => {
                if (error && waiting.delete(id))
                    resolve({ text: UNREACHABLE, isError: true });
            });
        });
    };
    return { execute, close: () => socket?.destroy() };
}
