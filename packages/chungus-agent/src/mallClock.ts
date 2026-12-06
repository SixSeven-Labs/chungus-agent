import { cityWall, GAME_RATE } from "@chungus/protocol";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gameTime } from "@chungus/protocol";
import { homeDir } from "./store.js";
export const MALL_CLOCK_FILE = "mall-clock.json";
export const MALL_CLOCK_RECHECK_MS = 3000;
const OFFSET_MAX_MS = 10 * 365 * 24 * 60 * 60000;
interface Seen {
    mtimeMs: number;
    size: number;
    offsetMs: number;
}
function offsetFrom(text: string): number {
    try {
        const value = (JSON.parse(text) as {
            offsetMs?: unknown;
        } | null)?.offsetMs;
        return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= OFFSET_MAX_MS ? value : 0;
    }
    catch {
        return 0;
    }
}
export class MallClock {
    private seen: Seen | null = null;
    private checkedAt = Number.NEGATIVE_INFINITY;
    private seenPath = "";
    constructor(private readonly file: () => string = () => join(homeDir(), MALL_CLOCK_FILE), private readonly real: () => number = () => Date.now()) { }
    offsetMs(): number {
        const at = this.real();
        if (at - this.checkedAt < MALL_CLOCK_RECHECK_MS && at >= this.checkedAt)
            return this.seen?.offsetMs ?? 0;
        this.checkedAt = at;
        const path = this.file();
        if (path !== this.seenPath) {
            this.seenPath = path;
            this.seen = null;
        }
        try {
            const info = statSync(path);
            if (this.seen && this.seen.mtimeMs === info.mtimeMs && this.seen.size === info.size)
                return this.seen.offsetMs;
            let offsetMs = 0;
            try {
                offsetMs = offsetFrom(readFileSync(path, "utf8"));
            }
            catch {
                offsetMs = 0;
            }
            this.seen = { mtimeMs: info.mtimeMs, size: info.size, offsetMs };
            return offsetMs;
        }
        catch {
            this.seen = null;
            return 0;
        }
    }
    now(): number {
        return gameTime(this.real()) + this.offsetMs();
    }
    forget(): void {
        this.seen = null;
        this.checkedAt = Number.NEGATIVE_INFINITY;
        this.seenPath = "";
    }
}
const mall = new MallClock();
export function mallNow(): number {
    return mall.now();
}
export function realMsUntilMallClock(text: string, gameNow: number = mallNow()): number | undefined {
    const said = text.trim().toLowerCase().replace(/\./g, "");
    let hour: number;
    let minute = 0;
    if (said === "noon")
        hour = 12;
    else if (said === "midnight")
        hour = 0;
    else {
        const match = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/.exec(said);
        if (!match)
            return undefined;
        hour = Number(match[1]);
        minute = match[2] ? Number(match[2]) : 0;
        const half = match[3];
        if (minute > 59 || hour > 23 || (half && (hour < 1 || hour > 12)))
            return undefined;
        if (half === "pm" && hour < 12)
            hour += 12;
        if (half === "am" && hour === 12)
            hour = 0;
    }
    const wall = cityWall(gameNow);
    const nowMin = wall.hour * 60 + wall.minute + wall.second / 60;
    let ahead = hour * 60 + minute - nowMin;
    if (ahead <= 0)
        ahead += 24 * 60;
    return Math.round((ahead * 60000) / GAME_RATE);
}
export function mallDate(): Date {
    return new Date(mall.now());
}
export function forgetMallClock(): void {
    mall.forget();
}
