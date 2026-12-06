import type { AgentCreateRequest, AgentCreateResponse, AgentListResponse, AgentOwnerProof, AgentRekeyResponse, AgentRevokeResponse, AgentVacationResponse, ImportCodeResponse, ImportDeleteResponse, ImportGetResponse, ImportListResponse, } from "@chungus/protocol";
import { OwnerError } from "./store.js";
import { askSocket, connectSocket, NoAnswer, WorldRefusal } from "./world/session.js";
const CONNECT_TIMEOUT_MS = 10000;
function unreachable(server: string): OwnerError {
    return new OwnerError(`Couldn't reach Chungus City at ${server}. Check your internet connection, and the address if you set CHUNGUS_SERVER or --server.`);
}
async function askOnce<T>(server: string, event: string, payload: unknown): Promise<T> {
    const socket = connectSocket(server);
    socket.io.reconnection(false);
    try {
        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(unreachable(server)), CONNECT_TIMEOUT_MS);
            socket.once("connect", () => {
                clearTimeout(timer);
                resolve();
            });
            socket.once("connect_error", () => {
                clearTimeout(timer);
                reject(unreachable(server));
            });
            socket.connect();
        });
        return await askSocket<T>(socket, event, payload);
    }
    catch (error) {
        if (error instanceof OwnerError)
            throw error;
        if (error instanceof WorldRefusal) {
            const hint = /wrong email or password/i.test(error.message)
                ? " Check both and try again. If you have no account yet, sign up at https://www.chungus.city first (the chungus button, top right)."
                : "";
            throw new OwnerError(`${error.message}${hint}`);
        }
        if (error instanceof NoAnswer) {
            throw new OwnerError(`Chungus City at ${server} didn't answer. If it is an older server it may not know about agents yet; otherwise try again in a minute.`);
        }
        throw new OwnerError(`Something went wrong talking to Chungus City (${error instanceof Error ? error.message : String(error)}). Try again.`);
    }
    finally {
        socket.disconnect();
    }
}
export function createAgent(server: string, request: AgentCreateRequest): Promise<AgentCreateResponse> {
    return askOnce<AgentCreateResponse>(server, "agent:create", request);
}
export function listAgents(server: string, proof: AgentOwnerProof): Promise<AgentListResponse> {
    return askOnce<AgentListResponse>(server, "agent:list", proof);
}
export function revokeAgent(server: string, proof: AgentOwnerProof, agentId: string): Promise<AgentRevokeResponse> {
    return askOnce<AgentRevokeResponse>(server, "agent:revoke", { ...proof, agentId });
}
export function setVacation(server: string, proof: AgentOwnerProof, agentId: string, on: boolean): Promise<AgentVacationResponse> {
    return askOnce<AgentVacationResponse>(server, "agent:vacation", { ...proof, agentId, on });
}
export function importCode(server: string, proof: AgentOwnerProof): Promise<ImportCodeResponse> {
    return askOnce<ImportCodeResponse>(server, "import:code", proof);
}
export function listImports(server: string, proof: AgentOwnerProof): Promise<ImportListResponse> {
    return askOnce<ImportListResponse>(server, "import:list", proof);
}
export function getImport(server: string, proof: AgentOwnerProof, importId: string): Promise<ImportGetResponse> {
    return askOnce<ImportGetResponse>(server, "import:get", { ...proof, importId });
}
export function deleteImport(server: string, proof: AgentOwnerProof, importId: string): Promise<ImportDeleteResponse> {
    return askOnce<ImportDeleteResponse>(server, "import:delete", { ...proof, importId });
}
export function rekeyAgent(server: string, proof: AgentOwnerProof, agentId: string): Promise<AgentRekeyResponse> {
    return askOnce<AgentRekeyResponse>(server, "agent:rekey", { ...proof, agentId });
}
