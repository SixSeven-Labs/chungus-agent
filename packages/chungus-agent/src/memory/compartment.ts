import { CITY_ZONE_MS, cityWall } from "@chungus/protocol";
import type { Remembered } from "./record.js";
export const WORK_ROOM = "Commodities Exchange";
export const WEEK_CLOSE_HOUR = 18;
const DAY_MS = 86400000;
const FRIDAY = 5;
const SATURDAY = 6;
const SUNDAY = 0;
const LEFT_WORK = new RegExp(`^You came into .+ from ${WORK_ROOM}\\.`);
export interface Compartment {
    key: string;
    weekend: boolean;
    keep: (event: Remembered) => boolean;
}
function dayStart(ms: number): number {
    return Math.floor((ms + CITY_ZONE_MS) / DAY_MS) * DAY_MS - CITY_ZONE_MS;
}
export function compartmentAt(events: readonly Remembered[], nowMs: number): Compartment {
    const fridays = new Map<number, Remembered[]>();
    for (const event of events) {
        if (cityWall(event.ms).weekday !== FRIDAY)
            continue;
        const day = dayStart(event.ms);
        const list = fridays.get(day);
        if (list)
            list.push(event);
        else
            fridays.set(day, [event]);
    }
    const starts = new Map<number, number>();
    const startOf = (friday: number): number => {
        const known = starts.get(friday);
        if (known !== undefined)
            return known;
        const close = friday + WEEK_CLOSE_HOUR * 3600000;
        let left: number | null = null;
        let inside = false;
        let start: number | null = null;
        for (const event of fridays.get(friday) ?? []) {
            const walkedOut = event.kind === "entered" && LEFT_WORK.test(event.text);
            if (event.ms < close) {
                if (event.room === WORK_ROOM) {
                    inside = true;
                    left = null;
                }
                else if (walkedOut) {
                    left = event.ms;
                    inside = false;
                }
            }
            else if (walkedOut && inside) {
                start = event.ms;
                break;
            }
        }
        if (start === null)
            start = inside ? friday + DAY_MS : left ?? close;
        starts.set(friday, start);
        return start;
    };
    const weekendOf = (ms: number): number | undefined => {
        const weekday = cityWall(ms).weekday;
        const friday = weekday === FRIDAY ? dayStart(ms) : weekday === SATURDAY ? dayStart(ms) - DAY_MS : weekday === SUNDAY ? dayStart(ms) - 2 * DAY_MS : undefined;
        if (friday === undefined)
            return undefined;
        const start = startOf(friday);
        return ms > start ? start : undefined;
    };
    const since = weekendOf(nowMs);
    return since !== undefined
        ? { key: `weekend:${since}`, weekend: true, keep: (event) => event.ms > since }
        : { key: "work", weekend: false, keep: (event) => weekendOf(event.ms) === undefined };
}
export const WEEKEND_LINE = "It is the WEEKEND. The work week is DONE and off your mind until Monday. Go explore the city.";
