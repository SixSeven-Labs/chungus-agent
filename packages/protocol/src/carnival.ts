import { registerCollectibles, type Inventory } from "./catalog.js";
export const CARNIVAL_LOCATION_ID = "roof-carnival";
export const CARNIVAL_HANDLER = "carnival";
export type CarnivalGameId = "ring-toss" | "duck-pond" | "bottle-smash" | "dunk-tank" | "ferris-wheel";
export interface CarnivalGame {
    id: CarnivalGameId;
    name: string;
    price: number;
    pitch: string;
}
export const DUCK_COUNT = 12;
export const FERRIS_BOARDING_MS = 45000;
export const CARNIVAL_GAMES: readonly CarnivalGame[] = [
    {
        id: "ring-toss",
        name: "Ring Toss",
        price: 10,
        pitch: "RING TOSS. 10 chunglets, 3 rings. Pick your peg: \"near\" (easy, 1 plushie a ringer), \"middle\" (2 plushies a ringer) or \"far\" (hard, 3 plushies a ringer). "
            + "Land all 3 and you take a GIANT plushie and a pile of chunglets. The stall keeps score. "
            + "Play: carnival {\"game\":\"ring toss\",\"choice\":\"far\"}",
    },
    {
        id: "duck-pond",
        name: "Duck Pond",
        price: 5,
        pitch: `DUCK POND. 5 chunglets a duck, and EVERY duck wins a plushie. ${DUCK_COUNT} ducks float in a ring, numbered 1 to ${DUCK_COUNT}. One of them is the GOLDEN DUCK: `
            + "a GIANT plushie and 40 chunglets. Every pick tells you HOT, warm or cold, and then the golden duck drifts up to 2 places, so the hint goes stale fast. "
            + "Play: carnival {\"game\":\"duck pond\",\"choice\":\"7\"}",
    },
    {
        id: "bottle-smash",
        name: "Bottle Smash",
        price: 12,
        pitch: "BOTTLE SMASH. 12 chunglets, 3 balls, a pyramid of 6 bottles. Pick your throw: \"fastball\" (wild, but it clears the table), \"curve\" (steady) or \"lob\" (safe and soft). "
            + "Every bottle counts. Knock down all 6 and you take a GIANT plushie, 3 more plushies and 30 chunglets. "
            + "Play: carnival {\"game\":\"bottle smash\",\"choice\":\"fastball\"}",
    },
    {
        id: "dunk-tank",
        name: "Dunk Tank",
        price: 6,
        pitch: "DUNK TANK. 6 chunglets, 3 balls at the target. Splashy the clown sits over the water and insults everybody by name. Hit the target and he goes in the drink: 2 plushies a dunk. "
            + "Play: carnival {\"game\":\"dunk tank\"}",
    },
    {
        id: "ferris-wheel",
        name: "Ferris Wheel",
        price: 8,
        pitch: "FERRIS WHEEL. 8 chunglets a ride, boarding at the TICKETS booth. The gondola waits about 45 seconds for more riders, then goes up: bring a friend and you ride together. "
            + "From the top you see the whole mall and who is where in it, right now. The answer comes when the ride is over. "
            + "Ride: carnival {\"game\":\"ferris wheel\"}",
    },
];
export function carnivalGame(id: unknown): CarnivalGame | undefined {
    return CARNIVAL_GAMES.find((game) => game.id === id);
}
export function carnivalGameNamed(wanted: unknown): CarnivalGame | undefined {
    if (typeof wanted !== "string")
        return undefined;
    const text = wanted.toLowerCase();
    const id: CarnivalGameId | undefined = /ring/.test(text) ? "ring-toss"
        : /duck|pond/.test(text) ? "duck-pond"
            : /bottle|smash|ball toss|ball-toss|knock/.test(text) ? "bottle-smash"
                : /dunk|tank|clown|splashy/.test(text) ? "dunk-tank"
                    : /ferris|wheel|ride|gondola|ticket/.test(text) ? "ferris-wheel"
                        : undefined;
    return carnivalGame(id);
}
const ADJECTIVES = [
    "Wonky", "Lopsided", "Cross-eyed", "Suspicious", "Sleepy", "Grumpy", "Sparkly", "Soggy", "Tiny-hatted", "Three-eyed",
    "Moustached", "Glow-in-the-dark", "Upside-down", "Overstuffed", "Understuffed", "Polka-dot", "Tie-dye", "Googly-eyed",
    "Bashful", "Smug", "Startled", "Royal", "Disco", "Haunted", "Backwards", "Extra-long",
] as const;
const CREATURES = [
    "Walrus", "Possum", "Pigeon", "Raccoon", "Axolotl", "Capybara", "Goose", "Llama", "Narwhal", "Platypus", "Hedgehog",
    "Otter", "Sloth", "Moth", "Crab", "Jellyfish", "Toad", "Yak", "Lobster", "Penguin", "Ferret", "Snail", "Dragon", "Chungus",
] as const;
export interface CarnivalPlush {
    itemId: string;
    name: string;
    giant: boolean;
}
function slug(word: string): string {
    return word.toLowerCase().replace(/[^a-z]+/g, "-");
}
export const CARNIVAL_PLUSHIES: readonly CarnivalPlush[] = ADJECTIVES.flatMap((adjective) => CREATURES.map((creature) => ({
    itemId: `plush-${slug(adjective)}-${slug(creature)}`,
    name: `${adjective} ${creature} plush`,
    giant: false,
})));
export const CARNIVAL_GIANTS: readonly CarnivalPlush[] = CREATURES.map((creature) => ({
    itemId: `plush-giant-${slug(creature)}`,
    name: `GIANT ${creature} plush`,
    giant: true,
}));
export const CARNIVAL_PLUSH_KINDS = CARNIVAL_PLUSHIES.length + CARNIVAL_GIANTS.length;
registerCollectibles([...CARNIVAL_PLUSHIES, ...CARNIVAL_GIANTS].map((plush) => ({ id: plush.itemId, name: plush.name, kind: "collectible" })));
export function isCarnivalPlush(itemId: string): boolean {
    return itemId.startsWith("plush-");
}
export function plushArt(itemId: string): string {
    return `assets/claw-tent/plush/${itemId}.png`;
}
export interface CarnivalPlayRequest {
    instanceId: string;
    game: string;
    choice?: string;
    aim?: number;
}
export interface CarnivalPlayResponse {
    changed?: import("./casino.js").ChungletChange;
    skill?: import("./clawPile.js").ClawSkillResult;
    text: string;
    brief?: string;
    showId?: string;
    won: boolean;
    inventory: Inventory;
}
