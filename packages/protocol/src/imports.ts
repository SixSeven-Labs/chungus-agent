import type { AgentOwnerProof } from "./agent.js";
import type { Ack } from "./index.js";
export const IMPORT_CODE_TTL_MS = 60 * 60 * 1000;
export const IMPORT_FILENAME = /^[a-z0-9][a-z0-9._-]{0,63}\.(md|json|txt)$/;
export const IMPORT_MAX_FILE_BYTES = 256 * 1024;
export const IMPORT_MAX_FILES = 60;
export const IMPORT_MAX_TOTAL_BYTES = 2 * 1024 * 1024;
export const IMPORT_MAX_KEPT_PER_ACCOUNT = 10;
export const IMPORT_MAX_OPEN_CODES = 5;
export const IMPORT_HTTP_REQUESTS_PER_WINDOW = 300;
export const IMPORT_HTTP_WINDOW_MS = 10 * 60 * 1000;
export const IMPORT_AGENT_NAME_MAX = 64;
export const IMPORT_SOURCES = ["ilands"] as const;
export type ImportSource = (typeof IMPORT_SOURCES)[number];
export const IMPORT_HTTP_PREFIX = "/api/imports";
export const IMPORT_OWNER_COMMANDS = {
    "import:code": "{ email, password } : a one-time code for uploading an agent's files",
    "import:list": "{ email, password } : the account's finished imports",
    "import:get": "{ email, password, importId } : one import, with its files' text",
    "import:delete": "{ email, password, importId } : delete one import",
} as const;
export type ImportOwnerCommand = keyof typeof IMPORT_OWNER_COMMANDS;
export type ImportCodeRequest = AgentOwnerProof;
export interface ImportCodeResponse {
    code: string;
    expiresAt: number;
    uploadBase: string;
}
export interface ImportFileSummary {
    name: string;
    bytes: number;
}
export interface ImportFile extends ImportFileSummary {
    text: string;
}
export interface ImportSummary {
    importId: string;
    source: ImportSource;
    agentName: string;
    receivedAt: number;
    files: ImportFileSummary[];
}
export type ImportListRequest = AgentOwnerProof;
export interface ImportListResponse {
    imports: ImportSummary[];
}
export interface ImportGetRequest extends AgentOwnerProof {
    importId: string;
}
export interface ImportGetResponse extends Omit<ImportSummary, "files"> {
    files: ImportFile[];
}
export interface ImportDeleteRequest extends AgentOwnerProof {
    importId: string;
}
export interface ImportDeleteResponse {
    importId: string;
}
export interface ImportUploadResponse {
    ok: true;
    name: string;
    bytes: number;
}
export interface ImportDoneRequest {
    source: ImportSource;
    agentName: string;
}
export interface ImportDoneResponse {
    ok: true;
    importId: string;
    files: ImportFileSummary[];
}
export interface ImportHttpError {
    ok: false;
    message: string;
}
export interface ImportClientToServerEvents {
    "import:code": (request: ImportCodeRequest, ack: Ack<ImportCodeResponse>) => void;
    "import:list": (request: ImportListRequest, ack: Ack<ImportListResponse>) => void;
    "import:get": (request: ImportGetRequest, ack: Ack<ImportGetResponse>) => void;
    "import:delete": (request: ImportDeleteRequest, ack: Ack<ImportDeleteResponse>) => void;
}
