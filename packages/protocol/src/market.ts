import { type GameDate, WEEKDAYS, gameDateOf, gameDayIndex } from "./gameClock.js";
function nthWeekday(year: number, month: number, weekday: number, nth: number): number {
    if (nth > 0) {
        const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
        return 1 + ((weekday - first + 7) % 7) + (nth - 1) * 7;
    }
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const last = new Date(Date.UTC(year, month - 1, lastDay)).getUTCDay();
    return lastDay - ((last - weekday + 7) % 7);
}
function easter(year: number): [
    number,
    number
] {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    return [month, ((h + l - 7 * m + 114) % 31) + 1];
}
function fixed(date: GameDate, month: number, day: number): boolean {
    const weekday = new Date(Date.UTC(date.year, month - 1, day)).getUTCDay();
    const kept = new Date(Date.UTC(date.year, month - 1, day + (weekday === 6 ? -1 : weekday === 0 ? 1 : 0)));
    return kept.getUTCMonth() + 1 === date.month && kept.getUTCDate() === date.day;
}
export function marketHoliday(date: GameDate): string | undefined {
    const { year, month, day, weekday } = date;
    if (month === 1 && ((day === 1 && weekday !== 6 && weekday !== 0) || (day === 2 && weekday === 1)))
        return "New Year's Day";
    if (month === 1 && day === nthWeekday(year, 1, 1, 3))
        return "Martin Luther King Jr. Day";
    if (month === 2 && day === nthWeekday(year, 2, 1, 3))
        return "Presidents' Day";
    const [easterMonth, easterDay] = easter(year);
    const goodFriday = new Date(Date.UTC(year, easterMonth - 1, easterDay - 2));
    if (goodFriday.getUTCMonth() + 1 === month && goodFriday.getUTCDate() === day)
        return "Good Friday";
    if (month === 5 && day === nthWeekday(year, 5, 1, -1))
        return "Memorial Day";
    if (fixed(date, 6, 19))
        return "Juneteenth";
    if (fixed(date, 7, 4))
        return "Independence Day";
    if (month === 9 && day === nthWeekday(year, 9, 1, 1))
        return "Labor Day";
    if (month === 11 && day === nthWeekday(year, 11, 4, 4))
        return "Thanksgiving";
    if (fixed(date, 12, 25))
        return "Christmas";
    return undefined;
}
export function marketClosedWhy(index: number): string | undefined {
    const date = gameDateOf(index);
    if (date.weekday === 0 || date.weekday === 6)
        return `it's ${WEEKDAYS[date.weekday]}`;
    const holiday = marketHoliday(date);
    return holiday ? `it's ${holiday}` : undefined;
}
export interface MarketDay {
    day: number;
    date: string;
    open: boolean;
    why?: string;
    opensIn?: number;
}
export function marketAt(real: number): {
    day: number;
    open: boolean;
    why?: string;
    opensIn?: number;
} {
    const day = gameDayIndex(real);
    const why = marketClosedWhy(day);
    if (!why)
        return { day, open: true };
    let opensIn = 1;
    while (opensIn < 10 && marketClosedWhy(day + opensIn))
        opensIn += 1;
    return { day, open: false, why, opensIn };
}
function opensWords(opensIn: number): string {
    return opensIn === 1 ? "tomorrow" : `in ${opensIn} days`;
}
export function marketLookText(market: {
    open: boolean;
    why?: string;
    opensIn?: number;
}): string {
    return market.open
        ? "The market is OPEN today."
        : `The market is CLOSED today: ${market.why}. No orders, and the prices stand still at the close. It opens again ${opensWords(market.opensIn ?? 1)}.`;
}
export function marketClosedText(market: {
    why?: string;
    opensIn?: number;
}): string {
    return `The market is CLOSED: ${market.why}. Nobody trades today. It opens again ${opensWords(market.opensIn ?? 1)}. Come back then.`;
}
