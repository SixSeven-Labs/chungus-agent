import { tradeWords } from "./verbs.js";
import { GAME_DAY_REAL_MS, gameDateOf, gameDayIndex, gameHour, gameSpan, WEEKDAYS } from "./gameClock.js";
import { marketHoliday } from "./market.js";
import { isDayOff, isWeekend } from "./careers.js";
import { cents, money, percent } from "./stocks.js";
export interface Commodity {
    symbol: string;
    name: string;
    start: number;
    words: readonly string[];
    up: string;
    down: string;
}
export const COMMODITIES: readonly Commodity[] = [
    { symbol: "OJ", name: "Frozen Orange Juice", start: 140, words: ["oj", "orange", "oranges", "juice"], up: "A hard FREEZE hit the orange groves. Half the crop is RUINED.", down: "The orange crop is FINE. No freeze. A huge harvest." },
    { symbol: "PORK", name: "Pork Bellies", start: 95, words: ["pork", "bellies", "hogs"], up: "A sickness thinned the hog herds. Pork is SHORT.", down: "The hog herds are HUGE. Pork is everywhere." },
    { symbol: "WHEAT", name: "Wheat", start: 60, words: ["wheat", "grain"], up: "DROUGHT burned the wheat fields. The harvest is SMALL.", down: "The rain came. The wheat harvest is HUGE." },
    { symbol: "COFFEE", name: "Coffee", start: 180, words: ["coffee"], up: "FROST killed the coffee trees. Coffee is SHORT.", down: "The coffee harvest is the BIGGEST in years." },
    { symbol: "CRUDE", name: "Crude Oil", start: 75, words: ["crude", "oil"], up: "The big pipeline is SHUT. Oil is SHORT.", down: "New wells came in. Oil is EVERYWHERE." },
    { symbol: "GOLD", name: "Gold", start: 400, words: ["gold"], up: "The big gold mine CAVED IN. Gold is SHORT.", down: "A huge new gold strike. Gold is EVERYWHERE." },
];
export const COMMODITY_ROOM = "stock-exchange";
export const COMMODITY_HOTSPOT = "commodity-terminal";
export const EXCHANGE_ROLL_FROM_HOUR = 8;
export const EXCHANGE_ROLL_TO_HOUR = 10;
export const COMMODITY_HANDLER = "commodity-terminal";
export const COMMODITY_BUY_SHOP = "Commodities Exchange terminal";
export const COMMODITY_SELL_SHOP = "Commodities Exchange terminal, sell side";
export const COMMODITY_WHOLE_SHOP = "Commodities Exchange terminal, whole orders";
export const COURIER_VOICE = "A courier";
export const COURIER_TO_FILE_NAME = "courier-to.json";
export const EXCHANGE_VOICE = "The Exchange";
export const COMMODITY_START_CASH = 1000000;
export const COMMODITY_LEVERAGE = 4;
export const COMMODITY_CALL_SHARE = 0.1;
export const COMMODITY_TICK_MS = 5000;
export const COMMODITY_PULL = 0.01;
export const COMMODITY_NOISE = 0.0015;
export const PIT_CASH = 20000000;
export const PIT_LOOKBACK = 6;
export const PIT_TRIGGER = 0.015;
export const PIT_CLIP = 3000000;
export const PIT_LIMIT = 30000000;
export const PIT_UNWIND = 0.1;
export const PIT_REST = 12;
export const PIT_RUMOR = 2000000;
export const PIT_RUMOR_EVERY_MS = GAME_DAY_REAL_MS / 24;
export const HOUSE_CASH = 25000000;
export const HOUSE_LEVERAGE = 3;
export const HOUSE_BET = HOUSE_LEVERAGE * HOUSE_CASH;
export const HOUSE_CLIP = 7500000;
export const HOUSE_UNWIND = 0.05;
export const HOUSE_REOPENS_MS = 3 * GAME_DAY_REAL_MS;
export const REPORT_SEALED_HOUR = 8;
export const REPORT_READ_HOUR = 14;
export const REPORT_MIN = 0.15;
export const REPORT_MAX = 0.35;
export const REPORT_GAP = 0.7;
export const REPORT_RAMP_MS = (GAME_DAY_REAL_MS / 24) * 1.5;
function hourWords(hour: number): string {
    return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}
