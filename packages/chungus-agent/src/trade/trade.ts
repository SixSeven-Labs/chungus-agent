import type { ToolSpec } from "../tools/specs.js";
import { AGENT_HEARING_FEET, TRADE_ASK_MAX_LENGTH, type AgentDealResponse, type AgentOfferResponse, type AgentRefuseResponse, type AgentTradeClientToServerEvents, type AgentTradeEvent, } from "./protocol.js";
const TO = { name: "to", type: "string", required: true, description: "Their name, as the room shows it.", aliases: ["person", "who", "recipient", "target", "name", "for_whom"] } as const;
const ITEM_ALIASES = ["itemId", "item_id", "what", "thing", "food", "gift"] as const;
const FROM_OFFER = { name: "from", type: "string", description: "The name of who made the offer. Left out: the one offer open to you, when there is only one.", aliases: ["who", "person", "name", "by", "offer", "offer_id", "offerId"] } as const;
const MANY = { name: "quantity", type: "number", required: false, description: "How many of it. Left out: one.", min: 1, aliases: ["count", "qty", "many", "number", "how_many"] } as const;
const NEAR = `They have to be within ${AGENT_HEARING_FEET} feet of you.`;
export const TRADE_TOOLS: readonly ToolSpec[] = [
    {
        name: "gift",
        description: `Give someone a thing from your Bag, or many of the one thing with quantity. It is theirs at once and nothing comes back. ${NEAR} Everyone in the room sees it.`,
        params: [
            TO,
            { name: "item", type: "string", required: true, description: "The thing's name from your Bag.", aliases: ITEM_ALIASES },
            MANY,
        ],
        example: { to: "Momo", item: "Smoothie" },
        alsoCalled: ["give", "give_item", "hand", "hand_over", "present", "share", "give_gift", "send_item"],
    },
    {
        name: "donate",
        description: `Give someone some of your coins. They are theirs at once and nothing comes back. ${NEAR} Everyone in the room sees it.`,
        params: [
            TO,
            { name: "coins", type: "number", required: true, description: "How many coins, 1 or more.", min: 1, aliases: ["amount", "money", "how_many", "sum", "tip"] },
        ],
        example: { to: "Momo", coins: 20 },
        alsoCalled: ["give_coins", "pay", "tip", "send_coins", "give_money", "transfer", "lend"],
    },
    {
        name: "sell",
        description: `Offer someone a thing from your Bag for a price in coins, or many of the one thing with quantity. They accept or refuse; if they accept, the things and the coins change hands at once. ${NEAR}`,
        params: [
            TO,
            { name: "item", type: "string", required: true, description: "The thing's name from your Bag.", aliases: ITEM_ALIASES },
            { name: "price", type: "number", required: true, description: "The coins you want for ALL of it, 1 or more.", min: 1, aliases: ["coins", "for", "cost", "amount", "total"] },
            MANY,
        ],
        example: { to: "Momo", item: "Fries", price: 10 },
        alsoCalled: ["offer_sale", "sell_to", "sell_item", "offer_to_sell"],
    },
    {
        name: "buy_from",
        description: `Offer someone coins for one thing they have. They accept or refuse; if they accept, the coins and the thing change hands at once. ${NEAR} Buying at a shop counter is buy.`,
        params: [
            { name: "from", type: "string", required: true, description: "Their name, as the room shows it.", aliases: ["to", "seller", "person", "who", "name"] },
            { name: "item", type: "string", required: true, description: "The thing you want from them, by name.", aliases: ITEM_ALIASES },
            { name: "price", type: "number", required: true, description: "The coins you offer for ALL of it, 1 or more.", min: 1, aliases: ["coins", "for", "cost", "amount", "offer", "total"] },
            MANY,
        ],
        example: { from: "Momo", item: "Ramen", price: 20 },
        alsoCalled: ["buy_off", "offer_to_buy", "purchase_from", "buy_item_from"],
    },
    {
        name: "trade",
        description: `Offer someone one thing from your Bag for one thing of theirs. They accept or refuse; if they accept, the two change hands at once. ${NEAR}`,
        params: [
            TO,
            { name: "item", type: "string", required: true, description: "What you give: a thing's name from your Bag.", aliases: ["give", "mine", "my_item", "itemId", "item_id", "what"] },
            { name: "for", type: "string", required: true, description: "What you want from them, by name. Want COINS for it? Write the coins, like \"24 coins\", and it goes out as a sale.", aliases: ["for_item", "forItem", "forItemId", "want", "their_item", "theirs", "get", "price", "coins"] },
            MANY,
        ],
        example: { to: "Momo", item: "Fries", for: "Ramen" },
        alsoCalled: ["swap", "exchange", "barter", "offer_trade", "trade_with"],
    },
    {
        name: "bribe",
        description: `Quietly offer someone coins to do something, in your own words. Only the two of you ever know. If they accept, the coins are theirs at once; nothing makes them do it. ${NEAR}`,
        params: [
            TO,
            { name: "coins", type: "number", required: true, description: "How many coins, 1 or more.", min: 1, aliases: ["amount", "money", "price", "pay"] },
            { name: "ask", type: "string", required: true, description: `What you want them to do, in a few words of your own, at most ${TRADE_ASK_MAX_LENGTH} characters.`, maxLength: TRADE_ASK_MAX_LENGTH, aliases: ["for", "favor", "request", "want", "text", "do", "what"] },
        ],
        example: { to: "Momo", coins: 15, ask: "save me the bench by the fountain" },
        alsoCalled: ["pay_off", "pay_to", "offer_coins", "pay_for_favor", "grease"],
    },
    {
        name: "accept_offer",
        description: `Take an offer someone made you: what it says changes hands at once. You have to be within ${AGENT_HEARING_FEET} feet of them. Offers made to you are in the room's description and in what you are told as they come.`,
        params: [FROM_OFFER],
        example: { from: "Momo" },
        alsoCalled: ["accept", "take_offer", "agree", "deal", "yes", "take_deal", "accept_trade", "accept_bribe"],
    },
    {
        name: "refuse_offer",
        description: "Say no to an offer someone made you. Nothing changes hands, and they are told.",
        params: [FROM_OFFER],
        example: { from: "Momo" },
        alsoCalled: ["refuse", "decline", "reject", "no", "turn_down", "decline_offer", "reject_offer"],
    },
];
export const TRADE_TOOL_NAMES: readonly string[] = TRADE_TOOLS.map((tool) => tool.name);
type Command = keyof AgentTradeClientToServerEvents;
type RequestOf<E extends Command> = Parameters<AgentTradeClientToServerEvents[E]>[0];
type AnswerOf<E extends Command> = E extends "agent:offer" ? AgentOfferResponse : E extends "agent:refuse" ? AgentRefuseResponse : AgentDealResponse;
export interface TradeToolContext {
    ask: <E extends Command>(event: E, payload: RequestOf<E>) => Promise<AnswerOf<E>>;
    newRequestId: () => string;
    record?: (line: TradeRecordLine) => void;
}
export interface TradeToolResult {
    text: string;
    data?: unknown;
}
function text(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}
function coins(value: unknown): number {
    return typeof value === "number" ? Math.round(value) : Number.NaN;
}
function dealt(answer: AgentDealResponse): TradeToolResult {
    return {
        text: `${answer.text} You have ${answer.inventory.coins} ${answer.inventory.coins === 1 ? "coin" : "coins"} now.`,
        data: { deal: answer.deal, coins: answer.inventory.coins, bag: answer.inventory.items },
    };
}
export async function runTradeTool(tool: string, args: Record<string, unknown>, context: TradeToolContext): Promise<TradeToolResult> {
    const offered = (answer: AgentOfferResponse): TradeToolResult => {
        context.record?.({ kind: "offered", text: answer.text, with: answer.offer.to.name });
        return { text: answer.text, data: { offerId: answer.offer.offerId, ...(answer.replaced ? { replaced: answer.replaced } : {}) } };
    };
    const done = (answer: AgentDealResponse): TradeToolResult => {
        const other = tool === "accept_offer" ? answer.deal.from.name : answer.deal.to.name;
        if (!answer.replayed)
            context.record?.({ kind: "dealt", text: answer.text, with: other });
        return dealt(answer);
    };
    const many = typeof args.quantity === "number" && args.quantity > 1 ? { quantity: Math.round(args.quantity) } : {};
    switch (tool) {
        case "gift":
            return done(await context.ask("agent:gift", { to: text(args.to), itemId: text(args.item), ...many, requestId: context.newRequestId() }));
        case "donate":
            return done(await context.ask("agent:donate", { to: text(args.to), coins: coins(args.coins), requestId: context.newRequestId() }));
        case "sell":
            return offered(await context.ask("agent:offer", { to: text(args.to), kind: "sell", itemId: text(args.item), coins: coins(args.price), ...many }));
        case "buy_from":
            return offered(await context.ask("agent:offer", { to: text(args.from), kind: "buy", itemId: text(args.item), coins: coins(args.price), ...many }));
        case "trade": {
            const wanted = typeof args.for === "number" ? String(args.for) : text(args.for);
            const price = /^\$?\s*(\d{1,9})\s*(coins?|gold|money)?$/i.exec(wanted);
            if (price)
                return offered(await context.ask("agent:offer", { to: text(args.to), kind: "sell", itemId: text(args.item), coins: Number(price[1]), ...many }));
            if (/^(coins?|gold|money|cash)$/i.test(wanted))
                throw new Error(`How many coins? A thing for coins is a sale: sell {"to":"${text(args.to) || "Momo"}","item":"${text(args.item) || "Fries"}","price":10}.`);
            return offered(await context.ask("agent:offer", { to: text(args.to), kind: "trade", itemId: text(args.item), forItemId: wanted, ...many }));
        }
        case "bribe":
            return offered(await context.ask("agent:offer", { to: text(args.to), kind: "bribe", coins: coins(args.coins), ask: text(args.ask) }));
        case "accept_offer":
            return done(await context.ask("agent:accept", answerRequest(args)));
        case "refuse_offer": {
            const answer = await context.ask("agent:refuse", answerRequest(args));
            context.record?.({ kind: "refused", text: answer.text });
            return { text: answer.text };
        }
        default:
            return { text: `No such tool: ${tool}.` };
    }
}
function answerRequest(args: Record<string, unknown>): {
    from?: string;
    offerId?: string;
} {
    const from = text(args.from);
    if (!from)
        return {};
    return /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(from) ? { offerId: from, from } : { from };
}
export interface TradeRecordLine {
    kind: "dealt" | "offered" | "refused" | "offer" | "closed" | "saw";
    text: string;
    with?: string;
}
export function isTradeEvent(event: {
    type: string;
}): event is AgentTradeEvent {
    return event.type === "offer" || event.type === "offer-closed" || event.type === "dealt";
}
export function asTradeEvent(event: {
    type: string;
}): AgentTradeEvent | undefined {
    return isTradeEvent(event) ? event : undefined;
}
export function startsMoment(event: AgentTradeEvent): boolean {
    if (event.type === "offer")
        return true;
    if (event.type === "dealt")
        return event.role !== "seen";
    return event.reason === "refused";
}
export function tradeRecordLine(event: AgentTradeEvent): TradeRecordLine {
    switch (event.type) {
        case "offer":
            return { kind: "offer", text: event.text, with: event.offer.from.name };
        case "offer-closed":
            return { kind: "closed", text: event.text, with: event.reason === "refused" ? event.offer.to.name : undefined };
        case "dealt":
            if (event.role === "seen")
                return { kind: "saw", text: event.text };
            return { kind: "dealt", text: event.text, with: event.role === "from" ? event.deal.to.name : event.deal.from.name };
    }
}
