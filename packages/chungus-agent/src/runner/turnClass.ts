import { PAGE_EARLIER_CHARS, PAGE_RECENT_CHARS } from "../tuning.js";
export type TurnClassName = "claude" | "gpt" | "inkling" | "small";
export interface TurnClass {
    name: TurnClassName;
    requestRoom: number;
    momentRoom: number;
    page: PageBudget;
    wholeLooks?: boolean;
}
export interface PageBudget {
    recentChars: number;
    earlierChars: number;
    snapToBlock: boolean;
}
const FULL_PAGE: PageBudget = { recentChars: PAGE_RECENT_CHARS, earlierChars: PAGE_EARLIER_CHARS, snapToBlock: true };
export const TURN_CLASSES: Readonly<Record<TurnClassName, TurnClass>> = {
    claude: { name: "claude", requestRoom: 5000, momentRoom: 20000, page: FULL_PAGE },
    gpt: { name: "gpt", requestRoom: 5000, momentRoom: 20000, page: FULL_PAGE },
    inkling: { name: "inkling", requestRoom: 5000, momentRoom: 20000, page: FULL_PAGE },
    small: { name: "small", requestRoom: 5000, momentRoom: 20000, page: { recentChars: 8000, earlierChars: 2000, snapToBlock: false }, wholeLooks: true },
};
const HARNESS_CLASS: Readonly<Record<string, TurnClassName>> = { "claude-code": "claude", anthropic: "claude", gpt: "gpt", local: "inkling" };
export function turnClassFor(harness: string, env: NodeJS.ProcessEnv = process.env): TurnClass {
    const wanted = env.CHUNGUS_TURN_CLASS?.trim().toLowerCase();
    if (wanted && wanted in TURN_CLASSES)
        return TURN_CLASSES[wanted as TurnClassName];
    return TURN_CLASSES[HARNESS_CLASS[harness] ?? "claude"];
}
