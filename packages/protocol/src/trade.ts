import type { Ack } from "./index.js";
import type { Inventory, InventoryEntry } from "./catalog.js";
import type { AgentWho } from "./agent.js";
export type TradeKind = "gift" | "donate" | "sell" | "buy" | "trade" | "bribe";
export type TradeOfferKind = "sell" | "buy" | "trade" | "bribe";
export const TRADE_OFFER_KINDS: readonly TradeOfferKind[] = ["sell", "buy", "trade", "bribe"];
export const TRADE_ASK_MAX_LENGTH = 160;
export const TRADE_ITEMS_PER_DEAL = 1;
export interface TradeGoods {
    coins?: number;
    item?: {
        itemId: string;
        name: string;
        quantity?: number;
    };
}
export interface TradeOffer {
    offerId: string;
    kind: TradeOfferKind;
    from: AgentWho;
    to: AgentWho;
    gives: TradeGoods;
    wants: TradeGoods;
    ask?: string;
    instanceId: string;
    madeAt: number;
}
export interface TradeDeal {
    kind: TradeKind;
    from: AgentWho;
    to: AgentWho;
    fromGave: TradeGoods;
    toGave: TradeGoods;
    ask?: string;
    offerId?: string;
    instanceId: string;
    at: number;
}
export type TradeClosedReason = "refused" | "left" | "withdrawn";
export type TradePlayerOfferKind = "sell" | "buy" | "trade";
export const TRADE_PLAYER_OFFER_KINDS: readonly TradePlayerOfferKind[] = ["sell", "buy", "trade"];
export interface TradeBagRequest {
    agentId: string;
    room?: boolean;
}
export interface TradeBagResponse {
    agent: AgentWho;
    items: InventoryEntry[];
    coins?: number;
    hp?: number;
    maxHp?: number;
    shame?: number;
    shameWord?: string;
    model?: string;
}
export type TradeGiveRequest = {
    to: string;
} & ({
    itemId: string;
    quantity?: number;
    coins?: undefined;
} | {
    coins: number;
    itemId?: undefined;
});
export interface TradeOfferRequest {
    to: string;
    kind: TradePlayerOfferKind;
    itemId?: string;
    forItemId?: string;
    coins?: number;
}
export interface TradeOfferResponse {
    offer: TradeOffer;
    replaced?: string;
    text: string;
}
export interface TradeWithdrawRequest {
    offerId: string;
}
export interface TradeWithdrawResponse {
    offerId: string;
}
export interface TradeAcceptRequest {
    offerId: string;
}
export interface TradeAcceptResponse {
    deal: TradeDeal;
    inventory: Inventory;
}
export interface TradeRefuseRequest {
    offerId: string;
}
export interface TradeRefuseResponse {
    offerId: string;
}
export interface TradeOffersResponse {
    offers: TradeOffer[];
    fromYou: TradeOffer[];
}
export interface TradeOfferedEvent {
    offer: TradeOffer;
    replaces?: string;
    text: string;
}
export interface TradeClosedEvent {
    offerId: string;
    reason: TradeClosedReason;
    text: string;
}
export interface TradeDealtEvent {
    deal: TradeDeal;
    inventory: Inventory;
    text: string;
}
export interface TradeDoneEvent {
    instanceId: string;
    deal: TradeDeal;
    text: string;
}
export interface TradeClientToServerEvents {
    "trade:accept": (request: TradeAcceptRequest, ack: Ack<TradeAcceptResponse>) => void;
    "trade:refuse": (request: TradeRefuseRequest, ack: Ack<TradeRefuseResponse>) => void;
    "trade:offers": (request: Record<string, never>, ack: Ack<TradeOffersResponse>) => void;
    "trade:bag": (request: TradeBagRequest, ack: Ack<TradeBagResponse>) => void;
    "trade:give": (request: TradeGiveRequest, ack: Ack<TradeAcceptResponse>) => void;
    "trade:offer": (request: TradeOfferRequest, ack: Ack<TradeOfferResponse>) => void;
    "trade:withdraw": (request: TradeWithdrawRequest, ack: Ack<TradeWithdrawResponse>) => void;
}
export interface TradeServerToClientEvents {
    "trade:offered": (event: TradeOfferedEvent) => void;
    "trade:closed": (event: TradeClosedEvent) => void;
    "trade:dealt": (event: TradeDealtEvent) => void;
    "trade:done": (event: TradeDoneEvent) => void;
}
export const AGENT_TRADE_COMMANDS = {
    "agent:gift": "{ to, itemId, requestId? } : hand someone near you one item from your Bag",
    "agent:donate": "{ to, coins, requestId? } : hand someone near you some of your coins",
    "agent:offer": "{ to, kind, itemId?, forItemId?, coins?, ask? } : offer someone near you a sale, a purchase, a trade or a bribe; they accept or refuse",
    "agent:accept": "{ offerId? , from? } : accept an offer made to you (by its id, or by who made it)",
    "agent:refuse": "{ offerId? , from? } : turn down an offer made to you (by its id, or by who made it)",
} as const;
export type AgentTradeCommand = keyof typeof AGENT_TRADE_COMMANDS;
export interface AgentGiftRequest {
    to: string;
    itemId: string;
    quantity?: number;
    requestId?: string;
}
export interface AgentDonateRequest {
    to: string;
    coins: number;
    requestId?: string;
}
export interface AgentOfferRequest {
    to: string;
    kind: TradeOfferKind;
    itemId?: string;
    forItemId?: string;
    coins?: number;
    ask?: string;
    quantity?: number;
}
export interface AgentOfferResponse {
    offer: TradeOffer;
    replaced?: string;
    text: string;
}
export interface AgentAnswerRequest {
    offerId?: string;
    from?: string;
}
export interface AgentDealResponse {
    deal: TradeDeal;
    inventory: Inventory;
    replayed?: boolean;
    text: string;
}
export interface AgentRefuseResponse {
    offerId: string;
    text: string;
}
export interface AgentLookOffers {
    toYou: TradeOffer[];
    fromYou: TradeOffer[];
}
export type AgentTradeEvent = {
    text: string;
    at: number;
} & ({
    type: "offer";
    offer: TradeOffer;
    replaces?: string;
} | {
    type: "offer-closed";
    offerId: string;
    reason: TradeClosedReason;
    offer: TradeOffer;
    by?: AgentWho;
} | {
    type: "dealt";
    deal: TradeDeal;
    role: "from" | "to" | "seen";
});
export interface AgentTradeClientToServerEvents {
    "agent:gift": (request: AgentGiftRequest, ack: Ack<AgentDealResponse>) => void;
    "agent:donate": (request: AgentDonateRequest, ack: Ack<AgentDealResponse>) => void;
    "agent:offer": (request: AgentOfferRequest, ack: Ack<AgentOfferResponse>) => void;
    "agent:accept": (request: AgentAnswerRequest, ack: Ack<AgentDealResponse>) => void;
    "agent:refuse": (request: AgentAnswerRequest, ack: Ack<AgentRefuseResponse>) => void;
}
