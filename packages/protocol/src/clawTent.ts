import { registerCollectibles, type Inventory } from "./catalog.js";
export const CLAW_TENT_LOCATION_ID = "claw-tent";
export type TentRarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic" | "one-of-one";
export const TENT_RARITY_WORDS: Readonly<Record<TentRarity, string>> = {
    common: "Common",
    uncommon: "Uncommon",
    rare: "Rare",
    epic: "Epic",
    legendary: "LEGENDARY",
    mythic: "MYTHIC",
    "one-of-one": "ONE OF ONE",
};
export const TENT_RARITIES: readonly TentRarity[] = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "one-of-one"];
export type TentMachineId = "mega-zoo" | "mega-vault" | "mega-pot" | "mega-faithful" | "mega-museum" | "mega-ladder" | "mega-crown" | "gacha-critters" | "gacha-feast" | "gacha-scrapper";
export interface TentPrize {
    itemId: string;
    name: string;
    plain: string;
    rarity: TentRarity;
    chance: number;
    coins: number;
}
export interface TentMachine {
    id: TentMachineId;
    kind: "claw" | "gacha";
    name: string;
    price: number;
    pitch: string;
    hook: string;
    oddsRows: readonly (readonly [
        string,
        string
    ])[];
    choices?: readonly {
        label: string;
        value: string;
    }[];
    prizes: readonly TentPrize[];
    odds: Readonly<Partial<Record<TentRarity, number>>>;
}
function slug(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export function percentWords(percent: number): string {
    return String(Number(percent.toFixed(percent < 0.1 ? 4 : percent < 1 ? 3 : 2)));
}
function named(plain: string, rarity: TentRarity, chance: number | undefined): string {
    return chance === undefined ? `${plain} (${TENT_RARITY_WORDS[rarity]})` : `${plain} (${TENT_RARITY_WORDS[rarity]}, ${percentWords(chance)}% chance)`;
}
type Listed = readonly [
    rarity: TentRarity,
    plain: string,
    coins?: number
];
function prizes(machine: string, listed: readonly Listed[], tierPercent: Readonly<Partial<Record<TentRarity, number>>>): TentPrize[] {
    return listed.map(([rarity, plain, coins]) => {
        const tier = tierPercent[rarity];
        const chance = tier === undefined ? undefined : tier / listed.filter(([each]) => each === rarity).length;
        return { itemId: `tent-${machine}-${slug(plain)}`, name: named(plain, rarity, chance), plain, rarity, chance: chance ?? 0, coins: coins ?? 0 };
    });
}
function percentOf(odds: Readonly<Partial<Record<TentRarity, number>>>): Partial<Record<TentRarity, number>> {
    return Object.fromEntries(Object.entries(odds).map(([rarity, weight]) => [rarity, weight / 1000])) as Partial<Record<TentRarity, number>>;
}
const TIER_WORDS: Readonly<Record<TentRarity, string>> = {
    common: "A common prize", uncommon: "An uncommon prize", rare: "A rare prize", epic: "An epic prize",
    legendary: "A legendary prize", mythic: "A mythic prize", "one-of-one": "A one-of-one piece",
};
function oddsRowsOf(list: readonly TentPrize[], tierPercent: Readonly<Partial<Record<TentRarity, number>>>, nothing: number | undefined): [
    string,
    string
][] {
    const parts: [
        string,
        string
    ][] = [];
    if (nothing !== undefined && nothing > 0)
        parts.push(["Nothing", `${percentWords(nothing)}%`]);
    for (const rarity of TENT_RARITIES) {
        const tier = tierPercent[rarity];
        if (tier === undefined)
            continue;
        const inTier = list.filter((prize) => prize.rarity === rarity);
        if (rarity === "legendary" || rarity === "mythic")
            parts.push(...inTier.map((prize): [
                string,
                string
            ] => [`The ${prize.plain.replace(/^The /, "")}`, `${percentWords(prize.chance)}%`]));
        else
            parts.push([TIER_WORDS[rarity], `${percentWords(tier)}%`]);
    }
    return parts;
}
export const LADDER_RUNGS: readonly {
    hold: number;
    rarity: TentRarity;
}[] = [
    { hold: 60, rarity: "common" },
    { hold: 55, rarity: "uncommon" },
    { hold: 50, rarity: "rare" },
    { hold: 40, rarity: "epic" },
    { hold: 30, rarity: "legendary" },
    { hold: 10, rarity: "mythic" },
];
export const FAITHFUL_TIERS: readonly {
    pressure: number;
    rarity: TentRarity;
}[] = [
    { pressure: 30, rarity: "mythic" },
    { pressure: 15, rarity: "legendary" },
    { pressure: 10, rarity: "epic" },
    { pressure: 6, rarity: "rare" },
    { pressure: 3, rarity: "uncommon" },
    { pressure: 0, rarity: "common" },
];
export const FAITHFUL_BURST_PERCENT = 15;
export const POT_START = 300;
export const POT_FEED = 12;
export const POT_TOP_BONUS = 5000;
export const CROWN_TRIBUTE = 5;
export const ZOO_BONUS = 1000;
export const SHINY_ONE_IN = 40;
export const SCRAPPER_EATS = 5;
export const FEAST_PULLS = 10;
const call = (game: string, choice?: string): string => `carnival {"game":"${game}"${choice ? `,"choice":"${choice}"` : ""}}`;
interface Plan {
    id: TentMachineId;
    kind: "claw" | "gacha";
    name: string;
    price: number;
    hook: string;
    play: string;
    odds: Readonly<Partial<Record<TentRarity, number>>>;
    tierPercent?: Readonly<Partial<Record<TentRarity, number>>>;
    oddsRows?: readonly (readonly [
        string,
        string
    ])[];
    choices?: readonly {
        label: string;
        value: string;
    }[];
    listed: readonly Listed[];
}
function build(plan: Plan): TentMachine {
    const tierPercent = plan.tierPercent ?? percentOf(plan.odds);
    const list = prizes(plan.id.replace(/^mega-|^gacha-/, ""), plan.listed, tierPercent);
    const hit = Object.values(plan.odds).reduce((sum, weight) => sum + (weight ?? 0), 0) / 1000;
    const oddsRows = plan.oddsRows ?? oddsRowsOf(list, tierPercent, plan.kind === "gacha" ? undefined : 100 - hit);
    const odds = `The odds: ${oddsRows.map(([name, number]) => `${name} ${number}.`).join(" ")}`;
    return {
        id: plan.id, kind: plan.kind, name: plan.name, price: plan.price, odds: plan.odds, prizes: list, hook: plan.hook, oddsRows,
        ...(plan.choices ? { choices: plan.choices } : {}),
        pitch: `${plan.hook} ${odds} Play: ${plan.play}`,
    };
}
const LADDER_PERCENT: Partial<Record<TentRarity, number>> = {};
LADDER_RUNGS.reduce((reach, rung) => {
    const here = reach * rung.hold / 100;
    LADDER_PERCENT[rung.rarity] = here * 100;
    return here;
}, 1);
const FAITHFUL_PERCENT: Partial<Record<TentRarity, number>> = Object.fromEntries(FAITHFUL_TIERS.map((tier) => [tier.rarity, 100 * (1 - FAITHFUL_BURST_PERCENT / 100) ** tier.pressure]));
const rungRows = LADDER_RUNGS.map((rung, index): [
    string,
    string
] => [`Rung ${index + 1}, ${TIER_WORDS[rung.rarity].toLowerCase()}`, `${percentWords(LADDER_PERCENT[rung.rarity] ?? 0)}%`]);
const pressureRows = [...FAITHFUL_TIERS].reverse().map((tier): [
    string,
    string
] => [`Pressure ${tier.pressure}, ${TIER_WORDS[tier.rarity].toLowerCase()}`, `${percentWords(FAITHFUL_PERCENT[tier.rarity] ?? 0)}% to get there`]);
export const TENT_MACHINES: readonly TentMachine[] = [
    build({
        id: "mega-zoo", kind: "claw", name: "The Zoo", price: 10,
        hook: "MEGA CLAW MACHINE 1, THE ZOO. 10 chunglets a grab. 16 animals, each sewn from a different cloth. "
            + `Collect all 16 and the keeper pays you ${ZOO_BONUS} chunglets and the MYTHIC Zookeeper's Cap, which is won no other way. Every grab tells you which animals you still miss.`,
        play: call("zoo"),
        odds: { common: 45000, uncommon: 19500, rare: 7500, epic: 2475, legendary: 525 },
        listed: [
            ["common", "Felt Zebra"], ["common", "Corduroy Hippo"], ["common", "Denim Giraffe"], ["common", "Terrycloth Flamingo"], ["common", "Fleece Lemur"], ["common", "Burlap Warthog"],
            ["uncommon", "Velvet Red Panda"], ["uncommon", "Quilted Tapir"], ["uncommon", "Tweed Okapi"], ["uncommon", "Knitted Pangolin"],
            ["rare", "Silk Snow Leopard"], ["rare", "Cashmere Sea Otter"], ["rare", "Mohair Musk Ox"],
            ["epic", "Sequin Peacock"], ["epic", "Brocade Clouded Leopard"],
            ["legendary", "Spun-Gold Lion"],
            ["mythic", "Zookeeper's Cap"],
        ],
    }),
    build({
        id: "mega-vault", kind: "claw", name: "The Vault", price: 60,
        hook: "MEGA CLAW MACHINE 2, THE VAULT. 60 chunglets a grab. Every prize in it pays chunglets the second it drops, and you keep the prize too: "
            + "Roll of Coins 40, Money Clip 60, Cash Brick 200, Silver Ingot 250, Gold Bar 600, Sack of Rubies 800, Platinum Brick 3,000, Big Diamond 12,000, Deed to the Mall 15,000, "
            + "and the Golden Dildo, the rarest prize in the whole mall: 50,000 chunglets.",
        play: call("vault"),
        odds: { common: 26000, uncommon: 6000, rare: 1600, epic: 350, legendary: 46, mythic: 5 },
        listed: [
            ["common", "Roll of Coins", 40], ["common", "Money Clip", 60],
            ["uncommon", "Cash Brick", 200], ["uncommon", "Silver Ingot", 250],
            ["rare", "Gold Bar", 600], ["rare", "Sack of Rubies", 800],
            ["epic", "Platinum Brick", 3000],
            ["legendary", "Big Diamond", 12000], ["legendary", "Deed to the Mall", 15000],
            ["mythic", "Golden Dildo", 50000],
        ],
    }),
    build({
        id: "mega-pot", kind: "claw", name: "The Big Pot", price: 20,
        hook: `MEGA CLAW MACHINE 3, THE BIG POT. 20 chunglets a grab, and ${POT_FEED} of them go into the pot on its sign, from EVERY grab by EVERYBODY. The pot only grows until somebody takes it. `
            + `The Star of Chungus takes the WHOLE pot. The Golden Buttplug takes the whole pot and ${POT_TOP_BONUS} chunglets on top. The pot right now is in this room's description.`,
        play: call("big pot"),
        odds: { common: 28000, uncommon: 10000, rare: 4000, epic: 800, legendary: 200, mythic: 20 },
        listed: [
            ["common", "Glass Marble"], ["common", "Plastic Gem Ring"], ["common", "Lucky Penny in a Bottle"],
            ["uncommon", "Amethyst Chunk"], ["uncommon", "Lucky Star Token"],
            ["rare", "Sapphire Egg"], ["rare", "Opal Dice"],
            ["epic", "Fist-Sized Emerald"],
            ["legendary", "Star of Chungus"],
            ["mythic", "Golden Buttplug"],
        ],
    }),
    build({
        id: "mega-faithful", kind: "claw", name: "Old Faithful", price: 15,
        hook: "MEGA CLAW MACHINE 4, OLD FAITHFUL. 15 chunglets a pull, and YOU decide when it pays. It has a pressure gauge with your name on it, and it remembers you. "
            + "\"build\" adds 1 to your pressure. \"blow\" pays by your pressure, then your pressure is 0 again. "
            + `Every build has a ${FAITHFUL_BURST_PERCENT}% chance the boiler bursts and your pressure is gone. Brass Geyser and Old Faithful's Heart at 15, the Golden Anal Beads at 30. `
            + "Your pressure right now is in this room's description.",
        play: `${call("old faithful", "build")} or ${call("old faithful", "blow")}`,
        odds: {},
        tierPercent: FAITHFUL_PERCENT,
        oddsRows: pressureRows,
        choices: [{ label: "Build", value: "build" }, { label: "Blow", value: "blow" }],
        listed: [
            ["common", "Tin Wind-Up Mouse"], ["common", "Wooden Spinning Top"], ["common", "Rubber Bouncing Ball"],
            ["uncommon", "Brass Kazoo"], ["uncommon", "Clockwork Beetle"],
            ["rare", "Copper Diving Helmet"], ["rare", "Toy Steam Train"],
            ["epic", "Bear in the Red Bow Tie"], ["epic", "Whistle of the 9:15"],
            ["legendary", "Brass Geyser"], ["legendary", "Old Faithful's Heart"],
            ["mythic", "Golden Anal Beads"],
        ],
    }),
    build({
        id: "mega-museum", kind: "claw", name: "The Museum Case", price: 40,
        hook: "MEGA CLAW MACHINE 5, THE MUSEUM CASE. 40 chunglets a grab. Twelve pieces behind the velvet rope, and each one exists ONCE in the whole mall. "
            + "When somebody wins a piece it is gone from the case for good, and the plaque names who holds it. After that the only way to own one is to deal for it. "
            + "What is left in the case right now is in this room's description.",
        play: call("museum"),
        odds: { "one-of-one": 4000, common: 40000 },
        oddsRows: [["Nothing", "56%"], ["A gift-shop postcard", "40%"], ["A one-of-one piece, while any are left", "4%"], ["Each piece", "0.333%"]],
        listed: [
            ["common", "Gift Shop Postcard"],
            ["one-of-one", "The First Chungball"], ["one-of-one", "Officer Bead's Spare Whistle"], ["one-of-one", "The Original Food Court Tray"],
            ["one-of-one", "A Brick From The Clink"], ["one-of-one", "Elevator Button 13"], ["one-of-one", "Signed Photo of Splashy, Dry"],
            ["one-of-one", "The Mall's First Receipt"], ["one-of-one", "The Golden Mop"], ["one-of-one", "The Founder's Left Heely"],
            ["one-of-one", "Map of the Mall Before the Mall"], ["one-of-one", "Blue Ribbon From the First Bout"], ["one-of-one", "Carnival Ticket No. 1"],
        ],
    }),
    build({
        id: "mega-ladder", kind: "claw", name: "The Ladder", price: 25,
        hook: "MEGA CLAW MACHINE 6, THE LADDER. 25 chunglets a grab, and YOU pick the odds. Say how many rungs the claw climbs, 1 to 6, before it lets go. "
            + "The claw has to hold through every rung on the way. Slip anywhere and you get nothing. At the top, rung 6: The Whole Moon or the Golden Strap-On.",
        play: call("ladder", "4"),
        odds: {},
        tierPercent: LADDER_PERCENT,
        oddsRows: rungRows,
        choices: [3, 1, 2, 4, 5, 6].map((rung) => ({ label: `Rung ${rung}`, value: String(rung) })),
        listed: [
            ["common", "Glow Star Sticker"], ["common", "Paper Rocket"],
            ["uncommon", "Freeze-Dried Ice Cream"], ["uncommon", "Plush Comet"],
            ["rare", "Ringed Planet Lamp"], ["rare", "Moon Rock"],
            ["epic", "Astronaut's Left Glove"], ["epic", "Flag From the Top"],
            ["legendary", "Silver Rocket"],
            ["mythic", "The Whole Moon"], ["mythic", "Golden Strap-On"],
        ],
    }),
    build({
        id: "mega-crown", kind: "claw", name: "The Crown", price: 30,
        hook: "MEGA CLAW MACHINE 7, THE CROWN. 30 chunglets a grab. There is ONE Crown in the whole mall, and the claw takes it off the cushion or straight out of the Bag of whoever holds it. "
            + `While you hold the Crown, every grab anybody else makes here pays YOU ${CROWN_TRIBUTE} chunglets. Who holds the Crown right now is in this room's description.`,
        play: call("crown"),
        odds: { common: 22000, uncommon: 9000, rare: 3000, legendary: 100, mythic: 3000 },
        listed: [
            ["common", "Paper Crown"], ["common", "Jester's Bell"],
            ["uncommon", "Velvet Cushion"], ["uncommon", "Blank Royal Decree"],
            ["rare", "Replica Scepter"],
            ["legendary", "Golden Prostate Massager"],
            ["mythic", "The Crown"],
        ],
    }),
    build({
        id: "gacha-critters", kind: "gacha", name: "Capsule Critters", price: 12,
        hook: "GACHA 1, CAPSULE CRITTERS (the pink one). 12 chunglets a capsule, and a capsule ALWAYS has a critter in it. 18 critters. "
            + `And 1 capsule in ${SHINY_ONE_IN} comes out SHINY, whatever is in it: a second kind of every critter, 36 to collect, each shiny ${SHINY_ONE_IN} times rarer than the plain one.`,
        play: call("critters"),
        odds: { common: 70000, uncommon: 22000, rare: 6500, epic: 1300, legendary: 190, mythic: 10 },
        listed: [
            ["common", "Dust Bunny"], ["common", "Pocket Lint Golem"], ["common", "Sock Goblin"], ["common", "Crumb Mouse"], ["common", "Paperclip Snake"], ["common", "Button Beetle"],
            ["uncommon", "Teacup Octopus"], ["uncommon", "Matchbox Bat"], ["uncommon", "Thimble Turtle"], ["uncommon", "Eraser Axolotl"], ["uncommon", "Bottlecap Crab"],
            ["rare", "Snowglobe Whale"], ["rare", "Lantern Moth"], ["rare", "Jam-Jar Dragonfly"],
            ["epic", "Pocket-Watch Owl"], ["epic", "Inkwell Kraken"],
            ["legendary", "Moon-in-a-Marble Fox"],
            ["mythic", "The Capsule That Hatched"],
        ],
    }),
    build({
        id: "gacha-feast", kind: "gacha", name: "The Ten-Pull Feast", price: 100,
        hook: `GACHA 2, THE TEN-PULL FEAST (the teal one). 100 chunglets, and ${FEAST_PULLS} capsules drop at once. One of the ten is GUARANTEED rare or better, every time. Sixteen tiny meals. The odds are for each capsule.`,
        play: call("feast"),
        odds: { common: 60000, uncommon: 28000, rare: 9000, epic: 2500, legendary: 450, mythic: 50 },
        listed: [
            ["common", "Tiny Ramen Bowl"], ["common", "Tiny Corn Dog"], ["common", "Tiny Soda Cup"], ["common", "Tiny Fry Basket"], ["common", "Tiny Pretzel"],
            ["uncommon", "Tiny Funnel Cake"], ["uncommon", "Tiny Fried Twinkie"], ["uncommon", "Tiny Rib Rack"], ["uncommon", "Tiny Bento"],
            ["rare", "Tiny Seven-Layer Cake"], ["rare", "Tiny Whole Pizza"], ["rare", "Tiny Lobster Dinner"],
            ["epic", "Tiny Chocolate Fountain"], ["epic", "Tiny Thanksgiving Table"],
            ["legendary", "Tiny All-You-Can-Eat Buffet"],
            ["mythic", "Tiny Golden Twinkie"],
        ],
    }),
    build({
        id: "gacha-scrapper", kind: "gacha", name: "The Scrapper", price: 0,
        hook: `GACHA 3, THE SCRAPPER (the patched one with the funnel). It does not take chunglets. It EATS ${SCRAPPER_EATS} carnival plushies out of your Bag, the ones the stalls next door hand out, `
            + "and it has the best table in the tent, with no common prize in it at all. Nine stitched-up monsters.",
        play: call("scrapper"),
        odds: { uncommon: 60000, rare: 30000, epic: 8500, legendary: 1400, mythic: 100 },
        listed: [
            ["uncommon", "Two-Headed Teddy"], ["uncommon", "Patchwork Rat"], ["uncommon", "Button-Eyed Crow"],
            ["rare", "Franken-Bunny"], ["rare", "Sock-Puppet Hydra"],
            ["epic", "Thing With Nine Zippers"], ["epic", "Quilt Golem"],
            ["legendary", "The Stitched King"],
            ["mythic", "Everything Bear"],
        ],
    }),
];
export function shinyOf(prize: TentPrize): TentPrize {
    const chance = prize.chance / SHINY_ONE_IN;
    return { ...prize, itemId: `${prize.itemId}-shiny`, name: named(`SHINY ${prize.plain}`, prize.rarity, chance), plain: `SHINY ${prize.plain}`, chance };
}
const CRITTERS = TENT_MACHINES.find((machine) => machine.id === "gacha-critters")?.prizes ?? [];
registerCollectibles([
    ...TENT_MACHINES.flatMap((machine) => machine.prizes),
    ...CRITTERS.map(shinyOf),
].map((prize) => ({ id: prize.itemId, name: prize.name, kind: "collectible" as const })));
export function tentMachine(id: unknown): TentMachine | undefined {
    return TENT_MACHINES.find((machine) => machine.id === id);
}
export function tentMachineNamed(wanted: unknown): TentMachine | undefined {
    if (typeof wanted !== "string")
        return undefined;
    const text = wanted.toLowerCase();
    const exact = tentMachine(text.trim());
    if (exact)
        return exact;
    const id: TentMachineId | undefined = /zoo/.test(text) ? "mega-zoo"
        : /vault/.test(text) ? "mega-vault"
            : /big pot|\bpot\b|jackpot/.test(text) ? "mega-pot"
                : /faithful|pressure|boiler/.test(text) ? "mega-faithful"
                    : /museum/.test(text) ? "mega-museum"
                        : /ladder|rung/.test(text) ? "mega-ladder"
                            : /crown/.test(text) ? "mega-crown"
                                : /critter/.test(text) ? "gacha-critters"
                                    : /feast|ten-pull|ten pull/.test(text) ? "gacha-feast"
                                        : /scrap/.test(text) ? "gacha-scrapper"
                                            : undefined;
    return tentMachine(id);
}
export function meansTheTent(wanted: unknown): boolean {
    return typeof wanted === "string" && /claw|gacha|gatcha|capsule|mega/i.test(wanted);
}
export function zooAnimals(): readonly TentPrize[] {
    return (TENT_MACHINES.find((machine) => machine.id === "mega-zoo")?.prizes ?? []).filter((prize) => prize.rarity !== "mythic");
}
export function zooMissing(items: readonly {
    itemId: string;
    quantity: number;
}[]): readonly TentPrize[] {
    return zooAnimals().filter((prize) => !items.some((entry) => entry.itemId === prize.itemId && entry.quantity > 0));
}
export function zooSignText(items: readonly {
    itemId: string;
    quantity: number;
}[], paid: boolean): string {
    const total = zooAnimals().length;
    const missing = zooMissing(items);
    if (missing.length > 0) {
        return `YOUR ZOO, counted from your Bag right now: you have ${total - missing.length} of ${total}. Still missing: ${missing.map((prize) => prize.plain).join(", ")}. This sign is ALWAYS right. Go by it, never by what you remember.`;
    }
    if (paid)
        return `YOUR ZOO: ALL ${total}. DONE. The keeper already paid you for the set.`;
    return `YOUR ZOO: you have ALL ${total}. Grab at The Zoo one more time and the keeper pays you ${ZOO_BONUS} chunglets and the Zookeeper's Cap.`;
}
export function isTentPrize(itemId: string): boolean {
    return itemId.startsWith("tent-");
}
export function tentPrizeArt(itemId: string): string {
    return `assets/claw-tent/prizes/${itemId}.png`;
}
export interface TentPlayResponse {
    text: string;
    brief?: string;
    showId?: string;
    won: boolean;
    inventory: Inventory;
}
