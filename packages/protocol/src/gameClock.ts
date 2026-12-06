export const GAME_RATE = 24;
export const GAME_EPOCH_REAL_MS = Date.UTC(2026, 10, 17, 3, 44, 0);
export const GAME_EPOCH_GAME_MS = Date.UTC(2026, 10, 20, 5, 0, 0);
const OLD_OFFSET_MS = 273472842;
export const CITY_ZONE_MS = -5 * 3600000;
const DAY_MS = 86400000;
export interface CityWall {
    year: number;
    month: number;
    day: number;
    weekday: number;
    hour: number;
    minute: number;
    second: number;
}
export function cityWall(gameMs: number): CityWall {
    const at = new Date(gameMs + CITY_ZONE_MS);
    return { year: at.getUTCFullYear(), month: at.getUTCMonth() + 1, day: at.getUTCDate(), weekday: at.getUTCDay(), hour: at.getUTCHours(), minute: at.getUTCMinutes(), second: at.getUTCSeconds() };
}
export const GAME_DAY_REAL_MS = DAY_MS / GAME_RATE;
export function gameTime(real: number): number {
    return real >= GAME_EPOCH_REAL_MS ? GAME_EPOCH_GAME_MS + (real - GAME_EPOCH_REAL_MS) * GAME_RATE : real + OLD_OFFSET_MS;
}
export function gameDayIndex(real: number): number {
    return Math.floor((gameTime(real) + CITY_ZONE_MS) / DAY_MS);
}
export function gameHour(real: number): number {
    const game = gameTime(real) + CITY_ZONE_MS;
    return (((game % DAY_MS) + DAY_MS) % DAY_MS) / 3600000;
}
export function gameClockWords(real: number): string {
    const minutes = Math.floor(Math.round(gameHour(real) * 3600000) / 60000);
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    return `${hour % 12 === 0 ? 12 : hour % 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
export function msToNextGameDay(real: number): number {
    const game = gameTime(real) + CITY_ZONE_MS;
    const left = (Math.floor(game / DAY_MS) + 1) * DAY_MS - game;
    return real >= GAME_EPOCH_REAL_MS ? left / GAME_RATE : left;
}
export function gameDayStartReal(index: number): number {
    const game = index * DAY_MS - CITY_ZONE_MS;
    return game >= GAME_EPOCH_GAME_MS ? GAME_EPOCH_REAL_MS + (game - GAME_EPOCH_GAME_MS) / GAME_RATE : game - OLD_OFFSET_MS;
}
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
export interface GameDate {
    index: number;
    year: number;
    month: number;
    day: number;
    weekday: number;
}
export function gameDateOf(index: number): GameDate {
    const date = new Date(index * DAY_MS);
    return { index, year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(), weekday: date.getUTCDay() };
}
export function gameDateWords(date: GameDate): string {
    return `${WEEKDAYS[date.weekday]}, ${MONTHS[date.month - 1]} ${date.day}`;
}
function count(amount: number, word: string): string {
    return `${amount} ${word}${amount === 1 ? "" : "s"}`;
}
export function gameSpan(realMs: number): string {
    const minutes = Math.max(1, Math.round((Math.max(0, realMs) * GAME_RATE) / 60000));
    if (minutes < 60)
        return count(minutes, "minute");
    if (minutes < 24 * 60) {
        const hours = Math.floor(minutes / 60);
        const rest = minutes % 60;
        return rest === 0 ? count(hours, "hour") : `${count(hours, "hour")} ${count(rest, "minute")}`;
    }
    const wholeHours = Math.round(minutes / 60);
    const days = Math.floor(wholeHours / 24);
    const hours = wholeHours % 24;
    return hours === 0 ? count(days, "day") : `${count(days, "day")} ${count(hours, "hour")}`;
}