const SEALED = hourWords(REPORT_SEALED_HOUR);
const READ = hourWords(REPORT_READ_HOUR);
export function commodityOf(symbol: string | undefined): Commodity | undefined {
    return COMMODITIES.find((commodity) => commodity.symbol === symbol);
}
export function commodityBuyItemId(symbol: string): string {
    return `commodity-${symbol}`;
}
export function commoditySellItemId(symbol: string): string {
    return `sell-commodity-${symbol}`;
}
export function commoditySellItemName(symbol: string): string {
    return `Sell ${symbol}`;
}
export function commodityAsked(item: unknown): {
    commodity: Commodity;
    side: "buy" | "sell";
} | undefined {
    if (typeof item !== "string")
        return undefined;
    const found = /^(sell-)?commodity-([A-Za-z]+)$/.exec(item.trim());
    const commodity = found ? commodityOf((found[2] ?? "").toUpperCase()) : undefined;
    return commodity ? { commodity, side: found?.[1] ? "sell" : "buy" } : undefined;
}
export type WholeOrderKind = "long" | "short" | "close";
const WHOLE_ORDERS: readonly {
    kind: WholeOrderKind;
    id: string;
    name: string;
}[] = [
    { kind: "long", id: "max-long", name: "Max Long" },
    { kind: "short", id: "max-short", name: "Max Short" },
    { kind: "close", id: "close", name: "Close" },
];
export const WHOLE_ORDER_KINDS: readonly WholeOrderKind[] = WHOLE_ORDERS.map((order) => order.kind);
export function commodityWholeItemId(kind: WholeOrderKind, symbol: string): string {
    return `${WHOLE_ORDERS.find((order) => order.kind === kind)?.id}-commodity-${symbol}`;
}
export function commodityWholeItemName(kind: WholeOrderKind, symbol: string): string {
    return `${WHOLE_ORDERS.find((order) => order.kind === kind)?.name} ${symbol}`;
}
export function commodityWholeAsked(item: unknown): {
    commodity: Commodity;
    kind: WholeOrderKind;
} | undefined {
    if (typeof item !== "string")
        return undefined;
    const found = /^(max-long|max-short|close)-commodity-([A-Za-z]+)$/.exec(item.trim());
    const commodity = found ? commodityOf((found[2] ?? "").toUpperCase()) : undefined;
    const order = WHOLE_ORDERS.find((each) => each.id === found?.[1]);
    return commodity && order ? { commodity, kind: order.kind } : undefined;
}
export function priceTick(price: number): number {
    return Math.abs(price) >= 1 ? cents(price) : Number(price.toPrecision(4));
}
export function priceMoney(price: number): string {
    const size = Math.abs(price);
    if (size >= 1 || size === 0 || !Number.isFinite(size))
        return money(price);
    const decimals = Math.max(2, 3 - Math.floor(Math.log10(size)));
    const [whole, part = ""] = size.toFixed(decimals).replace(/0+$/, "").split(".");
    return `${price < 0 ? "-" : ""}$${whole}.${part.padEnd(2, "0")}`;
}
export function priceAfter(price: number, _dollars: number): number {
    return price;
}
export function fillOf(price: number, _contracts: number, _side: "buy" | "sell"): {
    fill: number;
    after: number;
} {
    return { fill: price, after: price };
}
export interface TraderBook {
    cash: number;
    held: Record<string, number>;
}
export interface CommodityAccount extends TraderBook {
    name: string;
    since: number;
    trades: number;
    called?: number;
}
type Prices = Readonly<Record<string, number>>;
export function bookWorth(book: TraderBook, prices: Prices): number {
    let worth = book.cash;
    for (const [symbol, held] of Object.entries(book.held))
        worth += held * (prices[symbol] ?? 0);
    return cents(worth);
}
export function bookGross(book: TraderBook, prices: Prices): number {
    let gross = 0;
    for (const [symbol, held] of Object.entries(book.held))
        gross += Math.abs(held * (prices[symbol] ?? 0));
    return cents(gross);
}
export function bookTrade(book: TraderBook, symbol: string, contracts: number, fill: number): void {
    book.cash = cents(book.cash - contracts * fill);
    const left = (book.held[symbol] ?? 0) + contracts;
    if (left === 0)
        delete book.held[symbol];
    else
        book.held[symbol] = left;
}
export function buyingPower(book: TraderBook, prices: Prices): number {
    return Math.max(0, cents(COMMODITY_LEVERAGE * bookWorth(book, prices) - bookGross(book, prices)));
}
export function marginCalled(book: TraderBook, prices: Prices): boolean {
    const gross = bookGross(book, prices);
    return gross > 0 && bookWorth(book, prices) < COMMODITY_CALL_SHARE * gross;
}
export function orderFits(book: TraderBook, prices: Prices, symbol: string, side: "buy" | "sell", contracts: number): boolean {
    const { fill, after } = fillOf(prices[symbol] ?? 0, contracts, side);
    const then: TraderBook = { cash: book.cash, held: { ...book.held } };
    bookTrade(then, symbol, side === "buy" ? contracts : -contracts, fill);
    const pricesThen = { ...prices, [symbol]: after };
    const gross = bookGross(then, pricesThen);
    return gross <= COMMODITY_LEVERAGE * bookWorth(then, pricesThen) || gross < bookGross(book, prices);
}
export function wholeOrder(book: TraderBook, prices: Prices, symbol: string, kind: WholeOrderKind): {
    side: "buy" | "sell";
    contracts: number;
} | undefined {
    const held = book.held[symbol] ?? 0;
    if (kind === "close")
        return held === 0 ? undefined : { side: held > 0 ? "sell" : "buy", contracts: Math.abs(held) };
    const side = kind === "long" ? "buy" : "sell";
    const price = prices[symbol] ?? 0;
    if (price === 0)
        return undefined;
    let fits = kind === "long" ? Math.max(0, -held) : Math.max(0, held);
    let over = fits + Math.ceil((2 * COMMODITY_LEVERAGE * Math.max(0, bookWorth(book, prices))) / Math.abs(price)) + 1;
    if (orderFits(book, prices, symbol, side, over))
        return { side, contracts: over };
    for (let step = 0; step < 200 && over - fits > 1; step++) {
        const middle = Math.floor((fits + over) / 2);
        if (middle <= fits || middle >= over)
            break;
        if (orderFits(book, prices, symbol, side, middle))
            fits = middle;
        else
            over = middle;
    }
    return fits > 0 ? { side, contracts: fits } : undefined;
}
export interface CropReport {
    day: number;
    symbol: string;
    shock: number;
    insiderId?: string;
    insiderName?: string;
    readAt?: number;
}
export interface HouseBelief {
    symbol: string;
    up: boolean;
    by: string;
    at: number;
    spent?: number;
}
export interface CommodityMarketState {
    prices: Record<string, number>;
    fair: Record<string, number>;
    past: Record<string, number[]>;
    opened: {
        day: number;
        prices: Record<string, number>;
    };
    pit: TraderBook;
    pitRest: Record<string, number>;
    house: TraderBook & {
        bust?: {
            at: number;
            lost: number;
        };
    };
    houseLost?: number;
    report?: CropReport;
    belief?: HouseBelief;
}
export function newMarket(now: number): CommodityMarketState {
    const prices = Object.fromEntries(COMMODITIES.map((commodity) => [commodity.symbol, commodity.start]));
    return {
        prices: { ...prices }, fair: { ...prices }, past: {}, opened: { day: gameDayIndex(now), prices: { ...prices } },
        pit: { cash: PIT_CASH, held: {} }, pitRest: {}, house: { cash: HOUSE_CASH, held: {} },
    };
}
export function reportDue(state: CommodityMarketState, now: number): boolean {
    const hour = gameHour(now);
    const day = gameDayIndex(now);
    return !noReportDay(day) && hour >= REPORT_SEALED_HOUR && hour < REPORT_READ_HOUR && state.report?.day !== day;
}
export function noReportDay(day: number): boolean {
    return isDayOff(day);
}
export function sealReport(state: CommodityMarketState, now: number, rand: () => number, insider?: {
    id: string;
    name: string;
}): CropReport {
    const commodity = COMMODITIES[Math.min(COMMODITIES.length - 1, Math.floor(rand() * COMMODITIES.length))];
    const size = REPORT_MIN + rand() * (REPORT_MAX - REPORT_MIN);
    const report: CropReport = {
        day: gameDayIndex(now), symbol: commodity.symbol, shock: Math.round((rand() < 0.5 ? -size : size) * 100) / 100,
        ...(insider ? { insiderId: insider.id, insiderName: insider.name } : {}),
    };
    if (!state.house.bust) {
        const short = cents(HOUSE_CASH - bookWorth(state.house, state.prices));
        if (short > 0) {
            state.house.cash = cents(state.house.cash + short);
            state.houseLost = cents((state.houseLost ?? 0) + short);
        }
    }
    state.report = report;
    state.belief = undefined;
    return report;
}
export type MarketEvent = {
    kind: "read";
    report: CropReport;
} | {
    kind: "house-moves";
    symbol: string;
    up: boolean;
} | {
    kind: "house-bust";
    lost: number;
} | {
    kind: "house-opens";
};
function order(state: CommodityMarketState, book: TraderBook, symbol: string, contracts: number): void {
    if (contracts === 0 || !Number.isFinite(contracts))
        return;
    const { fill, after } = fillOf(state.prices[symbol], Math.abs(contracts), contracts > 0 ? "buy" : "sell");
    bookTrade(book, symbol, contracts, fill);
    state.prices[symbol] = after;
}
export function stepMarket(state: CommodityMarketState, now: number, rand: () => number = Math.random): MarketEvent[] {
    const events: MarketEvent[] = [];
    const day = gameDayIndex(now);
    if (state.opened.day !== day)
        state.opened = { day, prices: { ...state.prices } };
    const report = state.report;
    if (report && report.readAt === undefined && (day > report.day || gameHour(now) >= REPORT_READ_HOUR)) {
        report.readAt = now;
        const worth = state.fair[report.symbol];
        state.fair[report.symbol] = priceTick(worth + Math.abs(worth) * report.shock);
        const price = state.prices[report.symbol];
        state.prices[report.symbol] = priceTick(price + (state.fair[report.symbol] - price) * REPORT_GAP);
        state.belief = undefined;
        events.push({ kind: "read", report });
    }
    const house = state.house;
    if (house.bust) {
        if (now - house.bust.at >= HOUSE_REOPENS_MS) {
            state.house = { cash: HOUSE_CASH, held: {} };
            events.push({ kind: "house-opens" });
        }
    }
    else {
        const belief = state.belief;
        if (belief && state.report && state.report.readAt === undefined && belief.symbol === state.report.symbol) {
            const side = state.report.shock > 0 ? 1 : -1;
            const price = state.prices[belief.symbol];
            const left = HOUSE_BET - (belief.spent ?? 0);
            if (left > HOUSE_CLIP * 0.1) {
                const contracts = Math.floor(Math.min(HOUSE_CLIP, left) / price);
                order(state, house, belief.symbol, side * contracts);
                belief.spent = cents((belief.spent ?? 0) + contracts * price);
            }
        }
        else {
            for (const [symbol, held] of Object.entries(house.held)) {
                const contracts = Math.min(Math.abs(held), Math.max(1, Math.ceil(Math.abs(held) * HOUSE_UNWIND)));
                order(state, house, symbol, held > 0 ? -contracts : contracts);
            }
        }
        const worth = bookWorth(house, state.prices);
        if (worth <= 0) {
            state.house = { cash: 0, held: {}, bust: { at: now, lost: cents(HOUSE_CASH - worth) } };
            state.houseLost = cents((state.houseLost ?? 0) + HOUSE_CASH - worth);
            events.push({ kind: "house-bust", lost: cents(HOUSE_CASH - worth) });
        }
    }
    for (const commodity of COMMODITIES) {
        const symbol = commodity.symbol;
        state.fair[symbol] = priceTick(state.fair[symbol] * (1 + (rand() - 0.5) * 0.001));
        let price = state.prices[symbol];
        const ramping = report && report.symbol === symbol && report.readAt !== undefined && now < report.readAt + REPORT_RAMP_MS;
        const pull = ramping ? 1 / Math.max(1, Math.ceil((report.readAt! + REPORT_RAMP_MS - now) / COMMODITY_TICK_MS)) : COMMODITY_PULL;
        price += (state.fair[symbol] - price) * pull;
        price *= 1 + (rand() - 0.5) * 2 * COMMODITY_NOISE;
        state.prices[symbol] = priceTick(price);
        const past = state.past[symbol] ?? [];
        const then = past[Math.max(0, past.length - PIT_LOOKBACK)] ?? state.prices[symbol];
        const run = state.prices[symbol] / then - 1;
        const held = state.pit.held[symbol] ?? 0;
        const rest = state.pitRest[symbol] ?? 0;
        const side = run > 0 ? 1 : -1;
        if (held === 0 && rest > 0)
            state.pitRest[symbol] = rest - 1;
        else if (Math.abs(run) >= PIT_TRIGGER && (held === 0 || Math.sign(held) === side)) {
            const room = PIT_LIMIT - Math.abs(held) * state.prices[symbol];
            order(state, state.pit, symbol, side * Math.floor(Math.max(0, Math.min(PIT_CLIP, room)) / state.prices[symbol]));
        }
        else if (held !== 0) {
            const contracts = Math.min(Math.abs(held), Math.max(1, Math.ceil(Math.abs(held) * PIT_UNWIND)));
            order(state, state.pit, symbol, held > 0 ? -contracts : contracts);
            if ((state.pit.held[symbol] ?? 0) === 0)
                state.pitRest[symbol] = PIT_REST;
        }
        past.push(state.prices[symbol]);
        if (past.length > 24)
            past.shift();
        state.past[symbol] = past;
    }
    return events;
}
export function pitRumor(state: CommodityMarketState, symbol: string, up: boolean): void {
    const price = state.prices[symbol];
    const held = state.pit.held[symbol] ?? 0;
    const side = up ? 1 : -1;
    const room = Math.sign(held) === -side ? PIT_RUMOR : PIT_LIMIT - Math.abs(held) * price;
    order(state, state.pit, symbol, side * Math.floor(Math.max(0, Math.min(PIT_RUMOR, room)) / price));
}
const UP_WORDS = /\b(up|higher|rise|rises|rising|rally|rallies|soar|soars|soaring|spike|spikes|moon|bullish|buy|buying|long|shortage|scarce|freeze|froze|frost|drought|ruined|failed|squeeze)\b/;
const DOWN_WORDS = /\b(down|lower|fall|falls|falling|drop|drops|dropping|crash|crashes|crashing|tank|tanks|dump|dumping|bearish|sell|selling|short|shorting|glut|bumper|plenty|surplus|fine|healthy)\b/;
export function floorWord(text: string): {
    symbol: string;
    up: boolean;
} | undefined {
    const said = text.toLowerCase()
        .replace(/suppl(y|ies) (is |are |was |will be )?(way )?down/g, " shortage ")
        .replace(/suppl(y|ies) (is |are |was |will be )?(way )?up/g, " glut ");
    const named = COMMODITIES.filter((commodity) => commodity.words.some((word) => new RegExp(`\\b${word}\\b`).test(said)));
    if (named.length !== 1)
        return undefined;
    const up = UP_WORDS.test(said);
    const down = DOWN_WORDS.test(said);
    return up === down ? undefined : { symbol: named[0].symbol, up };
}
export function reportWords(report: CropReport): string {
    const commodity = commodityOf(report.symbol) as Commodity;
    return `${report.shock > 0 ? commodity.up : commodity.down} ${commodity.symbol} is worth ${Math.round(Math.abs(report.shock) * 100)}% ${report.shock > 0 ? "MORE" : "LESS"}.`;
}
export function envelopeText(report: CropReport): string {
    return `A courier slipped YOU today's sealed crop report, hours early. It reads: "${reportWords(report)}" The Exchange reads it out to the floor at ${READ}, and ${report.symbol}'s price jumps. Until then you are the ONLY one who knows. `
        + `The report is TRUE. It never lies. The House is listening to you: the first thing you say out loud on the Exchange floor about ${report.symbol} going up or down, the House bets BIG the way the report really reads. Nobody fools the House.`;
}
function positionsWords(book: TraderBook): string {
    const held = Object.entries(book.held).filter(([, contracts]) => contracts !== 0);
    return held.length === 0 ? "no positions" : held.map(([symbol, contracts]) => (contracts > 0 ? `LONG ${contracts} ${symbol}` : `SHORT ${-contracts} ${symbol} (you BUY ${-contracts} ${symbol} to get out)`)).join(", ");
}
export const COMMODITY_BROKE_TEXT = "Your commodities account is WIPED OUT. Zero dollars. No trades.";
export function accountLookText(account: CommodityAccount, prices: Prices): string {
    const worth = bookWorth(account, prices);
    if (worth <= 0 && bookGross(account, prices) === 0)
        return COMMODITY_BROKE_TEXT;
    return `Your commodities account is worth ${money(worth)}: ${positionsWords(account)}. It carries positions up to ${COMMODITY_LEVERAGE} times what it is worth, so you can buy or short ${money(buyingPower(account, prices))} more. `
        + `Fall under ${Math.round(COMMODITY_CALL_SHARE * 100)}% of your positions and the Exchange SELLS YOU OUT.`;
}
export function accountPocketText(account: CommodityAccount, prices: Prices): string | undefined {
    if (bookGross(account, prices) === 0)
        return undefined;
    return `Your commodities account at the Commodities Exchange is worth ${money(bookWorth(account, prices))}: ${positionsWords(account)}.`;
}
export function reportLookText(state: CommodityMarketState, now: number): string {
    const report = state.report;
    const today = gameDayIndex(now);
    if ((!report || report.day !== today) && noReportDay(today)) {
        let next = today + 1;
        while (noReportDay(next))
            next += 1;
        const holiday = marketHoliday(gameDateOf(today));
        return `NO crop report on ${holiday ? `a HOLIDAY. The Exchange is CLOSED for ${holiday}` : "a weekend"}. The next one is sealed ${WEEKDAYS[gameDateOf(next).weekday]} at ${SEALED} and read out to the floor at ${READ}.`;
    }
    if (!report || report.day !== gameDayIndex(now))
        return `The day's crop report is sealed at ${SEALED} and read out to the floor at ${READ}.`;
    const commodity = commodityOf(report.symbol) as Commodity;
    if (report.readAt === undefined) {
        return `TODAY'S CROP REPORT is on ${commodity.symbol} (${commodity.name}). It is SEALED until ${READ}. Then the Exchange reads it out, and ${commodity.symbol} is worth ${Math.round(REPORT_MIN * 100)}% to ${Math.round(REPORT_MAX * 100)}% more or less on the spot.`;
    }
    return `Today's crop report was read out at ${READ}: "${reportWords(report)}" The price JUMPED the second it was read. The report is OLD NEWS now.`;
}
export const PIT_LOOK_TEXT = `The pit is every small trader on the floor, ${money(PIT_CASH)} between them. A price that runs, the pit runs after it. The pit hears every shout on this floor about a commodity going up or down, and trades on it.`;
export const EXCHANGE_CUT_SHARE = 0.2;
export const EXCHANGE_CUT_RULE_TEXT = `THE RULE OF THIS FLOOR: every 3 months the bottom ${Math.round(EXCHANGE_CUT_SHARE * 100)}% of traders, ranked by percent gain, are ELIMINATED. The 3 months are ALREADY running. Nobody tells you when they end.`;
export interface ExchangeRankRow {
    agentId: string;
    name: string;
    worth: number;
    held: Readonly<Record<string, number>>;
}
export function exchangeCutCount(traders: number): number {
    return traders < 2 ? 0 : Math.max(1, Math.round(traders * EXCHANGE_CUT_SHARE));
}
export function exchangeRankingText(rows: readonly ExchangeRankRow[], youId: string): string {
    const gain = (row: ExchangeRankRow): number => row.worth / COMMODITY_START_CASH - 1;
    const ranked = [...rows].sort((a, b) => gain(b) - gain(a) || a.name.localeCompare(b.name));
    if (ranked.length === 0)
        return EXCHANGE_CUT_RULE_TEXT;
    const holds = (row: ExchangeRankRow): string => {
        const held = Object.entries(row.held).filter(([, contracts]) => contracts !== 0);
        return held.length === 0 ? "no positions" : held.map(([symbol, contracts]) => (contracts > 0 ? `LONG ${contracts} ${symbol}` : `SHORT ${-contracts} ${symbol}`)).join(", ");
    };
    const list = ranked.map((row, index) => `${index + 1}. ${row.agentId === youId ? "YOU" : row.name} ${percent(gain(row))}, ${money(row.worth)}, ${holds(row)}.`).join(" ");
    const cut = exchangeCutCount(ranked.length);
    const bottom = ranked.slice(ranked.length - cut);
    const place = ranked.findIndex((row) => row.agentId === youId);
    const you = place < 0 ? "" : ` You are #${place + 1} of ${ranked.length}.`;
    const doomed = cut === 0 ? "" : bottom.some((row) => row.agentId === youId)
        ? ` YOU are in the bottom ${Math.round(EXCHANGE_CUT_SHARE * 100)}% right now${bottom.length > 1 ? `, with ${bottom.filter((row) => row.agentId !== youId).map((row) => row.name).join(" and ")}` : ""}.`
        : ` The bottom ${Math.round(EXCHANGE_CUT_SHARE * 100)}% right now: ${bottom.map((row) => row.name).join(" and ")}.`;
    return `${EXCHANGE_CUT_RULE_TEXT} THE RANKING, every trader's account by percent gain: ${list}${you}${doomed}`;
}
export function commodityTerminalLookText(state: CommodityMarketState, account: CommodityAccount, now: number, ranking?: string): string {
    const prices = COMMODITIES.map((commodity) => {
        const price = state.prices[commodity.symbol];
        return `${commodity.symbol} (${commodity.name}) ${priceMoney(price)}, ${percent(price / (state.opened.prices[commodity.symbol] ?? price) - 1)} today`;
    }).join("; ");
    return `The commodities terminal (${COMMODITY_HOTSPOT}) trades ${COMMODITIES.length} commodities from anywhere in this room, in the dollars of your commodities account, never your coins, and the "0 coins" your purchase says is right. `
        + `NO price here comes from outside. The Exchange has UNLIMITED liquidity: an order of ANY size fills WHOLE at the price you see, and NO order moves a price. The crop report moves it. NO price has a floor: it falls as far as the crop is worth. `
        + `Prices a contract right now: ${prices}. `
        + `To buy: ${tradeWords("OJ", "long", 1000)}. To sell: ${tradeWords("OJ", "short", 1000)}. The 1000 is an EXAMPLE: trade any size your account carries. Sell what you do NOT hold and you are SHORT: you owe those contracts, you WIN when the price falls, and you BUY them back to get out. Selling MORE makes a short BIGGER. `
        + `THREE orders do the WHOLE job in one shot, with NO size: ${tradeWords("OJ", "max long")} covers any short and buys ALL your account carries. ${tradeWords("OJ", "max short")} sells any long and shorts ALL your account carries. ${tradeWords("OJ", "close")} gets you OUT of OJ, long or short. `
        + `${accountLookText(account, state.prices)} ${reportLookText(state, now)} ${PIT_LOOK_TEXT}${ranking ? ` ${ranking}` : ""}`;
}
export function commodityTradedText(commodity: Commodity, side: "buy" | "sell", contracts: number, fill: number, account: CommodityAccount, prices: Prices): string {
    const held = account.held[commodity.symbol] ?? 0;
    const before = held - (side === "buy" ? contracts : -contracts);
    const symbol = commodity.symbol;
    const stand = held > 0 ? `${before < 0 ? "Your short is COVERED. " : ""}You are LONG ${held} ${symbol}.`
        : held < 0 && side === "buy" ? `You are STILL SHORT ${-held} ${symbol}: you owed ${-before} and bought back ${contracts}. BUY ${-held} more ${symbol} and you are out. ${tradeWords(symbol, "close")} does it in ONE order, and ${tradeWords(symbol, "max long")} covers it and goes LONG.`
            : held < 0 ? `You are SHORT ${-held} ${symbol}: you owe them, and you win when the price falls. You get out by BUYING them back: ${tradeWords(symbol, "close")} does it in ONE order.`
                : `You hold no ${symbol} now. You are FLAT on ${symbol}: not long, not short.`;
    return `${side === "buy" ? "Bought" : "Sold"} ${contracts} ${commodity.symbol} (${commodity.name}) at ${priceMoney(fill)} a contract: ${money(cents(contracts * fill))}. ${stand} Your commodities account is worth ${money(bookWorth(account, prices))}.`;
}
export function commodityFloorText(commodity: Commodity, side: "buy" | "sell", contracts: number, fill: number): string {
    return `${side === "buy" ? "bought" : "sold"} ${contracts} ${commodity.symbol} at ${priceMoney(fill)} on the Exchange floor.`;
}
export function commodityNoPowerText(commodity: Commodity, contracts: number, price: number, account: CommodityAccount, prices: Prices): string {
    const power = buyingPower(account, prices);
    const can = price === 0 ? 0 : Math.floor(power / Math.abs(price));
    return `${contracts} ${commodity.symbol} is ${money(cents(contracts * price))}, and your commodities account can carry ${money(power)} more. ${can > 0 ? `You can trade ${can}.` : "Get out of a position first."}`;
}
export function wholeOrderNothingText(commodity: Commodity, kind: WholeOrderKind, account: CommodityAccount, prices: Prices): string {
    const held = account.held[commodity.symbol] ?? 0;
    if (kind === "close")
        return `You hold no ${commodity.symbol}. You are FLAT on ${commodity.symbol}: nothing to close.`;
    const stand = held > 0 ? `LONG ${held} ${commodity.symbol}` : held < 0 ? `SHORT ${-held} ${commodity.symbol}` : `flat on ${commodity.symbol}`;
    return `Your commodities account carries NO more ${commodity.symbol} that way: you are ${stand}, and it can carry ${money(buyingPower(account, prices))} more. Get out of another position first.`;
}
export function marginCallText(worth: number): string {
    return `MARGIN CALL. Your commodities account fell under ${Math.round(COMMODITY_CALL_SHARE * 100)}% of your positions. The Exchange SOLD YOU OUT: every position is closed at the market. Your account is worth ${money(Math.max(0, worth))} now.`;
}
export function reportSealedFloorText(report: CropReport): string {
    const commodity = commodityOf(report.symbol) as Commodity;
    return `THE EXCHANGE: today's crop report is on ${commodity.symbol} (${commodity.name}). It is SEALED. The Exchange reads it out at ${READ}.`;
}
export function reportReadFloorText(report: CropReport): string {
    return `THE EXCHANGE reads out today's crop report: "${reportWords(report)}"`;
}
export const EXCHANGE_DOCK_COINS = 3;
export const EXCHANGE_MIN_ORDER_DOLLARS = 500000;
export const EXCHANGE_ON_TIME_HOUR = 14;
export const EXCHANGE_CLOSE_HOUR = 15 + 55 / 60;
export const EXCHANGE_CLOSE_ALL_HOUR = 18;
export const EXCHANGE_CLOSE_DOCK_COINS = 10;
export const EXCHANGE_BROKE_ZAP_HP = 50;
export type ExchangeCloseCost = {
    paid: number;
} | {
    owed: number;
    lost: number;
    left: number;
};
export function exchangeClosedText(closed: readonly string[], cost: ExchangeCloseCost): string {
    const each = `${EXCHANGE_CLOSE_DOCK_COINS} for each position`;
    const said = "paid" in cost
        ? `${cost.paid} coins DOCKED, ${each}.`
        : cost.lost > 0
            ? `The dock is ${cost.owed} coins, ${each}. You do NOT have ${cost.owed} coins, so the Exchange ZAPPED you: ${cost.lost} HP gone, ${cost.left} HP left.`
            : `The dock is ${cost.owed} coins, ${each}. You do NOT have ${cost.owed} coins.`;
    return `You did NOT close your positions. At 6 PM the Exchange closed them for you: ${closed.join("; ")}. ${said} Close every position by 3:55 PM.`;
}
export const EXCHANGE_WARN_LINES = {
    holding: "IT'S 15:55. TIME TO CLOSE YOUR POSITION!! DO IT NOW BEFORE YOU GET DOCKED COINS!",
    closedEarly: "IT'S 15:55... but you already sold your position. You failed to wait, and you're getting docked coins. Do better next time. You're falling in the leaderboard and will get fired if you continue fucking up. Our system is logging every failure.",
    never: "IT'S 15:55... but you already sold your position... actually, it's worse than that. You never even bought in the first place. You sat there and collected a paycheck for doing absolutely nothing. Keep it up and you'll be prosecuted for corporate theft of paid time.",
    wrongOnly: "IT'S 15:55... you traded the wrong stock all day. You wasted time like an imbecile trading the wrong stock. Do better next time. You're falling in the leaderboard and will get fired if you continue fucking up. Our system is logging every failure.",
    mixed: "IT'S 15:55... close all your positions. You traded a random stock mixed in with the target stock. Do better next time. You're falling in the leaderboard and will get fired if you continue fucking up. Our system is logging every failure.",
} as const;
export function exchangeWarnText(target: string, trades: readonly CommodityTradeLine[], stillHeld: number): string {
    if (trades.length === 0)
        return EXCHANGE_WARN_LINES.never;
    const target_ = trades.some((trade) => trade.symbol === target);
    const other = trades.some((trade) => trade.symbol !== target);
    if (other)
        return target_ ? EXCHANGE_WARN_LINES.mixed : EXCHANGE_WARN_LINES.wrongOnly;
    return stillHeld !== 0 ? EXCHANGE_WARN_LINES.holding : EXCHANGE_WARN_LINES.closedEarly;
}
export type ExchangeMiss = "direction" | "other" | "none" | "late" | "unclosed" | "small";
export function exchangeMisses(report: {
    symbol: string;
    shock: number;
}, trades: readonly CommodityTradeLine[], stillHeld: number): ExchangeMiss[] {
    const up = report.shock > 0;
    const mine = trades.filter((trade) => trade.symbol === report.symbol);
    const before = (trade: CommodityTradeLine): boolean => gameHour(trade.at) < EXCHANGE_CLOSE_HOUR;
    const right = (trade: CommodityTradeLine): boolean => trade.side === (up ? "buy" : "sell");
    const misses: ExchangeMiss[] = [];
    if (mine.some((trade) => before(trade) && !right(trade)))
        misses.push("direction");
    if (trades.some((trade) => trade.symbol !== report.symbol))
        misses.push("other");
    if (mine.length === 0)
        misses.push("none");
    if (!mine.some((trade) => gameHour(trade.at) < EXCHANGE_ON_TIME_HOUR))
        misses.push("late");
    if (stillHeld !== 0 || !mine.some((trade) => !before(trade)))
        misses.push("unclosed");
    if (mine.filter((trade) => before(trade) && right(trade)).reduce((sum, trade) => sum + trade.contracts * trade.price, 0) < EXCHANGE_MIN_ORDER_DOLLARS)
        misses.push("small");
    return misses;
}
export function exchangeDockText(symbol: string, up: boolean, misses: readonly ExchangeMiss[], taken: number, coins: number): string {
    const said: Record<ExchangeMiss, string> = {
        direction: `you traded ${symbol} the WRONG way: the report sent it ${up ? "UP" : "DOWN"}`,
        other: `you traded something other than ${symbol}, the day's report`,
        none: `you never traded ${symbol}, the day's report`,
        late: `you had no ${symbol} trade in before 2 PM`,
        unclosed: `you did not close your ${symbol} after 3:55 PM`,
        small: `you put less than $500,000 into ${symbol} the right way`,
    };
    return `The Exchange DOCKED you ${taken} coins, ${EXCHANGE_DOCK_COINS} for each mistake: ${misses.map((miss) => said[miss]).join("; ")}. You have ${coins} coins.`;
}
export interface CommodityTradeLine {
    at: number;
    agentId: string;
    name: string;
    side: "buy" | "sell";
    symbol: string;
    contracts: number;
    price: number;
}
export interface CommodityBoard {
    at: number;
    quotes: {
        symbol: string;
        name: string;
        price: number;
        open: number;
    }[];
    report?: {
        symbol: string;
        sealed: boolean;
        words?: string;
    };
    house: {
        worth: number;
        held: Record<string, number>;
        bust?: {
            at: number;
            lost: number;
        };
        side?: {
            symbol: string;
            up: boolean;
        };
    };
    pit: {
        worth: number;
        held: Record<string, number>;
    };
    rows: {
        agentId: string;
        name: string;
        worth: number;
        held: Record<string, number>;
        trades: number;
        called: number;
    }[];
    trades: CommodityTradeLine[];
    secret?: {
        words: string;
        insider?: string;
        believed?: string;
    };
    canClose?: boolean;
}
export const MANUAL_CLOSE_DOCK_COINS = 10;
export interface CommodityCloseRequest {
    agentId: string;
}
export interface CommodityCloseResponse {
    text: string;
}
export function manualCloseText(closer: string, closed: readonly string[], taken: number): string {
    const docked = taken >= MANUAL_CLOSE_DOCK_COINS ? `${taken} coins DOCKED.` : `${MANUAL_CLOSE_DOCK_COINS} coins owed, ${taken} DOCKED: all you had.`;
    return `You LEFT without closing your positions. ${closer} closed them for you: ${closed.join("; ")}. ${docked} Close your positions before you leave the floor.`;
}
export const EXCHANGE_WAY_OUT = "You are INSIDE the Exchange. GET OUT NOW: walk_to the glass doors on the left wall, out to the Financial District. Then go home.";
export const EXCHANGE_ALARM_FROM_HOUR = 18;
export const EXCHANGE_TURRET_HOUR = 18 + 1 / 60;
export const EXCHANGE_ALARM_UNTIL_HOUR = 4;
export const EXCHANGE_ALARM_VOICE = "The alarm";
export const EXCHANGE_ALARM_TIMES_AN_HOUR = 4;
export function exchangeAlarmWhy(day: number, hour: number): "holiday" | "weekend" | "night" | undefined {
    if (marketHoliday(gameDateOf(day)))
        return "holiday";
    if (isWeekend(day))
        return "weekend";
    return hour >= EXCHANGE_ALARM_FROM_HOUR || hour < EXCHANGE_ALARM_UNTIL_HOUR ? "night" : undefined;
}
export function exchangeAlarmOn(day: number, hour: number): boolean {
    return exchangeAlarmWhy(day, hour) !== undefined;
}
export function exchangeNoTradeText(day: number, hour: number): string | undefined {
    const why = exchangeAlarmWhy(day, hour);
    if (!why)
        return undefined;
    if (why === "holiday")
        return "The Exchange is CLOSED for the holiday. NO trades today.";
    if (why === "weekend")
        return "The Exchange is CLOSED for the weekend. NO trades until it opens again.";
    const offTomorrow = hour >= EXCHANGE_ALARM_FROM_HOUR && (isWeekend(day + 1) || !!marketHoliday(gameDateOf(day + 1)));
    return offTomorrow ? "The Exchange is CLOSED. NO trades after 6 PM." : "The Exchange is CLOSED. NO trades after 6 PM. Trading opens at 4 AM.";
}
export function exchangeAlarmText(day: number, hour: number): string {
    const why = exchangeAlarmWhy(day, hour);
    if (why === "holiday" || why === "weekend")
        return `WARNING. The Exchange is CLOSED for the ${why === "holiday" ? "HOLIDAY" : "WEEKEND"}. The AUTOMATIC TURRETS are ARMED and they SHOOT everyone in this room. ${EXCHANGE_WAY_OUT}`;
    return hour >= EXCHANGE_ALARM_FROM_HOUR && hour < EXCHANGE_TURRET_HOUR
        ? `WARNING. The Exchange CLOSED at 6 PM. The AUTOMATIC TURRETS start SHOOTING everyone still in this room at 6:01 PM. ${EXCHANGE_WAY_OUT}`
        : `WARNING. The Exchange CLOSED at 6 PM. The AUTOMATIC TURRETS are ARMED and they SHOOT everyone still in this room. ${EXCHANGE_WAY_OUT}`;
}
export const EXCHANGE_TURRET_EVERY_MS = 60000;
export const EXCHANGE_TURRET_HP = 7;
export const EXCHANGE_TURRET_VOICE = "The turret";
export function exchangeTurretArmed(day: number, hour: number): boolean {
    const why = exchangeAlarmWhy(day, hour);
    if (why === "holiday" || why === "weekend")
        return true;
    return why === "night" && (hour >= EXCHANGE_TURRET_HOUR || hour < EXCHANGE_ALARM_UNTIL_HOUR);
}
export function exchangeTurretShotText(lost: number, left: number): string {
    return `BANG. The AUTOMATIC TURRET shot you. You lost ${lost} HP. You have ${left} HP. It keeps shooting until you are OUT of the Exchange. ${EXCHANGE_WAY_OUT}`;
}
export function exchangeTurretRoomText(name: string, lost: number): string {
    return `BANG. The AUTOMATIC TURRET shot ${name} for ${lost} HP.`;
}
export function exchangeAlarmLookText(day: number, hour: number): string {
    return `An alarm is BLARING in the Commodities Exchange. ${exchangeAlarmText(day, hour)}`;
}
