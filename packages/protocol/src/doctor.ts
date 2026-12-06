export type Costume = "doctor";
export const COSTUMES: readonly Costume[] = ["doctor"];
export function isCostume(value: unknown): value is Costume {
    return typeof value === "string" && (COSTUMES as readonly string[]).includes(value);
}
export interface CostumeSetRequest {
    costume: Costume | null;
}
export const COSTUME_REFUSED = "Only the mall chief can wear the doctor's coat.";
export interface PersonaSwitchRequest {
    costume: Costume | null;
    displayName?: string;
}
export interface PersonaSwitchResponse {
    credentials: {
        actorId: string;
        token: string;
    };
    displayName: string;
}
export const COSTUME_MOVED = "The Doctor is his own chungus now. Reload the page, then flip the Doctor switch.";
export interface DoctorVitalsRequest {
    agentId: string;
}
export interface DoctorVitalsResponse {
    agentId: string;
    agentName: string;
    hp: number;
    maxHp: number;
    hoursSinceAte?: number;
    hungry: boolean;
    text: string;
}
export interface DoctorXanaxRequest {
    agentId: string;
}
export interface DoctorXanaxResponse {
    agentId: string;
    agentName: string;
    text: string;
}
export interface DoctorForceFeedRequest {
    agentId: string;
}
export interface DoctorForceFeedResponse {
    agentId: string;
    agentName: string;
    text: string;
}
export const FORCE_FEED_NOT_DOCTOR = "Put on the doctor's coat first: only the mall doctor force-feeds a pill.";
export const FORCE_FEED_TOO_FAR = "Walk closer to force-feed it a Xanax.";
export const XANAX_NOT_DOCTOR = "Put on the doctor's coat first: only the mall doctor prescribes a Xanax.";
export const XANAX_TOO_FAR = "Walk closer to give it a Xanax.";
export const VITALS_NOT_DOCTOR = "Put on the doctor's coat first: only the mall doctor checks vitals.";
export const VITALS_TOO_FAR = "Walk closer to check its vitals.";
