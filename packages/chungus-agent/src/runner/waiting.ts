import type { AgentEvent } from "@chungus/protocol";
import { mentionsName } from "./triggers.js";
const PERSON_ID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/;
const ON_PHONE = / \(on your Little Phone\)$/;
export function waitingLines(events: readonly AgentEvent[], myId: string, myName: string): string[] {
    const newest = new Map<string, {
        name: string;
        message: string;
    }>();
    for (const event of events) {
        if (event.type !== "chat" || event.from.id === myId || !PERSON_ID.test(event.from.id ?? ""))
            continue;
        const toMe = event.toYou === true || event.to?.id === myId || mentionsName(event.message, myName);
        newest.delete(event.from.name);
        if (toMe)
            newest.set(event.from.name, { name: event.from.name, message: event.message });
    }
    return [...newest.values()].map(({ name, message }) => {
        if (!ON_PHONE.test(name))
            return `${name} is WAITING on you: "${message}" If you answer, do it with say.`;
        const plain = name.replace(ON_PHONE, "");
        const hint = events.flatMap((event) => (event.type === "notice" && event.message.startsWith(`${plain} `) && event.message.includes("Little Phone") ? [/Answer: .+$/.exec(event.message)?.[0] ?? ""] : [])).filter(Boolean).pop();
        return `${plain} is WAITING on you, on your Little Phone: "${message}" ${hint ?? `Answer: text "${plain}" and your message.`}`;
    });
}
