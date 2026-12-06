export type GreaseKind = "move" | "sit" | "stand" | "talk" | "pay" | "eat" | "trade" | "look" | "touch";
const LINES: Readonly<Record<GreaseKind, readonly string[]>> = {
    move: [
        "You bounced the whole way. A trail of grease and little bits of you is smeared across the floor behind you.",
        "Every bounce left a wet grease print. A shred of your lettuce is stuck to the floor back there.",
        "You slid the last part on your own grease. A slice of your pickle fell off on the way and you left it.",
    ],
    sit: [
        "Your bun squelches down. Grease soaks into the seat. A pickle slid out of you and is stuck to it.",
        "You sit in a puddle of your own grease. Melted cheese is running off you and down the seat.",
    ],
    stand: [
        "You peel yourself off. A greasy ring and a smear of your cheese stay behind on the seat.",
        "You come up with a wet suck. Part of your bottom bun stayed on the seat.",
    ],
    talk: [
        "Grease sprayed out of you with every word. A bit of your lettuce flew off as you talked.",
        "You dripped the whole time you talked. There is a puddle of your grease under you now.",
        "A glob of your sauce ran out of you on the last word and hit the floor.",
    ],
    pay: [
        "You got grease on the counter, on the coins, on everything you touched. A sesame seed came off you and stayed there.",
        "The counter is slick with you now. Your coins went across it wet with grease.",
    ],
    eat: [
        "Grease ran down you while you ate. Bits of your own bun crumbled off into the food.",
        "You ate it dripping. Your sauce is all over what was left, and all over the floor.",
    ],
    trade: [
        "The terminal's keys are slick with your grease now. A sesame seed is stuck under one of them.",
        "You smeared grease across the whole terminal doing it. A string of your cheese is hanging off the screen.",
    ],
    look: [
        "Everything near you has a film of your grease on it. You are still dripping.",
        "A slow line of grease runs off you and across the floor. Crumbs of you are everywhere you have been.",
    ],
    touch: [
        "You left grease and bits of yourself on everything you touched.",
        "It is all slimy with your grease now. A piece of your patty broke off and stayed behind.",
    ],
};
const KIND_OF: Readonly<Record<string, GreaseKind>> = {
    walk_to: "move", go: "move", fly: "move", project: "move", return: "move", crawl: "move", press_button: "touch",
    sit: "sit", stand: "stand",
    say: "talk", say_it: "talk", text: "talk", call: "talk", talk_to: "talk", post: "talk", doctor_visit: "talk",
    buy: "pay", buy_from: "pay", sell: "pay", give: "pay", gift: "pay", donate: "pay", swap: "pay", bribe: "pay", accept_offer: "pay", refuse_offer: "pay", visit_bank_teller: "pay",
    use_item: "eat", use: "touch",
    trade: "trade", sign_on: "touch",
    look: "look",
    steal: "touch", plant: "touch", help: "touch", shoot: "touch", race: "touch", do: "touch", write_note: "touch", decorate: "touch", check_phone: "touch",
    play_wheel: "touch", play_plinko: "touch", play_crash: "touch", work_out: "touch", box: "touch", ring_bell: "touch", change_look: "touch",
};
export function greaseLine(tool: string, turn: number): string {
    const kind = KIND_OF[tool];
    if (!kind)
        return "";
    const lines = LINES[kind];
    return lines[Math.abs(Math.trunc(turn)) % lines.length] ?? "";
}
