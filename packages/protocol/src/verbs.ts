export type ActVerb = "talk_to" | "give" | "steal" | "plant" | "sneak" | "unsneak" | "hover" | "land" | "fly" | "anchor" | "unanchor" | "project" | "return" | "lookinto" | "use" | "check_phone" | "trade" | "sign_on" | "notes" | "bag" | "help" | "shoot" | "race" | "do";
export const ACT_COMMANDS = {
    talk_to: "agent:talk-to", give: "agent:give", steal: "agent:steal", plant: "agent:plant", sneak: "agent:sneak", unsneak: "agent:unsneak",
    hover: "agent:hover", land: "agent:land", fly: "agent:fly", anchor: "agent:anchor", unanchor: "agent:unanchor", project: "agent:project",
    return: "agent:return", lookinto: "agent:lookinto", use: "agent:use-thing", check_phone: "agent:check-phone", trade: "agent:trade",
    sign_on: "agent:sign-on", notes: "agent:notes", bag: "agent:bag", help: "agent:help", shoot: "agent:nerf", race: "agent:race", do: "agent:do",
} as const satisfies Record<ActVerb, string>;
export type ActCommand = (typeof ACT_COMMANDS)[ActVerb];
export const ACT_VERBS = Object.keys(ACT_COMMANDS) as ActVerb[];
export type UndergroundVerb = "talk_to" | "give" | "steal" | "plant" | "sneak" | "unsneak" | "hover" | "land" | "fly" | "anchor" | "unanchor" | "project" | "return" | "lookinto";
const BARE: Record<string, UndergroundVerb> = { "Sneak": "sneak", "Stop sneaking": "unsneak", "Fly": "hover", "Land": "land", "Plant an anchor": "anchor", "Return to Agartha": "return" };
const ONE: [
    RegExp,
    UndergroundVerb
][] = [
    [/^Pick pocket: (.+)$/, "steal"],
    [/^Fly to: (.+)$/, "fly"],
    [/^Fly the shaft to: (.+)$/, "fly"],
    [/^Drop anchor: (.+)$/, "unanchor"],
    [/^Project to: (.+)$/, "project"],
    [/^Look into: (.+)$/, "lookinto"],
];
export function undergroundVerb(name: string): UndergroundVerb | undefined {
    if (BARE[name])
        return BARE[name];
    for (const [shape, verb] of ONE)
        if (shape.test(name))
            return verb;
    if (/^Lift an item: .+$/.test(name))
        return "steal";
    if (/^Plant on .+?: .+$/.test(name))
        return "plant";
    if (/^[^:]+: .+$/.test(name))
        return "talk_to";
    return undefined;
}
export function commandWords(name: string): string {
    const bare = BARE[name];
    if (bare)
        return bare;
    for (const [shape, verb] of ONE) {
        const match = shape.exec(name);
        if (match)
            return `${verb} "${match[1]}"`;
    }
    const lift = /^Lift an item: (.+)$/.exec(name);
    if (lift)
        return `steal "${lift[1]}" "item"`;
    const plant = /^Plant on (.+?): (.+)$/.exec(name);
    if (plant)
        return `plant "${plant[1]}" "${plant[2]}"`;
    const said = /^([^:]+): (.+)$/.exec(name);
    if (said)
        return talkWords(said[1], said[2]);
    return `buy "${name}"`;
}
export function talkWords(who: string, line: string): string {
    return `talk_to "${who}" "${line}"`;
}
export function giveWords(who: string, item: string): string {
    return `give "${who}" "${item}"`;
}
export function useWords(thing: string, what?: string, amount?: number | string): string {
    return `use "${thing}"${what ? ` "${what}"` : ""}${amount === undefined ? "" : ` ${amount}`}`;
}
export function tradeWords(symbol: string, side: string, size?: number | string): string {
    return `trade "${symbol}" "${side}"${size === undefined ? "" : ` ${size}`}`;
}
export function counterNames(verb: UndergroundVerb, first = "", second = ""): string[] {
    switch (verb) {
        case "talk_to": return [`${first}: ${second}`];
        case "give": return [`${first}: ${second}`];
        case "steal": return second.trim() ? [`Lift an item: ${first}`] : [`Pick pocket: ${first}`];
        case "plant": return [`Plant on ${first}: ${second}`];
        case "sneak": return ["Sneak"];
        case "unsneak": return ["Stop sneaking"];
        case "hover": return ["Fly"];
        case "land": return ["Land"];
        case "fly": return [`Fly to: ${first}`, `Fly the shaft to: ${first}`];
        case "anchor": return ["Plant an anchor"];
        case "unanchor": return [`Drop anchor: ${first}`];
        case "project": return [`Project to: ${first}`];
        case "return": return ["Return to Agartha"];
        case "lookinto": return [`Look into: ${first}`];
    }
}
export function notForSaleText(verb: ActVerb): string {
    return `That is NOT for sale. Nothing to buy. Do it with ${verb}.`;
}
export function noSuchActText(verb: ActVerb, id: string): string {
    return `There is nothing called "${id}" to ${verb} here right now. Look: your room's description says what you can do and how.`;
}
