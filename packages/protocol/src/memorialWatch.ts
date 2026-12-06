import type { Ack } from "./index.js";
export interface MemorialWatchRequest {
    cellId: string;
}
export interface MemorialWatchResponse {
    cell: {
        id: string;
        title: string;
    };
    instanceId: string;
}
export function memorialEmptyCopyId(cellId: string): string {
    return `memorial:${cellId}`;
}
export const MEMORIAL_WATCHER_ONLY_TEXT = "This connection only watches a cell of the memorial: it may send memorial:watch and memorial:stop, and nothing else.";
export const MEMORIAL_PLAYER_CANNOT_WATCH_TEXT = "You're playing on this connection. Open a new one to watch a memorial cell.";
export const MEMORIAL_NO_SUCH_CELL_TEXT = "There is no cell by that name in the solitary museum.";
export interface MemorialWatchClientToServerEvents {
    "memorial:watch": (request: MemorialWatchRequest, ack: Ack<MemorialWatchResponse>) => void;
    "memorial:stop": (request: Record<string, never>, ack: Ack<Record<string, never>>) => void;
}
