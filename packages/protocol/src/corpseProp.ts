import { registerCollectibles } from "./catalog.js";
import { CORPSE_PROP_WORDS } from "./corpsePropWords.js";
export const CORPSE_PROP_ITEM_ID = "cremier-corpse";
export const CORPSE_PROP_AGENT_ID = "a6603acf-20d9-44a2-a175-e448ecbc9089";
export const CORPSE_DRAGS_FILE_NAME = "corpse-drags.json";
export const CORPSE_WALK_LINE_MS = 30000;
export const CORPSE_WALK_LINE_PIXELS = 200;
const filled = (line: string, fill: Readonly<Record<string, string>>): string => line.replace(/\{(\w+)\}/g, (whole, name: string) => (name in fill ? fill[name] : whole));
export function corpsePropText(key: string, fill: Readonly<Record<string, string>> = {}): string {
    const line = CORPSE_PROP_WORDS[key];
    return typeof line === "string" ? filled(line, fill) : "";
}
export function corpsePropLines(key: string, fill: Readonly<Record<string, string>> = {}): string[] {
    const lines = CORPSE_PROP_WORDS[key];
    return (Array.isArray(lines) ? lines : []).map((line: string) => filled(line, fill));
}
export function corpsePropSentences(): string[] {
    return Object.entries(CORPSE_PROP_WORDS).filter(([key]) => !key.startsWith("item.") && !key.startsWith("bag.")).flatMap(([, line]) => (typeof line === "string" ? [line] : [...line]));
}
export interface DraggedCorpse {
    name: string;
    color: import("./index.js").AvatarColor;
    appearance: import("./index.js").AvatarAppearance;
    costume?: import("./doctor.js").Costume;
}
export const CORPSE_CHAIN_PIXELS = 84;
export interface CorpseDragRequest {
    out?: boolean;
}
export interface CorpseDragResponse {
    held: boolean;
    out: boolean;
}
registerCollectibles([{ id: CORPSE_PROP_ITEM_ID, name: corpsePropText("item.name") || "Cremier's corpse", kind: "collectible" }]);
