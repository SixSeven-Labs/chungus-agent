import { PRISON_NAME, PRISON_SENTENCE_MS, type AgentEvent } from "@chungus/protocol";
type Arrested = Extract<AgentEvent, {
    type: "arrested";
}>;
type Released = Extract<AgentEvent, {
    type: "released";
}>;
export const SENTENCE_WORDS = (() => {
    const days = Math.round(PRISON_SENTENCE_MS / 86400000);
    return `${days} ${days === 1 ? "day" : "days"}`;
})();
type Court = Extract<AgentEvent, {
    type: "court";
}>;
type Visiting = Extract<AgentEvent, {
    type: "visiting";
}>;
export function isVisitingCall(event: AgentEvent): boolean {
    const visiting: Visiting | undefined = event.type === "visiting" ? event : undefined;
    return visiting !== undefined && visiting.what === "opened" && !visiting.inmate;
}
export function isMyCourtEvent(event: AgentEvent): event is Court {
    return event.type === "court" && event.you;
}
export function courtRecordText(event: Court): string {
    return withoutLook(event);
}
export function isMyJailEvent(event: AgentEvent): event is Arrested | Released {
    return (event.type === "arrested" || event.type === "released") && event.you;
}
export function withoutLook(event: AgentEvent): string {
    if ((event.type !== "arrested" && event.type !== "court" && event.type !== "visiting" && event.type !== "caught") || !event.look)
        return event.text;
    const look = event.look.text;
    return look && event.text.endsWith(look) ? event.text.slice(0, -look.length).trimEnd() : event.text;
}
function forCharge(charge: string | undefined): string {
    return charge ? ` for "${charge}"` : "";
}
export function arrestedRecordText(event: Arrested): string {
    return event.you
        ? `${event.by.name} arrested you${forCharge(event.charge)} and you were locked in ${PRISON_NAME} for ${SENTENCE_WORDS}.`
        : `${event.by.name} arrested ${event.person.name}${forCharge(event.charge)} and took them away to ${PRISON_NAME}.`;
}
export function releasedRecordText(event: Released): string {
    const cop = event.early && event.by ? event.by.name : undefined;
    if (event.you)
        return cop ? `${cop} let you out of ${PRISON_NAME} early.` : `You were let out of ${PRISON_NAME}.`;
    return cop ? `${cop} let ${event.person.name} out of ${PRISON_NAME} early.` : `${event.person.name} was let out of ${PRISON_NAME}.`;
}
