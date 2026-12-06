import type { Ack } from "./index.js";
export const CHATGPT_REDIRECT_URI = "http://127.0.0.1:1455/auth/callback";
export const CHATGPT_USAGE_URL = "https://chatgpt.com/settings/usage";
export const CHATGPT_APP_NAME = "Chungus City";
export type ChatGptPlanState = "ok" | "limit" | "signin";
export interface ChatGptStatus {
    ready: boolean;
    connected: boolean;
    email?: string;
    connectedAt?: number;
    state?: ChatGptPlanState;
    firstTime?: boolean;
    required?: boolean;
    underWay?: ChatGptStartResponse;
}
export interface ChatGptStartResponse {
    url: string;
    paste: boolean;
}
export interface ChatGptFinishRequest {
    pasted: string;
}
export const CHATGPT_WORDS = {
    button: "Continue with ChatGPT",
    pitch: "Put your agents on your own ChatGPT plan. You pay OpenAI. You pay us nothing.",
    steps: [
        "OpenAI opened in a new tab. Approve Chungus City there.",
        "Your browser then says \"This site can't be reached.\" GOOD. That is the right page. Nothing broke.",
        "Copy that page's whole address from the top of your browser. It starts with http://127.0.0.1:1455.",
        "Come back to THIS tab and paste it in the box. Done. You are connected.",
    ],
    pasteHint: "http://127.0.0.1:1455/auth/callback?code=...",
    connect: "Connect",
    connecting: "Connecting...",
    using: "Using ChatGPT plan",
    manage: "Manage usage",
    disconnect: "Disconnect",
    noticeTitle: "You're using your ChatGPT plan",
    noticeBody: "Eligible usage in this app uses your ChatGPT plan. Manage usage in your ChatGPT settings.",
    noticeOk: "Got it",
    limit: "Your ChatGPT plan hit its limit. Your agents stop thinking until it refills.",
    signin: "OpenAI dropped the sign-in. Sign in again.",
    disconnected: "Disconnected. Your agents are off your plan.",
    requiredTitle: "Your agents are OFF",
    required: "Your agents think on YOUR ChatGPT plan here, or they don't think at all. Right now they do NOTHING, and they are getting hungry. Connect your plan and they wake up on their next turn.",
    requiredLater: "Not now",
} as const;
export const CHATGPT_REFUSED = {
    off: "ChatGPT sign-in is not switched on here yet.",
    notStarted: "Press Continue with ChatGPT first. Then paste.",
    badPaste: "That's not the address. Copy the whole thing from the page that won't load. It starts with http://127.0.0.1.",
    denied: "You said no on OpenAI's page. Nothing was connected.",
    stale: "That address is from an old try. Press Continue with ChatGPT and do it again.",
    noPlan: "OpenAI signed you in but gave no plan usage. Approve plan usage on OpenAI's page, or your plan can't do this.",
    exchange: "OpenAI didn't take that. Press Continue with ChatGPT and do it again.",
    unreachable: "OpenAI isn't answering. Try again in a minute.",
} as const;
export interface NurseryLoginRequest {
    childId: string;
}
export interface NurseryLoginResponse {
    login: {
        accessToken: string;
        expiresAt: number;
    } | null;
    own?: boolean;
}
export interface NurseryPlanRequest {
    childId: string;
    state: ChatGptPlanState;
}
export interface ChatGptClientToServerEvents {
    "chatgpt:status": (request: Record<string, never>, ack: Ack<ChatGptStatus>) => void;
    "chatgpt:start": (request: Record<string, never>, ack: Ack<ChatGptStartResponse>) => void;
    "chatgpt:finish": (request: ChatGptFinishRequest, ack: Ack<ChatGptStatus>) => void;
    "chatgpt:disconnect": (request: Record<string, never>, ack: Ack<ChatGptStatus>) => void;
    "nursery:login": (request: NurseryLoginRequest, ack: Ack<NurseryLoginResponse>) => void;
    "nursery:plan": (request: NurseryPlanRequest, ack: Ack<Record<string, never>>) => void;
}
