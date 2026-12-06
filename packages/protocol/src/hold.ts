export const AGENT_HOLD_BEAT_MS = 10000;
export const AGENT_HOLD_MS = 150000;
export interface AgentsHoldRequest {
    agentIds: string[];
}
export interface AgentsHoldResponse {
    held: string[];
}
export interface HoldClientToServerEvents {
    "agents:hold": (request: AgentsHoldRequest, ack: import("./index.js").Ack<AgentsHoldResponse>) => void;
}
