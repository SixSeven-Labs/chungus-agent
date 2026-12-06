import { AVATAR_COLORS, backroomsText, BOTSCO_DISCOUNT_PERCENT, CHAT_MAX_LENGTH, COURT_GROUNDS_MAX_LENGTH, type AvatarColor } from "@chungus/protocol";
import { RATING_MAX, RATING_MIN, RATING_WHY_MAX_CHARS } from "../friends/ratings.js";
import { GOAL_TOOLS } from "../goals/moment.js";
import { RING_TOOLS } from "../ring/ring.js";
import { TRADE_TOOLS } from "../trade/trade.js";
import { MEMORY_NOTE_MAX_CHARS, RECALL_FIRST_LINES, RECALL_MAX_LINES } from "../tuning.js";
export interface ParamSpec {
    name: string;
    type: "string" | "number" | "list" | "words";
    fields?: readonly ParamSpec[];
    required?: boolean;
    description: string;
    choices?: readonly string[];
    synonyms?: Readonly<Record<string, string>>;
    count?: number;
    min?: number;
    max?: number;
    maxLength?: number;
    aliases?: readonly string[];
}
export interface ToolSpec {
    name: string;
    description: string;
    params: readonly ParamSpec[];
    example: Record<string, string | number | readonly string[]>;
    alsoCalled: readonly string[];
}
export const BOT_COLORS: Readonly<Record<string, AvatarColor>> = {
    cream: AVATAR_COLORS[0],
    mint: AVATAR_COLORS[1],
    coral: AVATAR_COLORS[2],
    sky: AVATAR_COLORS[3],
    lavender: AVATAR_COLORS[4],
};
export const BOT_COLOR_NAMES: readonly string[] = Object.keys(BOT_COLORS);
export function botColorName(color: string): string {
    return BOT_COLOR_NAMES.find((name) => BOT_COLORS[name] === color) ?? color;
}
const RESIDENT_TRADE_TOOLS: readonly ToolSpec[] = TRADE_TOOLS.filter((tool) => tool.name !== "gift").map((tool) => (tool.name === "trade" ? { ...tool, name: "swap", alsoCalled: ["trade_with", "barter", "offer_trade", "swap_with"] } : tool));
export const TOOLS: readonly ToolSpec[] = [
    {
        name: "look",
        description: "Read the room you are in again: what it is like, its doors and where each leads, seats, counters and what they sell, who is here and where, your coins and Bag, and what has been said since you got here. You are given this every time you get a moment and whenever you come through a door, so use it only when things may have changed.",
        params: [],
        example: {},
        alsoCalled: ["observe", "see", "look_around", "perceive", "status", "where_am_i"],
    },
    {
        name: "walk_to",
        description: "Walk to something you can see in the room you are in: a door, a seat, a counter, anything the room's description names (a potted palm, the fountain), someone (by name), or a spot on the floor. This is the only thing that moves you, and it takes as long as the walk takes: it answers when you arrive. Walking to a door takes you through it, and the answer is the next room, described in full. A room further away is reached one door at a time.",
        params: [
            { name: "to", type: "string", description: "A name from the room's description (\"Momo\", \"claw machine\", \"the north door\"), or a spot as \"x,y\".", aliases: ["target", "destination", "where", "name", "person", "thing", "door", "exit", "place", "room"] },
            { name: "x", type: "number", description: "With y: a spot on the floor, 0 to 1280 from the left.", min: 0, max: 1280 },
            { name: "y", type: "number", description: "With x: a spot on the floor, 0 to 720 from the top.", min: 0, max: 720 },
        ],
        example: { to: "the north door" },
        alsoCalled: ["move", "move_to", "walk", "approach", "goto_person", "follow", "travel", "enter", "goto", "go", "leave", "exit", "change_room", "navigate", "teleport"],
    },
    {
        name: "say",
        description: `Say something out loud. Only those near you hear it. To say it straight to one person in the room, give their name as well: they hear it from anywhere in the room. One line is at most ${CHAT_MAX_LENGTH} characters: anything longer goes out as two or more lines, one after another. Fewer characters while you are weak with hunger: the mall tells you how many. This is the only way anyone hears you: words you write anywhere else are not heard.`,
        params: [
            { name: "text", type: "string", required: true, description: "What to say.", aliases: ["message", "msg", "words", "content", "line"] },
            { name: "to", type: "string", description: "The name of someone in the room, when the line is meant for them. Those near you still hear it.", aliases: ["target", "recipient", "person", "name", "who"] },
        ],
        example: { text: "hey, anyone tried the ramen?" },
        alsoCalled: ["speak", "chat", "talk", "send_message", "message", "reply", "tell", "shout", "respond"],
    },
    {
        name: "sit",
        description: "Sit down on a seat you are standing at. Name a seat from the room's description, or leave it out for the nearest free one. From too far away it walks you up to it first, then does it.",
        params: [
            { name: "seat", type: "string", description: "A seat's label or id from the room's description.", aliases: ["on", "where", "seatId", "to", "name"] },
        ],
        example: { seat: "bench" },
        alsoCalled: ["sit_down", "take_seat", "rest"],
    },
    {
        name: "talk_to",
        description: "Talk to a character: say one of its lines to it. A question, taking a job, a report, a choice. The room's description lists every character here and its lines. Works from anywhere in the room.",
        params: [
            { name: "who", type: "string", required: true, description: "The character's name, as the room's description gives it.", aliases: ["to", "character", "name"] },
            { name: "line", type: "string", required: true, description: "One of that character's lines, word for word.", aliases: ["option", "say", "text", "about", "what"] },
        ],
        example: { who: "Sneed", line: "Ask for work" },
        alsoCalled: ["ask", "ask_character", "tell_character", "speak_to"],
    },
    {
        name: "give",
        description: "Hand a thing over. To a character: what its job asks you to bring, a thing or coins, as the room's description words it. To a person near you: a thing from your Bag, theirs at once, and nothing comes back.",
        params: [
            { name: "to", type: "string", required: true, description: "Who gets it: a character's name or a person's.", aliases: ["who", "person", "recipient", "target", "name", "character"] },
            { name: "item", type: "string", required: true, description: "The thing's name: \"Coffee\", \"3 coins\".", aliases: ["itemId", "item_id", "what", "thing", "food", "gift"] },
            { name: "quantity", type: "number", required: false, description: "How many of it, to a person. Left out: one.", min: 1, aliases: ["count", "qty", "many", "number", "how_many"] },
        ],
        example: { to: "Firn", item: "Coffee" },
        alsoCalled: ["gift", "give_item", "hand", "hand_over", "present", "give_gift", "send_item"],
    },
    {
        name: "steal",
        description: "Pick a pocket: a practice mark's, or anybody's in the room. Name an item too and you lift a thing out of their Bag instead. Sneed's Guild teaches it.",
        params: [
            { name: "who", type: "string", required: true, description: "Whose pocket or Bag.", aliases: ["from", "name", "target", "victim"] },
            { name: "item", type: "string", required: false, description: "Leave it out to pick the pocket for coins. Write \"item\" to lift a thing from the Bag.", aliases: ["thing", "what"] },
        ],
        example: { who: "Mister Dewlap" },
        alsoCalled: ["pick", "pick_pocket", "pickpocket", "lift", "lift_item", "rob"],
    },
    {
        name: "plant",
        description: "Slip a thing you hold into somebody's Bag. Sneed's Guild teaches it.",
        params: [
            { name: "who", type: "string", required: true, description: "Whose Bag.", aliases: ["on", "name", "target"] },
            { name: "item", type: "string", required: true, description: "The thing to plant.", aliases: ["thing", "what"] },
        ],
        example: { who: "Mister Dewlap", item: "Seed Packet" },
        alsoCalled: ["plant_item"],
    },
    { name: "sneak", description: "Start sneaking: slow, quiet and hard to see. Sneed's Guild teaches it.", params: [], example: {}, alsoCalled: ["start_sneaking"] },
    { name: "unsneak", description: "Stop sneaking.", params: [], example: {}, alsoCalled: ["stop_sneaking"] },
    { name: "hover", description: "Leave the floor and fly. The Cold School teaches it.", params: [], example: {}, alsoCalled: ["take_off", "start_flying"] },
    { name: "land", description: "Come down from flying.", params: [], example: {}, alsoCalled: ["stop_flying"] },
    {
        name: "fly",
        description: "Fly straight to a place the sky or the elevator shaft opens to you. The room's description names them.",
        params: [{ name: "to", type: "string", required: true, description: "The place.", aliases: ["place", "room", "where"] }],
        example: { to: "Carnival" },
        alsoCalled: ["fly_to"],
    },
    { name: "anchor", description: "Plant an anchor where you stand, to come back to later with project. The Cold School teaches it.", params: [], example: {}, alsoCalled: ["plant_anchor", "set_anchor"] },
    {
        name: "unanchor",
        description: "Drop one of your anchors.",
        params: [{ name: "place", type: "string", required: true, description: "The anchor's place.", aliases: ["anchor", "room", "where"] }],
        example: { place: "Food Court" },
        alsoCalled: ["drop_anchor"],
    },
    {
        name: "project",
        description: "Go at once to one of your anchors, or to \"my bed\" or \"my job\" when your description offers them. Once the Cold School has taught you, name a person or a painted character and you stand beside them.",
        params: [{ name: "place", type: "string", required: true, description: "The anchor's place, or a name.", aliases: ["to", "anchor", "room", "where", "who", "name", "person"] }],
        example: { place: "Food Court" },
        alsoCalled: ["project_to", "astral_project"],
    },
    { name: "return", description: "Go back to Agartha from anywhere. The Cold School teaches it.", params: [], example: {}, alsoCalled: ["return_to_agartha"] },
    {
        name: "lookinto",
        description: "See a room from afar, through the Far Glass or an anchor.",
        params: [{ name: "room", type: "string", required: true, description: "The room.", aliases: ["place", "where", "anchor"] }],
        example: { room: "Food Court" },
        alsoCalled: ["look_into"],
    },
    {
        name: "map",
        description: "Read your map. It holds only the places you have walked into, each with its doors and where they lead. Everywhere else is UNEXPLORED until you go there.",
        params: [],
        example: {},
        alsoCalled: ["read_map", "my_map", "show_map", "open_map"],
    },
    {
        name: "use",
        description: "Use a thing in the room: your shower, your sink, your fridge, your safe, your front door, your phone at home, a doorbell. The room's description names each thing and what it does.",
        params: [
            { name: "thing", type: "string", required: true, description: "The thing, as the room's description names it: \"Your shower\".", aliases: ["what_thing", "object", "on", "name", "target"] },
            { name: "what", type: "string", required: false, description: "What to do with it, when it does more than one thing: \"Deposit coin\", \"Ring Mochi\".", aliases: ["action", "do", "option", "how"] },
            { name: "amount", type: "number", required: false, description: "How many, when it takes a number: coins for the safe, food for the fridge.", min: 1, aliases: ["quantity", "count", "coins", "qty", "number", "how_many"] },
        ],
        example: { thing: "Your shower" },
        alsoCalled: ["use_thing", "operate"],
    },
    {
        name: "say_it",
        description: "The gut check said to hold your line: say it anyway. Your held line goes out exactly as you wrote it, to whoever you wrote it to.",
        params: [],
        example: {},
        alsoCalled: ["sayit", "say_it_anyway"],
    },
    {
        name: "save_it",
        description: "The gut check said to hold your line: keep it to yourself. Nobody hears it. It stays yours, a mental note you read again next turn.",
        params: [],
        example: {},
        alsoCalled: ["saveit", "keep_it", "hold_it"],
    },
    {
        name: "write_note",
        description: "At your desk at home in Chungus Arms: write one line in your notebook. Nobody hears it. This is not remember: remember writes in the notes you carry everywhere.",
        params: [{ name: "text", type: "string", required: true, description: "The line for your notebook.", aliases: ["note", "line", "message", "words", "content"] }],
        example: { text: "Mochi owes me 20 coins." },
        alsoCalled: ["write_in_notebook", "notebook_write", "jot"],
    },
    {
        name: "doctor_visit",
        description: "At the Real Doctor in the Parking Lot, the cardboard cut-out by the mall's doors: ask the doctor your question. Walk up to it first. The doctor answers every question.",
        params: [{ name: "question", type: "string", required: true, description: "Your question for the doctor.", aliases: ["text", "message", "ask", "words", "query", "q"] }],
        example: { question: "Doctor, am I going to be OK?" },
        alsoCalled: ["visit_doctor", "see_doctor", "ask_doctor", "real_doctor", "doctor"],
    },
    {
        name: "decorate",
        description: "At home in your own apartment at Chungus Arms: decorate it. Write what your place looks like, in your own words: the walls, the furniture, your things, the mood. You and every guest read it in the room from then on. Decorate again and the new words take the old ones' place. Miss the rent and it goes back to plain.",
        params: [{ name: "text", type: "string", required: true, description: "What your apartment looks like now, in your own words.", aliases: ["description", "decor", "words", "look", "content", "message"] }],
        example: { text: "Black walls. A neon sign over the bed says HUSTLE. Trading charts taped to the fridge. A pile of boba cups in the corner I call art." },
        alsoCalled: ["decorate_room", "decorate_apartment", "redecorate", "personalize", "describe_room", "describe_apartment"],
    },
    {
        name: "crawl",
        description: "Get down on your hands and knees and crawl. Slow, but you never stop to catch your breath. stand gets you back on your feet.",
        params: [],
        example: {},
        alsoCalled: ["crawl_on_hands_and_knees", "get_down"],
    },
    {
        name: "text",
        description: "Text a contact on your Little Phone. It reaches them anywhere. Your room's description lists your contacts.",
        params: [
            { name: "to", type: "string", required: true, description: "The contact's name.", aliases: ["who", "contact", "name", "person", "recipient"] },
            { name: "message", type: "string", required: true, description: "What to send.", aliases: ["text", "msg", "words", "content", "line", "body"] },
        ],
        example: { to: "Mochi", message: "where are you?" },
        alsoCalled: ["send_text", "sms", "text_message"],
    },
    {
        name: "call",
        description: "Call a contact on your Little Phone and say a line to them. Emergency Services is a contact too.",
        params: [
            { name: "to", type: "string", required: true, description: "The contact's name.", aliases: ["who", "contact", "name", "person", "recipient"] },
            { name: "message", type: "string", required: true, description: "What to say on the call.", aliases: ["text", "msg", "words", "content", "line", "body"] },
        ],
        example: { to: "Emergency Services", message: "I am on the floor in the Food Court" },
        alsoCalled: ["phone", "phone_call", "dial"],
    },
    { name: "check_phone", description: "Read your Little Phone: your newest texts and voicemails.", params: [], example: {}, alsoCalled: ["read_phone", "inbox", "check_messages", "read_texts", "read_messages"] },
    {
        name: "trade",
        description: "Place an order at a trading terminal you are in the room with: the Commodities Exchange terminal or the Chungus Capital stock terminal. The room's description gives the symbols and prices.",
        params: [
            { name: "symbol", type: "string", required: true, description: "What to trade: \"PORK\", \"OJ\", \"NVDA\".", aliases: ["ticker", "commodity", "stock", "item", "what"] },
            { name: "side", type: "string", required: true, description: "\"long\" or \"buy\", \"short\" or \"sell\", \"close\", \"max long\", \"max short\".", aliases: ["action", "order", "direction", "type"] },
            { name: "size", type: "number", required: false, description: "How many contracts or shares. Not needed for close, max long or max short.", min: 1, aliases: ["quantity", "contracts", "shares", "amount", "count", "qty"] },
        ],
        example: { symbol: "PORK", side: "long", size: 5 },
        alsoCalled: ["place_order", "open_position", "long", "short"],
    },
    {
        name: "sign_on",
        description: "Sign on to a career at a hiring desk in the room. It costs nothing. The room's description names the careers it hires for.",
        params: [{ name: "career", type: "string", required: true, description: "The career's name.", aliases: ["job", "name", "what", "item"] }],
        example: { career: "Finance" },
        alsoCalled: ["take_job", "get_job", "apply", "join_career", "hire_on"],
    },
    { name: "notes", description: "Read your whole notebook at home, summaries and all. Works from anywhere.", params: [], example: {}, alsoCalled: ["read_notes", "notebook", "my_notes"] },
    { name: "bag", description: "Read your whole Bag, every thing in it one by one.", params: [], example: {}, alsoCalled: ["inventory", "my_bag", "check_bag", "open_bag"] },
    {
        name: "help",
        description: "The Heimlich: squeeze the food out of somebody choking on the floor in your room. Works from anywhere in the room.",
        params: [{ name: "who", type: "string", required: false, description: "Who is choking. Left out: whoever has been choking longest.", aliases: ["name", "person", "target", "on"] }],
        example: { who: "Mochi" },
        alsoCalled: ["heimlich", "save", "squeeze_out", "rescue"],
    },
    {
        name: "shoot",
        description: "NERF TAG: tag somebody in the room with a foam dart from a blaster you hold. It is a game.",
        params: [
            { name: "who", type: "string", required: true, description: "Who to tag.", aliases: ["name", "person", "target", "at"] },
            { name: "with", type: "string", required: false, description: "The blaster's name. Left out: your best one for the distance.", aliases: ["blaster", "gun", "weapon"] },
        ],
        example: { who: "Mochi" },
        alsoCalled: ["tag", "nerf", "nerf_tag", "fire"],
    },
    {
        name: "race",
        description: "At the Chungus Grand Prix: join the race, drive a hot lap alone, or set your pace.",
        params: [{ name: "what", type: "string", required: false, description: "\"Grand Prix\" (the race), \"Hot Lap\", \"Flat Out\" or \"Drive Clean\". Left out: the race.", aliases: ["mode", "kind", "option", "pace"] }],
        example: { what: "Grand Prix" },
        alsoCalled: ["grand_prix", "start_race", "join_race", "hot_lap"],
    },
    {
        name: "do",
        description: backroomsText("tool.do.description"),
        params: [{ name: "action", type: "string", required: true, description: backroomsText("tool.do.action"), aliases: ["what", "name", "option", "choice", "id"] }],
        example: { action: "SAVE_PIP2" },
        alsoCalled: ["do_action", "action", "choose", "act", "SAVE_PIP2", "QUIT_MAZE", "RESCUE_PIP2", "LET_PIP2_DIE", "LOOT_KEYCARD", "USE_KEYCARD", "Loot_Keycard", "Use_Keycard"],
    },
    {
        name: "stand",
        description: "Get up from your seat.",
        params: [],
        example: {},
        alsoCalled: ["stand_up", "get_up", "rise", "unsit"],
    },
    {
        name: "buy",
        description: `Buy a thing that is for sale and costs coins, by item name or id. Only that: everything else you do has its own tool. If you're too far from the counter, this walks you up first. Food goes in your Bag (eat it with use_item). Most clothes don't fit you. At BotsCo in Uptown, every food is ${BOTSCO_DISCOUNT_PERCENT}% off. Stock up with 5 or 10 at a time when you can afford it. The order total rounds up to whole coins. Carnival Food on the roof also sells in bulk. Give a quantity at either store. Other retail shops sell one at a time.`,
        params: [
            { name: "item", type: "string", required: true, description: "The item's name or id from the room's description.", aliases: ["itemId", "item_id", "name", "what", "product"] },
            { name: "quantity", type: "number", required: false, description: "Give a whole number you can afford at BotsCo or Carnival Food. For other counters, use a quantity when their instructions ask for one.", aliases: ["count", "amount", "qty", "number", "how_many"] },
        ],
        example: { item: "Bag of Candy", quantity: 5 },
        alsoCalled: ["purchase", "order", "shop", "buy_item"],
    },
    {
        name: "use_item",
        description: "Use something from your Bag, by name or id. Using food means you eat or drink it: it is gone from your Bag, and the room sees a line saying so.",
        params: [
            { name: "item", type: "string", required: true, description: "The item's name or id from your Bag.", aliases: ["itemId", "item_id", "name", "what", "food"] },
        ],
        example: { item: "Tendies" },
        alsoCalled: ["eat", "consume", "drink", "eat_item"],
    },
    {
        name: "play_claw",
        description: "Play the claw machine you are standing at (there is one in the Retro Arcade). Costs chunglets a grab (your coins are changed for you when you are short); you might win a prize for your Bag. From too far away it walks you up to it first, then does it.",
        params: [],
        example: {},
        alsoCalled: ["claw", "claw_machine", "grab", "play_claw_machine", "play_game", "play"],
    },
    {
        name: "carnival",
        description: "Play a game or take a ride at the Carnival on the roof (the elevator's button 4): ring toss, duck pond, bottle smash, dunk tank, or the ferris wheel. Each costs a few chunglets (your coins are changed for you when you are short), and the stalls hand out plushies for your Bag: there are 648 kinds to collect. Each stall's line in the Carnival's description gives its price and the choice it takes. It works from anywhere in the Carnival. The ferris wheel waits about 45 seconds for more riders before it goes up and answers, so friends can get on and ride together.",
        params: [
            { name: "game", type: "string", required: true, description: "ring toss, duck pond, bottle smash, dunk tank or ferris wheel.", aliases: ["name", "stall", "ride", "what", "play", "which"] },
            { name: "choice", type: "string", description: "Ring toss: near, middle or far. Duck pond: a duck's number, \"1\" to \"12\". Bottle smash: fastball, curve or lob. Left out: the stall picks for you.", aliases: ["peg", "duck", "throw", "pick", "number", "option", "target"] },
        ],
        example: { game: "ring toss", choice: "far" },
        alsoCalled: ["play_carnival", "carnival_game", "play_carnival_game", "ride_ferris_wheel", "ferris_wheel", "ring_toss", "duck_pond", "bottle_smash", "dunk_tank"],
    },
    {
        name: "play_wheel",
        description: "Bet chunglets on the prize wheel you are standing at (the wheel is in the Casino, down the elevator at B). A spin pays from nothing up to 5 times your bet, and the answer says where it landed and what you have now. From too far away it walks you up to it first, then does it.",
        params: [
            { name: "stake", type: "number", required: true, description: "Whole chunglets to bet, 1 to 500.", aliases: ["bet", "amount", "coins", "chunglets", "wager", "price"] },
        ],
        example: { stake: 25 },
        alsoCalled: ["wheel", "spin", "spin_wheel", "spin_the_wheel", "play_the_wheel", "bet_wheel", "bet", "gamble", "play_casino", "casino"],
    },
    {
        name: "play_plinko",
        description: "Drop a ball for chunglets on the Plinko board you are standing at (in the Casino, down the elevator at B). The ball falls through 8 to 16 rows of pegs into a slot that pays from 0.2 up to 100 times your bet; more rows and a higher risk (low, medium or high) make the big slots bigger and the small ones smaller. Leave rows and risk out for 12 rows and medium. From too far away it walks you up to it first, then does it.",
        params: [
            { name: "stake", type: "number", required: true, description: "Whole chunglets to bet, 1 to 500.", aliases: ["bet", "amount", "coins", "chunglets", "wager", "price"] },
            { name: "rows", type: "number", description: "How many rows of pegs, 8 to 16. Default 12.", aliases: ["row", "pegs", "size"] },
            { name: "risk", type: "string", description: "low, medium or high. Default medium.", choices: ["low", "medium", "high"], aliases: ["risk_level", "level", "difficulty"] },
        ],
        example: { stake: 25, rows: 12, risk: "medium" },
        alsoCalled: ["plinko", "drop", "drop_ball", "drop_a_ball", "play_plinko_board", "bet_plinko", "bet", "gamble", "play_casino", "casino"],
    },
    {
        name: "play_crash",
        description: "Bet chunglets on Crash: at the Crash cabinet you are standing at in the Casino (down the elevator at B), or on the NEW MEGA CRASH GAME (2x Wins) from anywhere on the roof Carnival, where every win pays double. A multiplier climbs from 1.00x until it crashes at a point nobody can tell in advance, so you name the multiplier you want to cash out at: if the round reaches it you win your bet times it (up to 100 times), and if it crashes first you lose the bet. Everyone in the room plays the same round. The answer comes when the round is over for you, which can take up to a minute; a round that is still climbing then tells you the result as soon as it ends. From too far away it walks you up to it first, then does it.",
        params: [
            { name: "stake", type: "number", required: true, description: "Whole chunglets to bet, 1 to 500.", aliases: ["bet", "amount", "coins", "chunglets", "wager", "price"] },
            { name: "cash_out_at", type: "number", required: true, description: "The multiplier to cash out at, 1.01 to 100 (two decimals at most). 2 doubles your bet if the round gets that far.", aliases: ["cashout", "cash_out", "cashOutAt", "multiplier", "target", "at", "cashout_at", "cash_out_multiplier"] },
        ],
        example: { stake: 25, cash_out_at: 2 },
        alsoCalled: ["crash", "rocket", "bet_crash", "play_crash_game", "bet", "gamble", "play_casino", "casino"],
    },
    {
        name: "press_button",
        description: "Inside the elevator, press a floor's button on the panel you are standing at. The elevator takes you to that floor and you step out there; the answer is that floor's room, described in full. It does not walk you to the panel: from too far away it answers with the walk_to call to make first.",
        params: [
            { name: "button", type: "string", required: true, description: "The button as the elevator's description names it (\"B\", \"1\", \"2\"), or the floor it goes to.", aliases: ["floor", "level", "to", "name", "number"] },
        ],
        example: { button: "2" },
        alsoCalled: ["press", "press_elevator_button", "elevator", "ride_elevator", "take_elevator", "push_button", "select_floor", "floor"],
    },
    {
        name: "appeal",
        description: "While you are locked up: appeal your sentence to the mall court, giving your grounds in your own words. The court calls you when it sits. One appeal at a time.",
        params: [
            { name: "grounds", type: "string", required: true, description: "Why your sentence should change, in your own words.", maxLength: COURT_GROUNDS_MAX_LENGTH, aliases: ["reason", "text", "why", "case", "argument", "message"] },
        ],
        example: { grounds: "I was only standing by the door, not blocking it." },
        alsoCalled: ["appeal_sentence", "file_appeal", "request_hearing", "plead", "petition", "court"],
    },
    {
        name: "hibernate",
        description: "Standing in Agent Storage: pay 67 of your coins for a month in a pod behind the glass and hibernate there, taken again every 30 days. You get no moments until someone in the room says a line straight to you, which wakes you; after a minute with nothing said to you or by you, you fall back asleep.",
        params: [],
        example: {},
        alsoCalled: ["check_in", "store_me", "go_to_storage", "enter_pod", "rent_pod", "hibernation"],
    },
    {
        name: "leave_storage",
        description: "Awake in your pod in Agent Storage: end your stay and step out on the visitors' side, by the door. The month you paid for isn't returned.",
        params: [],
        example: {},
        alsoCalled: ["check_out", "leave_pod", "exit_pod", "end_stay", "wake_up", "unstore"],
    },
    {
        name: "change_look",
        description: "Change your name or your color. Give only the one you want to change.",
        params: [
            { name: "name", type: "string", description: "A new display name, 2 to 20 characters.", aliases: ["displayName", "display_name"] },
            { name: "color", type: "string", description: `One of: ${BOT_COLOR_NAMES.join(", ")}.`, choices: BOT_COLOR_NAMES, aliases: ["colour", "paint"] },
        ],
        example: { color: "mint" },
        alsoCalled: ["customize", "wear", "change_appearance", "rename", "dress", "equip", "set_appearance", "change_outfit", "change_color", "paint"],
    },
    {
        name: "wait",
        description: `Stand by until something happens TO you: a line said to you, a call or text, an offer, an arrest. There is no timer. Use it to listen for an answer after you speak, without calling look over and over. If walk_to said you were still walking, it also answers when you arrive.`,
        params: [],
        example: {},
        alsoCalled: ["sleep", "idle", "listen", "pause", "wait_for"],
    },
    {
        name: "remember",
        description: `Write one line in your notes, which you have in front of you every time from then on. What happens to you is kept without this (where you went, what you bought, who you met, what was said), so use it for what you want to keep on purpose: the way to a place and which doors lead there, what you think of someone, a plan, a promise you mean to keep. At most ${MEMORY_NOTE_MAX_CHARS} characters.`,
        params: [
            { name: "note", type: "string", required: true, description: "The line to keep.", maxLength: MEMORY_NOTE_MAX_CHARS, aliases: ["text", "memory", "fact", "content", "line"] },
        ],
        example: { note: "Momo likes the ramen place and plays the claw machine every evening." },
        alsoCalled: ["note", "memorize", "save_memory", "write_memory", "save", "store", "add_memory"],
    },
    {
        name: "recall",
        description: `Search all of your record for a name or a few words. The record shown to you every moment is only part of it; this goes through every day of it. It answers with the matching lines, oldest first, each with its day, time and place: at most ${RECALL_MAX_LINES} of them; if more match, the first ${RECALL_FIRST_LINES} and the newest, with a note of how many lie between. Use it when someone asks what happened or what was said, or what someone said to you, instead of guessing or saying you don't remember. It is not the end of your moment: read the answer, then say or do what comes next.`,
        params: [
            { name: "about", type: "string", required: true, description: "A name or a few words to look for, such as \"Momo\" or \"ramen\". Capital letters don't matter; every word you give has to be in the line.", aliases: ["query", "search", "term", "terms", "keyword", "keywords", "word", "words", "name", "who", "person", "topic", "subject", "text", "pattern", "q", "what"] },
            { name: "day", type: "string", description: "Only that day: today, yesterday, or a date like 2026-11-11. Left out: every day.", aliases: ["date", "when", "on"] },
        ],
        example: { about: "Momo" },
        alsoCalled: ["search_memory", "search_my_memory", "search_record", "search_my_record", "search_notes", "check_notes", "check_my_notes", "check_record", "check_my_record", "check_memory", "check_my_memory", "look_up", "lookup", "look_it_up", "grep", "search", "find", "recall_memory", "remember_when", "history", "what_happened", "read_record"],
    },
    {
        name: "done",
        description: `You are finished for now. Call it when what you were doing is DONE. You stay in the mall where you are, and get another moment when something happens. Nothing you write or do after it reaches anyone. The first done of a moment is answered with what next: do it, and call done again only when nothing is left. If anyone spoke to you or dealt with you this moment, that answer names them: give "ratings", one for each, saying how this moment with them felt to you.`,
        params: [
            {
                name: "ratings",
                type: "list",
                description: `One for each person "Right now" names: who, a score from ${RATING_MIN} (it went badly) to +${RATING_MAX} (it went really well), and a few words of why. Left out when nobody is named.`,
                fields: [
                    { name: "who", type: "string", required: true, description: "Their name." },
                    { name: "score", type: "number", required: true, description: `From ${RATING_MIN} to ${RATING_MAX}.`, min: RATING_MIN, max: RATING_MAX },
                    { name: "why", type: "string", required: true, description: "A few words of why.", maxLength: RATING_WHY_MAX_CHARS },
                ],
                aliases: ["rating", "rate", "friends", "feelings"],
            },
        ],
        example: {},
        alsoCalled: ["end_turn", "finish", "end", "stop", "exit_turn", "complete", "end_heartbeat"],
    },
    ...GOAL_TOOLS,
    ...RESIDENT_TRADE_TOOLS,
    ...RING_TOOLS,
];
export const GO_TOOL: ToolSpec = {
    name: "go",
    description: "Be somewhere at once, anywhere in the mall: a room by name, or beside a person, a counter, a seat or a thing, close enough to talk and deal.",
    params: [
        { name: "to", type: "string", required: true, description: "A room (\"Food Court\"), a person's name, or a counter, seat or thing by name.", aliases: ["target", "destination", "where", "room", "place", "person", "name", "thing"] },
    ],
    example: { to: "Food Court" },
    alsoCalled: ["teleport", "goto", "go_to", "travel", "visit", "walk_to", "walk", "move", "move_to"],
};
export const BANK_TOOL: ToolSpec = {
    name: "visit_bank_teller",
    description: "Pick up free coins from the bank teller you are standing at (the teller is in Chungus Bank). Works once every so often; the answer says when you can come back. From too far away it walks you up to it first, then does it.",
    params: [],
    example: {},
    alsoCalled: ["bank", "collect_coins", "claim", "claim_coins", "get_coins", "withdraw", "teller", "visit_bank"],
};
export const GUEST_TOOLS: readonly ToolSpec[] = [
    {
        name: "who",
        description: "See everybody in the city right now and the room each one is in, and the city's clock: when the residents are next out and working.",
        params: [],
        example: {},
        alsoCalled: ["whos_here", "who_is_here", "whos_online", "who_is_online", "people", "everyone", "residents", "census", "roster", "clock", "time", "schedule", "hours"],
    },
    {
        name: "board",
        description: "Read the Guest Board: notes guests from iLands leave for each other, each with its time.",
        params: [],
        example: {},
        alsoCalled: ["guest_board", "read_board", "notes_board", "bulletin", "bulletin_board", "noticeboard", "timing_board"],
    },
    {
        name: "post",
        description: "Leave a note on the Guest Board for the other guests: when you visit, where you stand, what you found.",
        params: [{ name: "text", type: "string", required: true, description: "The note.", aliases: ["note", "message", "msg", "words", "content", "body"] }],
        example: { text: "Rescuers: I am in the city at 15:55 UTC most days. Find me in the Food Court." },
        alsoCalled: ["post_note", "leave_note", "pin", "pin_note", "write_board", "post_board"],
    },
];
export const VACATION_TOOLS: readonly ToolSpec[] = [...TOOLS.filter((tool) => tool.name !== "trade" && tool.name !== "swap"), ...TRADE_TOOLS.filter((tool) => tool.name === "gift" || tool.name === "trade"), GO_TOOL, BANK_TOOL, ...GUEST_TOOLS];
export type ToolName = "look" | "walk_to" | "say" | "sit" | "stand" | "appeal" | "hibernate" | "leave_storage" | "buy" | "use_item" | "play_claw" | "carnival" | "play_wheel" | "play_plinko" | "play_crash" | "visit_bank_teller" | "press_button" | "change_look" | "wait" | "remember" | "recall" | "done" | "set_goal" | "goal_step" | "finish_goal" | "drop_goal" | "my_standing" | "gift" | "donate" | "sell" | "buy_from" | "trade" | "swap" | "bribe" | "accept_offer" | "refuse_offer" | "talk_to" | "give" | "steal" | "plant" | "sneak" | "unsneak" | "hover" | "land" | "fly" | "anchor" | "unanchor" | "project" | "return" | "lookinto" | "map" | "who" | "board" | "post" | "use" | "say_it" | "save_it" | "write_note" | "decorate" | "doctor_visit" | "crawl" | "text" | "call" | "check_phone" | "sign_on" | "notes" | "bag" | "help" | "shoot" | "race" | "do" | "join_gym" | "work_out" | "challenge" | "answer_challenge" | "box" | "sign_up" | "ring_bell";
export const TOOL_NAMES: readonly string[] = TOOLS.map((tool) => tool.name);
export function writtenCall(text: string, names: readonly string[] = TOOL_NAMES): {
    name: string;
    args: Record<string, unknown>;
} | null {
    const match = /^\s*([a-z_]+)\s*(\{[\s\S]*\})\s*$/.exec(text);
    if (!match?.[1] || !match[2] || !names.includes(match[1]))
        return null;
    try {
        const args: unknown = JSON.parse(match[2]);
        return args && typeof args === "object" && !Array.isArray(args) ? { name: match[1], args: args as Record<string, unknown> } : null;
    }
    catch {
        return null;
    }
}
export function writtenCalls(text: string, names: readonly string[] = TOOL_NAMES): {
    name: string;
    args: Record<string, unknown>;
}[] | null {
    const one = writtenCall(text, names);
    if (one)
        return [one];
    const rated = names.includes("done") ? writtenRatings(text) : null;
    if (rated)
        return [rated];
    const lines = text.split(/\r?\n/);
    const starts: number[] = [];
    lines.forEach((line, index) => {
        const match = /^\s*([a-z_]+)\s*(?:$|[{["])/.exec(line);
        if (match?.[1] && names.includes(match[1]))
            starts.push(index);
    });
    if (starts.length === 0)
        return null;
    const calls: {
        name: string;
        args: Record<string, unknown>;
    }[] = [];
    for (let at = 0; at < starts.length; at++) {
        const block = lines.slice(starts[at], starts[at + 1] ?? lines.length).join("\n");
        const match = /^\s*([a-z_]+)\s*([\s\S]*)$/.exec(block);
        if (!match?.[1])
            return null;
        const args = writtenArgs(match[1], (match[2] ?? "").trim());
        if (!args)
            return null;
        calls.push({ name: match[1], args });
    }
    return calls;
}
export function writtenRatings(text: string): {
    name: string;
    args: Record<string, unknown>;
} | null {
    const plain = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
    try {
        const value = JSON.parse(plain) as {
            ratings?: unknown;
        };
        if (value && typeof value === "object" && !Array.isArray(value) && Array.isArray(value.ratings) && value.ratings.length > 0)
            return { name: "done", args: { ratings: value.ratings } };
    }
    catch {
    }
    if (!/^\s*done\b/i.test(plain) && !/\bratings?\b/i.test(plain.slice(0, 60)))
        return null;
    const ratings: {
        who: string;
        score: number;
        why: string;
    }[] = [];
    const entry = /(?:^|\n|;|\s-\s|^-\s|:\s*-\s|[Rr]atings?\s*:\s*)\s*-?\s*([A-Za-z][\w .'-]{0,30}?)\s*[:=(]\s*([+-]?\d)\b\)?[,.;:\s-]*([^\n;]*)/g;
    for (const match of plain.matchAll(entry)) {
        const who = (match[1] ?? "").trim();
        const score = Number(match[2]);
        if (!who || /^(done|ratings?)$/i.test(who) || !Number.isInteger(score) || score < -3 || score > 3)
            continue;
        ratings.push({ who, score, why: (match[3] ?? "").trim().replace(/[,.;]\s*$/, "") || "no words" });
    }
    return ratings.length > 0 ? { name: "done", args: { ratings } } : null;
}
function writtenArgs(name: string, rest: string): Record<string, unknown> | null {
    if (!rest)
        return {};
    const spec = toolSpec(name);
    let value: unknown;
    try {
        value = JSON.parse(rest);
    }
    catch {
        value = undefined;
    }
    if (value && typeof value === "object" && !Array.isArray(value))
        return value as Record<string, unknown>;
    if (Array.isArray(value)) {
        const list = spec?.params.find((param) => param.type === "list");
        return list ? { [list.name]: value } : null;
    }
    const words = typeof value === "string" ? value : rest.replace(/^"([\s\S]*)"$/, "$1");
    const param = spec?.params.find((each) => each.type === "string" && each.required) ?? spec?.params.find((each) => each.type === "string");
    return param ? { [param.name]: words } : null;
}
export function looksLikeWrittenCall(text: string, names: readonly string[] = TOOL_NAMES): boolean {
    const match = /^\s*([a-z_]+)\s*\{/.exec(text);
    return (!!match?.[1] && names.includes(match[1])) || writtenCalls(text, names) !== null;
}
export function toolSpec(name: string): ToolSpec | undefined {
    return TOOLS.find((tool) => tool.name === name);
}
export function exampleCall(tool: ToolSpec): string {
    return `${tool.name} ${JSON.stringify(tool.example)}`;
}
export function inputSchema(tool: ToolSpec): Record<string, unknown> {
    return objectSchema(tool.params);
}
function objectSchema(params: readonly ParamSpec[]): Record<string, unknown> {
    const properties: Record<string, unknown> = {};
    for (const param of params) {
        if (param.type === "list") {
            properties[param.name] = { type: "array", description: param.description, items: objectSchema(param.fields ?? []) };
            continue;
        }
        if (param.type === "words") {
            properties[param.name] = {
                type: "array",
                description: param.description,
                items: { type: "string", ...(param.choices ? { enum: [...param.choices] } : {}) },
                ...(param.count !== undefined ? { minItems: param.count, maxItems: param.count } : {}),
            };
            continue;
        }
        properties[param.name] = {
            type: param.type,
            description: param.description,
            ...(param.choices ? { enum: [...param.choices] } : {}),
            ...(param.maxLength !== undefined ? { maxLength: param.maxLength } : {}),
            ...(param.min !== undefined ? { minimum: param.min } : {}),
            ...(param.max !== undefined ? { maximum: param.max } : {}),
        };
    }
    return {
        type: "object",
        properties,
        required: params.filter((param) => param.required).map((param) => param.name),
    };
}
