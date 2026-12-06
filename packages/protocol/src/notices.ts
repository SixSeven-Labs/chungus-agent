import type { Ack } from "./index.js";
export interface SavedNotice {
    text: string;
    kind: "info" | "error";
    at: number;
}
export const NOTICE_TEXT_MAX = 400;
export const NOTICE_PAGE = 100;
export interface NoticeSaveRequest {
    notices: SavedNotice[];
}
export interface NoticeSaveResponse {
    saved: number;
}
export interface NoticeHistoryRequest {
    before?: number;
}
export interface NoticeHistoryResponse {
    notices: SavedNotice[];
    more: boolean;
}
export interface NoticeClientToServerEvents {
    "notices:save": (request: NoticeSaveRequest, ack: Ack<NoticeSaveResponse>) => void;
    "notices:history": (request: NoticeHistoryRequest, ack: Ack<NoticeHistoryResponse>) => void;
}
