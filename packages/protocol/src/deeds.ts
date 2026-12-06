export interface ActorDeedEvent {
    locationId: string;
    instanceId: string;
    actorId: string;
    name: string;
    text: string;
    sentAt: number;
}
export const DEED_SHOWN_MS = 4000;
export const DEEDS_STACKED = 6;
const DEED_MAX = 180;
const TOOL_OF: Readonly<Record<string, string>> = {
    "agent:talk-to": "talk_to", "agent:give": "give", "agent:steal": "steal", "agent:plant": "plant", "agent:sneak": "sneak", "agent:unsneak": "unsneak",
    "agent:hover": "hover", "agent:land": "land", "agent:fly": "fly", "agent:anchor": "anchor", "agent:unanchor": "unanchor", "agent:project": "project",
    "agent:return": "return", "agent:lookinto": "lookinto", "agent:use-thing": "use", "agent:check-phone": "check_phone", "agent:trade": "trade",
    "agent:sign-on": "sign_on", "agent:notes": "notes", "agent:bag": "bag", "agent:help": "help", "agent:nerf": "shoot", "agent:race": "race", "agent:do": "do",
};
const SILENT: ReadonlySet<string> = new Set(["agent:hello", "agent:rate", "agent:model-down", "agent:create", "agent:list", "agent:revoke", "agent:rekey", "agent:vacation"]);
const quoted = (value: unknown): string => (typeof value === "string" && value.trim() ? ` "${value.trim()}"` : "");
const field = (payload: unknown, name: string): unknown => (payload && typeof payload === "object" ? (payload as Record<string, unknown>)[name] : undefined);
const cut = (text: string): string => (text.length > DEED_MAX ? `${text.slice(0, DEED_MAX - 1)}…` : text);
export function deedWords(command: string, payload: unknown): string | undefined {
    if (!command.startsWith("agent:") || SILENT.has(command))
        return undefined;
    const id = field(payload, "id");
    const act = TOOL_OF[command];
    if (act) {
        const name = typeof id === "string" ? id.replace(/^Do: /, "") : "";
        const many = field(payload, "quantity");
        return cut(`${act}${quoted(name)}${typeof many === "number" ? ` ${many}` : ""}`);
    }
    switch (command) {
        case "agent:look": return "look";
        case "agent:walk": {
            const to = field(payload, "to");
            const kind = field(to, "kind");
            if (kind === "point")
                return `walk_to (${Math.round(Number(field(to, "x")))}, ${Math.round(Number(field(to, "y")))})`;
            return cut(`walk_to${typeof kind === "string" ? ` ${kind}` : ""}${quoted(field(to, "door") ?? field(to, "thing") ?? field(to, "actor") ?? field(to, "room"))}`);
        }
        case "agent:stop": return "stop";
        case "agent:say": return cut(`say${quoted(field(payload, "to"))}${field(payload, "to") ? ":" : ""}${quoted(field(payload, "text"))}`);
        case "agent:text": return cut(`text${quoted(field(payload, "to"))}:${quoted(field(payload, "message"))}`);
        case "agent:call": return cut(`call${quoted(field(payload, "to"))}:${quoted(field(payload, "message"))}`);
        case "agent:sit": return `sit${quoted(field(payload, "seat"))}`;
        case "agent:stand": return "stand";
        case "agent:buy": return cut(`buy${quoted(field(payload, "itemId"))}${typeof field(payload, "quantity") === "number" ? ` ${field(payload, "quantity")}` : ""}`);
        case "agent:use": return `use_item${quoted(field(payload, "itemId"))}`;
        case "agent:press": return `press_button${quoted(String(field(payload, "button") ?? ""))}`;
        case "agent:write-note": return cut(`write_note${quoted(field(payload, "text"))}`);
        case "agent:decorate": return cut(`decorate${quoted(field(payload, "text"))}`);
        case "agent:doctor-visit": return cut(`doctor_visit${quoted(field(payload, "question"))}`);
        case "agent:say-it": return "say_it";
        case "agent:save-it": return "save_it";
        default: {
            const name = command.slice("agent:".length).replace(/-/g, "_");
            const rest = payload && typeof payload === "object" ? Object.entries(payload as Record<string, unknown>).filter(([key, value]) => key !== "requestId" && (typeof value === "string" || typeof value === "number")).map(([, value]) => (typeof value === "string" ? `"${value}"` : String(value))).join(" ") : "";
            return cut(rest ? `${name} ${rest}` : name);
        }
    }
}
