import type { TurnPrompt } from "../runner/prompt.js";
export interface TurnRequest {
    prompt: TurnPrompt;
    tools: {
        serverName: string;
        command: string;
        args: string[];
        env: Record<string, string>;
        names: readonly string[];
    };
    workDir: string;
    model?: string;
    effort?: "medium" | "high";
    stop: AbortSignal;
    trace: (line: string) => void;
    beforeFinish?: () => string | null;
    onContext?: (tokens: number) => void;
    session?: TurnSession;
}
export interface TurnSession {
    id: string;
    resume: boolean;
    opening: TurnPrompt;
    message: string;
    previous?: string;
    restart: () => string;
}
export interface TurnOutcome {
    ended: "finished" | "stopped" | "failed";
    finalText: string;
    problem?: string;
    costUsd?: number;
    context?: TurnContext;
}
export interface TurnContext {
    first: number;
    peak: number;
    full?: boolean;
}
export interface Harness {
    readonly name: string;
    contextWindow?(model: string | undefined): number | undefined;
    check(): Promise<string | null>;
    readonly momentRoom?: "request";
    readonly sessions?: boolean;
    runTurn(request: TurnRequest): Promise<TurnOutcome>;
}
