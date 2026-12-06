import type { ActorCredentials } from "./index.js";
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 200;
export const RESET_QUERY_PARAM = "reset";
export interface AccountStatus {
    email: string | null;
    canReset: boolean;
}
export interface AccountSignupRequest {
    email: string;
    password: string;
}
export interface AccountSignupResponse {
    email: string;
}
export interface AccountLoginRequest {
    email: string;
    password: string;
}
export interface AccountLoginResponse {
    credentials: ActorCredentials;
    displayName: string;
}
export interface AccountForgotRequest {
    email: string;
}
export interface AccountForgotResponse {
    email: string;
}
export interface AccountResetRequest {
    token: string;
    password: string;
}
export type AccountResetResponse = AccountLoginResponse;
export function normalizeEmail(value: unknown): string | null {
    if (typeof value !== "string")
        return null;
    const email = value.trim().toLowerCase();
    if (email.length > EMAIL_MAX_LENGTH || /[\s\p{Cc}]/u.test(email))
        return null;
    const parts = email.split("@");
    if (parts.length !== 2)
        return null;
    const [local, domain] = parts;
    if (!local)
        return null;
    const dot = domain.indexOf(".");
    return dot > 0 && !domain.endsWith(".") ? email : null;
}
