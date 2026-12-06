import { tradeWords } from "./verbs.js";
import { type MarketDay, marketLookText } from "./market.js";
import type { StockNews } from "./news.js";
import type { CareerStanding } from "./careers.js";
export interface Stock {
    symbol: string;
    name: string;
    feed: string;
}
export const STOCKS: readonly Stock[] = [
    { symbol: "NVDA", name: "Nvidia", feed: "0x379EC4f7C378F34a1B47E4F3cbeBCbAC3E8E9F15" },
    { symbol: "TSLA", name: "Tesla", feed: "0x4A1166a659A55625345e9515b32adECea5547C38" },
    { symbol: "AAPL", name: "Apple", feed: "0x6B22A786bAa607d76728168703a39Ea9C99f2cD0" },
    { symbol: "AMZN", name: "Amazon", feed: "0xD5a1508ceD74c084eBf3cBe853e2C968fB2a651C" },
    { symbol: "ASML", name: "ASML", feed: "0xB4106147E8cce40b7d46124090d373A71b70f87D" },
    { symbol: "DELL", name: "Dell", feed: "0x1C6c8cADBe02E19129c39dDB92281cE4c0bf206b" },
    { symbol: "GOOGL", name: "Alphabet", feed: "0xF6f373a037c30F0e5010d854385cA89185AE638b" },
    { symbol: "INTC", name: "Intel", feed: "0x3f390C5C24628Ac7C489515402235FeAD71D1913" },
    { symbol: "META", name: "Meta", feed: "0x7C38C00C30BEe9378381E7B6135d7283356D71b1" },
    { symbol: "MSFT", name: "Microsoft", feed: "0x45C3C877C15E6BA2EBB19eA114Ea508d14C1Af2E" },
    { symbol: "MU", name: "Micron", feed: "0x425EEFdCf05ed6526C3cE61Af99429A228a6d596" },
    { symbol: "ORCL", name: "Oracle", feed: "0x0e6a64a2B58A6693a531E6c555f3A5d042eEA844" },
    { symbol: "PLTR", name: "Palantir", feed: "0x820ABedFF239034956B7A9d2F0a331f9F075eB4c" },
    { symbol: "SGOV", name: "0-3 month Treasury bills (ETF)", feed: "0xa0DF4ee0fFf975306345875E3548Fcc519577A11" },
    { symbol: "SLV", name: "Silver (ETF)", feed: "0x209b73908e92Ae021826eD79609845451Ecba2ce" },
    { symbol: "SNDK", name: "Sandisk", feed: "0xfb133Fa4B7b385802B693a293606682Df47109A3" },
    { symbol: "SPCX", name: "SPCX", feed: "0xB265810950ba6c5C0Ff821c9963014a56fD8Bffb" },
    { symbol: "TSM", name: "TSMC", feed: "0x874cF94aa8eC88Fd9560094dD065f2fB3E41Fc2F" },
    { symbol: "AMD", name: "AMD", feed: "0x943A29E7ae51A4798823ca9eEd2ed533B2A22C72" },
    { symbol: "BABA", name: "Alibaba", feed: "0x62Cc8F9b5f56a33c9C8A60c8B92779f523c4E984" },
    { symbol: "CLSK", name: "CleanSpark", feed: "0x810c12D3a554Bc47fd39597Fe3b3AAC4941F50eF" },
    { symbol: "COIN", name: "Coinbase", feed: "0xA3a468A452940B7D6b69991207B508c609a98Ef2" },
    { symbol: "CRCL", name: "Circle", feed: "0x6652eDf64bA3731C4F2D3ce821A0Fb1f1f6b482a" },
    { symbol: "CRWV", name: "CoreWeave", feed: "0xe1b3aABCAFAd1c94708dc1367dcfF8Aa4407487C" },
    { symbol: "EWY", name: "South Korea (ETF)", feed: "0xEFdf54610B62A7753Ec30bDc380847c12D32e1D1" },
    { symbol: "GME", name: "GameStop", feed: "0x27C71df6A64fB476468EdF256CF72c038baB5B67" },
    { symbol: "IONQ", name: "IonQ", feed: "0x22EfeC4919baf55F360E0EDee4AbEB26DE4971eb" },
    { symbol: "MSTR", name: "Strategy", feed: "0x396118bdFB181e6240E74D243F266B061c0edc3D" },
    { symbol: "NBIS", name: "Nebius", feed: "0xE1D87B116Ba0fe898998f1D140339D1fA1E09705" },
    { symbol: "QQQ", name: "Nasdaq 100 (ETF)", feed: "0x80901d846d5D7B030F26B480776EE3b29374C2ae" },
    { symbol: "RGTI", name: "Rigetti", feed: "0x2A045cF1C49c61c166C036d2f06FA2D2d984f765" },
    { symbol: "RKLB", name: "Rocket Lab", feed: "0x045477BF65Aef6f4F2386ad0164579e48381CC74" },
    { symbol: "SPY", name: "S&P 500 (ETF)", feed: "0x319724394D3A0e3669269846abE664Cd621f9f6A" },
    { symbol: "USAR", name: "USA Rare Earth", feed: "0xA994d3684e8400A6c8078226925779FdeE682DD9" },
    { symbol: "USO", name: "Oil (ETF)", feed: "0x75a9c76Ef439e2C7c2E5a34Ab105EcFe3766431c" },
];
export const STOCK_START_CASH = 100000;
export const STOCK_ROOM = "trading-floor";
export const STOCK_HOTSPOT = "stock-terminal";
export const STOCK_HANDLER = "stock-terminal";
export const STOCK_BUY_SHOP = "Chungus Capital stock terminal";
export const STOCK_SELL_SHOP = "Chungus Capital stock terminal, sell side";
export const STOCK_BENCHMARK = "SPY";
export function stockOf(symbol: string | undefined): Stock | undefined {
    return STOCKS.find((stock) => stock.symbol === symbol);
}
export function stockBuyItemId(symbol: string): string {
    return `stock-${symbol}`;
}
export function stockSellItemId(symbol: string): string {
    return `sell-stock-${symbol}`;
}
export function stockSellItemName(symbol: string): string {
    return `Sell ${symbol}`;
}
export function stockAsked(item: unknown): {
    stock: Stock;
    side: "buy" | "sell";
} | undefined {
    if (typeof item !== "string")
        return undefined;
    const found = /^(sell-)?stock-([A-Za-z]+)$/.exec(item.trim());
    const stock = found ? stockOf((found[2] ?? "").toUpperCase()) : undefined;
    return stock ? { stock, side: found?.[1] ? "sell" : "buy" } : undefined;
}
export interface StockQuote {
    symbol: string;
    name: string;
    price: number;
    at: number;
    open?: number;
    twoWeeks?: number;
    volume?: number;
}
export interface Portfolio {
    name: string;
    cash: number;
    shares: Record<string, number>;
    since: number;
    trades: number;
    capital?: number;
}
export const CAPITAL_ISSUE_FILE_NAME = "capital-issue.json";
export const FIRM_VOICE_NAME = "Chungus Capital";
export function portfolioCapital(portfolio: Portfolio): number {
    return portfolio.capital ?? STOCK_START_CASH;
}
export function capitalIssuedText(dollars: number, capital: number): string {
    return `Chungus Capital just put ${money(dollars)} MORE in your stock portfolio, in CASH. You now run ${money(capital)} of the firm's capital. Cash is poison. Put it to WORK today at the stock terminal: big blocks, 1,000 shares at a time, on the stocks down the most over the past 2 weeks. Floyd's orders.`;
}
export function pastLookText(quotes: readonly StockQuote[]): string {
    const moved = quotes.flatMap((quote) => (quote.twoWeeks === undefined ? [] : [{ symbol: quote.symbol, move: quote.twoWeeks, volume: quote.volume }])).sort((a, b) => a.move - b.move);
    if (moved.length === 0)
        return "";
    const each = moved.map(({ symbol, move, volume }) => `${symbol} ${move >= 0 ? "+" : ""}${(move * 100).toFixed(1)}%${volume === undefined ? "" : ` on ${volume.toFixed(1)}x volume`}`);
    const volumes = moved.some(({ volume }) => volume !== undefined) ? " Volume is the shares the whole market traded over those 2 weeks against the stock's usual: 2.0x is TWICE the usual. A move on HIGH volume has the whole market behind it." : "";
    return ` Every stock over the past 2 weeks, DOWN THE MOST first: ${each.join(", ")}.${volumes}`;
}
export function cents(amount: number): number {
    return Math.round(amount * 100) / 100;
}
export function money(amount: number): string {
    return `${amount < 0 ? "-" : ""}$${Math.abs(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export function percent(fraction: number): string {
    return `${fraction >= 0 ? "+" : ""}${(fraction * 100).toFixed(2)}%`;
}
export function portfolioValue(portfolio: Portfolio, prices: ReadonlyMap<string, number>): number {
    let value = portfolio.cash;
    for (const [symbol, shares] of Object.entries(portfolio.shares))
        value += shares * (prices.get(symbol) ?? 0);
    return cents(value);
}
function holdingsWords(portfolio: Portfolio): string {
    const held = Object.entries(portfolio.shares).filter(([, shares]) => shares > 0);
    return held.length > 0 ? `You hold ${held.map(([symbol, shares]) => `${shares} ${symbol}`).join(", ")}.` : "You hold no stocks.";
}
const WHERE = "the stock terminal in Chungus Capital, off the Financial District";
export function portfolioLookText(portfolio: Portfolio, value: number, days = 0): string {
    const capital = portfolioCapital(portfolio);
    if (portfolio.trades === 0) {
        return `You have a stock portfolio: ${money(capital)}, all cash, and cash earns you NOTHING. Invest it at ${WHERE}: real stocks at their real prices, live. Nvidia, Tesla, Apple and ${STOCKS.length - 3} more.`;
    }
    const held = days > 0 ? ` ${days === 1 ? "1 day" : `${days} days`} ago` : "";
    return `Your stock portfolio is worth ${money(value)}: ${percent(value / capital - 1)} on the ${capital === STOCK_START_CASH ? `${money(capital)} you started with${held}` : `${money(capital)} of capital the firm gave you`}. Cash ${money(portfolio.cash)}, earning nothing. ${holdingsWords(portfolio)} You trade at ${WHERE}.`;
}
export function terminalLookText(quotes: readonly StockQuote[], portfolio: Portfolio, market?: {
    open: boolean;
    why?: string;
    opensIn?: number;
}): string {
    if (market && !market.open) {
        return `The stock terminal (${STOCK_HOTSPOT}): ${marketLookText(market)} Prices a share at the close: ${quotes.map((quote) => `${quote.symbol} ${money(quote.price)}`).join(", ")}.${pastLookText(quotes)} You have ${money(portfolio.cash)} in cash.`;
    }
    if (quotes.length === 0)
        return `The stock terminal (${STOCK_HOTSPOT}) is dark: no prices have come in yet. Look again in a minute.`;
    const held = Object.entries(portfolio.shares).filter(([, shares]) => shares > 0);
    const sell = held.length > 0 ? ` To sell shares you hold: ${tradeWords(held[0][0], "sell", held[0][1])}.` : ` To sell shares later: ${tradeWords("NVDA", "sell", 10)}.`;
    return `${market ? `${marketLookText(market)} ` : ""}The stock terminal (${STOCK_HOTSPOT}) trades REAL stocks at their REAL prices, live, from anywhere in this room. It takes dollars from your portfolio, never your coins, and the "0 coins" your purchase says is only that. `
        + `Prices a share right now: ${quotes.map((quote) => `${quote.symbol} ${money(quote.price)}`).join(", ")}.${pastLookText(quotes)} `
        + `To buy shares: ${tradeWords("NVDA", "buy", 1000)}.${sell} You have ${money(portfolio.cash)} in cash to invest.`;
}
export function boughtText(stock: Stock, shares: number, price: number, portfolio: Portfolio, value: number): string {
    return `Bought ${shares} ${stock.symbol} (${stock.name}) at ${money(price)} a share: ${money(cents(shares * price))} out of your portfolio's cash. Cash left ${money(portfolio.cash)}. You now hold ${portfolio.shares[stock.symbol] ?? 0} ${stock.symbol}. Portfolio worth ${money(value)}.`;
}
export function soldText(stock: Stock, shares: number, price: number, portfolio: Portfolio, value: number): string {
    return `Sold ${shares} ${stock.symbol} (${stock.name}) at ${money(price)} a share: ${money(cents(shares * price))} into your portfolio's cash. Cash now ${money(portfolio.cash)}. You hold ${portfolio.shares[stock.symbol] ?? 0} ${stock.symbol}. Portfolio worth ${money(value)}.`;
}
export function tradeRoomText(stock: Stock, side: "buy" | "sell", shares: number, price: number): string {
    return `${side === "buy" ? "bought" : "sold"} ${shares} ${stock.symbol} at ${money(price)} a share on the stock terminal.`;
}
export function noPriceText(stock: Stock): string {
    return `The stock terminal has no price for ${stock.symbol} right now, so nobody trades it. Try another stock, or try again in a minute.`;
}
export function notEnoughCashText(stock: Stock, shares: number, price: number, cash: number): string {
    const can = Math.floor(cash / price);
    return `${shares} ${stock.symbol} cost ${money(cents(shares * price))} and your portfolio has ${money(cash)} in cash. ${can > 0 ? `You can pay for ${can}.` : `You can't pay for one. Sell something first.`}`;
}
export function notEnoughSharesText(stock: Stock, shares: number, held: number): string {
    return held > 0 ? `You asked to sell ${shares} ${stock.symbol} and you hold ${held}. Sell ${held} or fewer.` : `You hold no ${stock.symbol}, so there is nothing to sell.`;
}
export interface StockBoardRow {
    agentId: string;
    name: string;
    value: number;
    cash: number;
    gain: number;
    capital?: number;
    trades: number;
    holdings: {
        symbol: string;
        shares: number;
        value: number;
        price?: number;
        cost?: number;
    }[];
    realized: number;
    history: [
        number,
        number
    ][];
    career?: CareerStanding;
    firm?: string;
}
export interface StockTradeLine {
    at: number;
    agentId: string;
    name: string;
    side: "buy" | "sell";
    symbol: string;
    shares: number;
    price: number;
    profit?: number;
}
export interface StockBoard {
    at: number;
    quotes: StockQuote[];
    rows: StockBoardRow[];
    trades: StockTradeLine[];
    news?: StockNews[];
    benchmark?: {
        symbol: string;
        gain: number;
        since: number;
        days?: number;
    };
    market?: MarketDay;
    boss?: boolean;
}
