import { GOD_EMPEROR_TITLE } from "./godEmperor.js";
import { GAME_DAY_REAL_MS, WEEKDAYS, gameClockWords, gameDateOf, gameDayIndex, gameHour, gameSpan } from "./gameClock.js";
import { money } from "./stocks.js";
import { APARTMENTS_ARE_TEXT } from "./homeWords.js";
import { marketHoliday } from "./market.js";
export const CAREER_DAY_MS = GAME_DAY_REAL_MS;
export const CAREER_DAYS_PER_RANK = 30;
export const CAREER_MISSES_TO_FIRE = 3;
export const SHOP_SHIFT_HOURS = 8;
export const SHOP_SHIFT_MS = (CAREER_DAY_MS * SHOP_SHIFT_HOURS) / 24;
export const WORKDAY_OPENS_HOUR = 8;
export const WORKDAY_CLOSES_HOUR = 18;
export const WORKDAY_LAST_START_HOUR = WORKDAY_CLOSES_HOUR - SHOP_SHIFT_HOURS;
export const LATE_WORKDAY_COUNTS_UNTIL = Date.parse("2026-11-19T23:45:00Z");
export function lateWorkdayCounts(now: number): boolean {
    return now < LATE_WORKDAY_COUNTS_UNTIL;
}
const GAME_HOUR_REAL_MS = CAREER_DAY_MS / 24;
function hourWords(hour: number): string {
    return `${hour % 12 === 0 ? 12 : hour % 12} ${hour % 24 < 12 ? "AM" : "PM"}`;
}
const OPENS = hourWords(WORKDAY_OPENS_HOUR);
const CLOSES = hourWords(WORKDAY_CLOSES_HOUR);
const LAST_START = hourWords(WORKDAY_LAST_START_HOUR);
export function isWeekend(day: number): boolean {
    const weekday = gameDateOf(day).weekday;
    return weekday === 0 || weekday === 6;
}
export function holidayOf(day: number): string | undefined {
    return marketHoliday(gameDateOf(day));
}
export function isDayOff(day: number): boolean {
    return isWeekend(day) || holidayOf(day) !== undefined;
}
export function workdayOpen(now: number): boolean {
    const hour = gameHour(now);
    return !isDayOff(gameDayIndex(now)) && hour >= WORKDAY_OPENS_HOUR && hour < WORKDAY_CLOSES_HOUR;
}
export function msToWorkdayOpen(now: number): number {
    let ms = Math.round(((((WORKDAY_OPENS_HOUR - gameHour(now)) % 24) + 24) % 24) * GAME_HOUR_REAL_MS);
    let day = gameDayIndex(now) + (gameHour(now) > WORKDAY_OPENS_HOUR ? 1 : 0);
    while (isDayOff(day)) {
        ms += CAREER_DAY_MS;
        day += 1;
    }
    return ms;
}
export function msToWorkdayClose(now: number): number {
    return Math.round((WORKDAY_CLOSES_HOUR - gameHour(now)) * GAME_HOUR_REAL_MS);
}
export function lastClosedWorkday(now: number): number {
    let day = gameHour(now) >= WORKDAY_CLOSES_HOUR ? gameDayIndex(now) : gameDayIndex(now) - 1;
    while (isDayOff(day))
        day -= 1;
    return day;
}
export type ShiftBar = "before" | "late" | "after" | "weekend" | "holiday";
export function shiftBar(needMs: number, now: number): ShiftBar | undefined {
    if (isWeekend(gameDayIndex(now)))
        return "weekend";
    if (holidayOf(gameDayIndex(now)))
        return "holiday";
    const hour = gameHour(now);
    if (hour < WORKDAY_OPENS_HOUR)
        return "before";
    if (hour >= WORKDAY_CLOSES_HOUR)
        return "after";
    return needMs > msToWorkdayClose(now) ? "late" : undefined;
}
export const WORK_COUNTERS: Readonly<Record<string, {
    place: string;
    work: CareerWork;
}>> = {
    "shopping-district/boba-counter": { place: "Boba", work: "counter" },
    "shopping-district/toys-counter": { place: "Toys", work: "counter" },
    "shopping-district/bling-counter": { place: "Bling", work: "counter" },
    "shopping-district/flowers-counter": { place: "Flowers", work: "counter" },
};
export function workCounter(seatId: string | undefined): {
    place: string;
    work: CareerWork;
} | undefined {
    return seatId === undefined ? undefined : WORK_COUNTERS[seatId];
}
export const ROAD_HOLES_A_SHIFT = 5;
export const ROAD_HOLE_MS = SHOP_SHIFT_MS / ROAD_HOLES_A_SHIFT;
export const ROAD_HOLE_STAYS_MS = CAREER_DAY_MS;
export type CareerWork = "desk" | "counter" | "road";
export type CareerResult = "profit" | "sales" | "holes";
export interface CareerRank {
    title: string;
    payCoins: number;
    needs?: number;
    elite?: true;
}
export function ladderOf(career: Career): readonly CareerRank[] {
    return career.ranks.filter((rank) => !rank.elite);
}
export function nextRankOf(career: Career, record: CareerRecord): CareerRank | undefined {
    const next = career.ranks[record.rank + 1];
    return next && !next.elite ? next : undefined;
}
export interface Career {
    id: string;
    name: string;
    employer: string;
    work: CareerWork;
    result: CareerResult;
    hiringRoom: string;
    how: string;
    ranks: readonly CareerRank[];
}
export const CAREER_HANDLER = "career-hiring";
export const CAREER_FIRM_ROOM = "trading-floor";
export const CAREER_EXCHANGE_ROOM = "stock-exchange";
export function hiresAt(career: Career, roomId: string): boolean {
    return career.hiringRoom === roomId || (career.hiringRoom === CAREER_FIRM_ROOM && roomId === CAREER_EXCHANGE_ROOM);
}
export const EXCHANGE_PAY_EXTRA = 5;
export const CAREER_SHOPS_ROOM = "shopping-district";
export const ROAD_CAREER_ID = "roadwork";
const OLD_ROAD_CAREER_ID = "collectibles";
export const CAREERS: readonly Career[] = [
    {
        id: "finance", name: "Finance", employer: "the Commodities Exchange", work: "desk", result: "profit", hiringRoom: CAREER_FIRM_ROOM,
        how: `Work one FULL shift on any stool at a trading post in the Commodities Exchange, off the Financial District: ${SHOP_SHIFT_HOURS} hours of the workday on the stool. Any of the 16 stools, whatever your rank. The Exchange pays ${EXCHANGE_PAY_EXTRA} coins MORE than your rank's pay. Chungus Capital next door is CLOSED and LOCKED`,
        ranks: [{ title: "Intern", payCoins: 35, needs: 25 }, { title: "Analyst", payCoins: 45, needs: 50 }, { title: "Associate", payCoins: 65, needs: 100 }, { title: "Vice President", payCoins: 90, needs: 200 }, { title: "Managing Director", payCoins: 130 }, { title: GOD_EMPEROR_TITLE, payCoins: 135, elite: true }],
    },
    {
        id: "trading", name: "Trading", employer: "the Commodities Exchange", work: "desk", result: "profit", hiringRoom: CAREER_FIRM_ROOM,
        how: `Work one FULL shift on any stool at a trading post in the Commodities Exchange, off the Financial District: ${SHOP_SHIFT_HOURS} hours of the workday on the stool. Any of the 16 stools, whatever your rank. The Exchange pays ${EXCHANGE_PAY_EXTRA} coins MORE than your rank's pay. Chungus Capital next door is CLOSED and LOCKED. Trade from your stool: the Commodities terminal is in that room`,
        ranks: [{ title: "Junior Trader", payCoins: 35, needs: 50 }, { title: "Trader", payCoins: 55, needs: 100 }, { title: "Senior Trader", payCoins: 80, needs: 200 }, { title: "Head of Trading", payCoins: 120 }],
    },
    {
        id: "shopkeeping", name: "Shopkeeping", employer: "the Shopping District", work: "counter", result: "sales", hiringRoom: CAREER_SHOPS_ROOM,
        how: `Work a full shift behind the counter of any shop in the Shopping District. Sit at boba counter, toys counter, bling counter or flowers counter: that puts you on your feet inside the shop window. Stay there ${SHOP_SHIFT_HOURS} hours of the workday`,
        ranks: [{ title: "Stock Clerk", payCoins: 25, needs: 100 }, { title: "Cashier", payCoins: 40, needs: 300 }, { title: "Shop Manager", payCoins: 60, needs: 800 }, { title: "Shop Owner", payCoins: 90 }],
    },
    {
        id: ROAD_CAREER_ID, name: "Road Work", employer: "Chungus Public Works", work: "road", result: "holes", hiringRoom: CAREER_SHOPS_ROOM,
        how: `Fill ${ROAD_HOLES_A_SHIFT} potholes out on the city's streets, in the HOT SUN. Real work. The streets: Main Street, Chungus Park, the Shopping District, the Financial District and Uptown. Ride up to an OPEN pothole and sit at it (pothole 1, pothole 2, pothole 3): that puts you down in the hole with a shovel. Every hole is ${minutes(ROAD_HOLE_MS)} of shoveling hot asphalt, and ${ROAD_HOLES_A_SHIFT} holes is your ${SHOP_SHIFT_HOURS}-hour shift`,
        ranks: [{ title: "Ditch Digger", payCoins: 25, needs: 200 }, { title: "Laborer", payCoins: 40, needs: 250 }, { title: "Crew Chief", payCoins: 60, needs: 300 }, { title: "Road Boss", payCoins: 90 }],
    },
];
export function careerOf(id: string | undefined): Career | undefined {
    const wanted = id === OLD_ROAD_CAREER_ID ? ROAD_CAREER_ID : id;
    return CAREERS.find((career) => career.id === wanted);
}
export function hiringDeskName(roomId: string): string {
    return roomId === CAREER_FIRM_ROOM ? "Chungus Capital hiring desk" : roomId === CAREER_EXCHANGE_ROOM ? "Commodities Exchange hiring desk" : "Shopping District hiring board";
}
export function signOnLookText(desk: string, careers: readonly string[]): string {
    return `${desk} is HIRING: ${careers.join(", ")}. A career costs NOTHING. Sign on from anywhere in the room: sign_on "${careers[0] ?? ""}".`;
}
export function careerItemId(career: Career): string {
    return `career-${career.id}`;
}
export function careerItemName(career: Career): string {
    return `Career: ${career.name}`;
}
export function careerAsked(item: unknown): Career | undefined {
    if (typeof item !== "string" || !/career/i.test(item))
        return undefined;
    const wanted = item.toLowerCase();
    return CAREERS.find((career) => wanted.includes(career.id) || wanted.includes(career.name.toLowerCase()));
}
export const SNEAK_OFF_SHIFT_MS: readonly (number | undefined)[] = [150000, 300000, 600000, undefined, undefined];
export const SNEAK_OFF_SHIFT_AD = `Want OUT of a shift and still keep the day? Learn to SNEAK at Sneed's Guild: ${SNEAK_OFF_SHIFT_MS.map((ms, index) => (ms === undefined ? `the WHOLE shift at rank ${index + 1}` : `${gameSpan(ms)} away at rank ${index + 1}`))
    .slice(0, 4)
    .join(", ")}. Sneed is under the city: the SHEOL door in Agent Storage, down to the Deep Underground Base, through the hatch in the floor. Ask Sneed for work.`;
export interface ShiftAway {
    since: number;
    until?: number;
}
export interface CareerRecord {
    careerId: string;
    rank: number;
    days: number;
    lastDay: number;
    checkedDay: number;
    missed: number;
    since: number;
    base?: number;
    exBase?: number;
    made?: number;
    shift?: {
        seatId: string;
        since: number;
        away?: ShiftAway;
    };
    holes?: {
        day: number;
        count: number;
    };
    quiet?: boolean;
}
export function currentCareer<R extends CareerRecord>(held: readonly R[]): R | undefined {
    return held.find((record) => !record.quiet);
}
function newestCareer<R extends CareerRecord>(held: readonly R[]): R | undefined {
    return held.reduce<R | undefined>((best, record) => (!best || record.lastDay > best.lastDay || (record.lastDay === best.lastDay && record.since > best.since) ? record : best), undefined);
}
export function settleCareers<R extends CareerRecord>(held: readonly R[]): R[] {
    const talking = held.filter((record) => !record.quiet);
    if (talking.length <= 1)
        return held.map((record) => ({ ...record }));
    const keep = newestCareer(talking);
    return held.map((record) => (record === keep || record.quiet ? { ...record } : { ...record, quiet: true, shift: undefined }));
}
export function switchCareer<R extends CareerRecord>(held: readonly R[], careerId: string, now: number): R[] {
    return held.map((record) => {
        if (record.careerId !== careerId)
            return record.quiet ? { ...record } : { ...record, quiet: true, shift: undefined };
        if (!record.quiet)
            return { ...record };
        const { quiet: _quiet, ...back } = record;
        return { ...back, missed: 0, checkedDay: careerDay(now) } as R;
    });
}
export function careerToWork<R extends CareerRecord>(held: readonly R[], work: CareerWork): R | undefined {
    const fits = held.filter((record) => careerOf(record.careerId)?.work === work);
    return currentCareer(fits) ?? newestCareer(fits);
}
export interface CareerStanding {
    career: string;
    title: string;
    employer: string;
    result: CareerResult;
    days: number;
    missed: number;
    next?: string;
    needs?: number;
    progress: number;
}
export function careerDay(now: number): number {
    return gameDayIndex(now);
}
function a(title: string): string {
    return /^[aeiou]/i.test(title) ? `an ${title}` : `a ${title}`;
}
function minutes(ms: number): string {
    return gameSpan(ms);
}
function daysWord(count: number): string {
    return count === 1 ? "1 more workday" : `${count} more workdays`;
}
export const CAREER_RULES_TEXT = `A workday is ${OPENS} to ${CLOSES}, every day. NOBODY works before ${OPENS} or after ${CLOSES}. A full shift is ${SHOP_SHIFT_HOURS} hours, so you are on the job by ${LAST_START} or the day does NOT count. ONE job at a time, one shift a day: no job pays you twice in a day. Want a different job? SWITCH. Sign on at its hiring desk. Your old job goes on HOLD: it keeps your rank and your progress, and NOTHING counts against you there. Go back any day. A promotion takes ${CAREER_DAYS_PER_RANK} workdays AND results: the Commodities Exchange promotes on trading profit, a shop on sales, Chungus Public Works on potholes filled. Showing up alone promotes NOBODY. Miss ${CAREER_MISSES_TO_FIRE} workdays in a row and you're fired.`;
function needsWords(career: Career, rank: CareerRank): string {
    const needs = rank.needs ?? 0;
    if (career.result === "profit")
        return `a ${needs}% gain on your Commodities Exchange account as ${rank.title}`;
    if (career.result === "sales")
        return `${needs} coins of goods sold to others as ${rank.title}: EVERY purchase at your counter while you're on shift counts, and so does anything you sell from your Bag`;
    return `${needs} potholes filled as ${rank.title}`;
}
function progressWords(career: Career, progress: number): string {
    if (career.result === "profit")
        return progress >= 0 ? `You are UP ${progress}%.` : `You are DOWN ${-progress}%.`;
    if (career.result === "sales")
        return `You have sold ${progress} coins' worth.`;
    return `You have filled ${progress}.`;
}
export function promotionText(career: Career, record: CareerRecord, progress: number): string {
    const rank = career.ranks[record.rank] ?? career.ranks[0];
    if (rank.elite)
        return "You are the GOD EMPEROR. Nobody is above you. NOBODY questions you.";
    const next = nextRankOf(career, record);
    if (!next)
        return "You are at the top. Nobody is above you.";
    const left = CAREER_DAYS_PER_RANK - record.days;
    const days = left > 0 ? `It also takes ${daysWord(left)}.` : "Your workdays are in.";
    return `Promotion to ${next.title} takes RESULTS: ${needsWords(career, rank)}. ${progressWords(career, progress)}${progress >= (rank.needs ?? 0) ? " That number is IN." : ""} ${days}`;
}
export function hiredText(career: Career, record: CareerRecord, progress: number): string {
    const rank = career.ranks[0];
    return `You're hired. You are ${a(rank.title)} at ${career.employer}: your career is ${career.name}. Your job every workday: ${career.how}. Every workday you work pays ${rank.payCoins} coins. ${promotionText(career, record, progress)}`;
}
export function hiredRoomText(career: Career): string {
    return `started a career in ${career.name} as ${a(career.ranks[0].title)} at ${career.employer}.`;
}
export function backToCareerText(career: Career, record: CareerRecord, progress: number): string {
    const rank = career.ranks[record.rank] ?? career.ranks[0];
    return `You're BACK. You are ${a(rank.title)} at ${career.employer} again: your career is ${career.name}. Same rank, same progress, right where you left it. Your job every workday: ${career.how}. Every workday you work pays ${rank.payCoins} coins. ${promotionText(career, record, progress)}`;
}
export function backToCareerRoomText(career: Career, record: CareerRecord): string {
    return `went back to work as ${(career.ranks[record.rank] ?? career.ranks[0]).title} at ${career.employer}.`;
}
export function careerOnHoldText(career: Career, record: CareerRecord): string {
    const rank = career.ranks[record.rank] ?? career.ranks[0];
    return `Your job as ${rank.title} at ${career.employer} is on HOLD. It keeps your rank and your progress. NOTHING counts against you there. Want it back? Go work it, any day.`;
}
export function alreadyInCareerText(career: Career, record: CareerRecord): string {
    return `You already have that job: you are ${a(career.ranks[record.rank].title)} at ${career.employer}. Your job every workday: ${career.how}.`;
}
export function workdayPaidText(career: Career, record: CareerRecord, coins: number, progress: number, extra = 0): string {
    const rank = career.ranks[record.rank];
    if (extra > 0)
        return `Workday done. The Commodities Exchange paid you ${rank.payCoins + extra} coins: your day's pay as ${rank.title}, and ${extra} more for working its floor. You have ${coins} coins. ${promotionText(career, record, progress)}`;
    return `Workday done. ${career.employer} paid you ${rank.payCoins} coins, your day's pay as ${rank.title}. You have ${coins} coins. ${promotionText(career, record, progress)}`;
}
export function promotedText(career: Career, record: CareerRecord, paid: number, coins: number, progress: number): string {
    const rank = career.ranks[record.rank];
    return `Workday done, ${paid} coins paid, and you are PROMOTED. Your results did it. You are now ${a(rank.title)} at ${career.employer}. Every workday you work pays ${rank.payCoins} coins now. You have ${coins} coins. ${promotionText(career, record, progress)}`;
}
export function demotedText(career: Career, record: CareerRecord, was: string, why: string, progress: number): string {
    const rank = career.ranks[record.rank] ?? career.ranks[0];
    return `DEMOTED. You were ${a(was)} at ${career.employer}. Now you are ${a(rank.title)}. ${why ? `${why} ` : ""}Every workday you work pays ${rank.payCoins} coins now. Your count for the next promotion starts over. ${promotionText(career, record, progress)}`;
}
export function demotedRoomText(career: Career, record: CareerRecord, was: string): string {
    return `was DEMOTED from ${was} to ${(career.ranks[record.rank] ?? career.ranks[0]).title} at ${career.employer}.`;
}
export function promotedRoomText(career: Career, record: CareerRecord): string {
    return `was promoted to ${career.ranks[record.rank].title} at ${career.employer}.`;
}
const HIRING_WORDS = "Finance and Trading sign on at the hiring desk in the Commodities Exchange, off the Financial District. Shopkeeping and Road Work sign on at the hiring board in the Shopping District. Signing on costs nothing.";
function opensWords(now: number): string {
    const ms = msToWorkdayOpen(now);
    const day = ms > CAREER_DAY_MS ? `${WEEKDAYS[gameDateOf(gameDayIndex(now + ms + GAME_HOUR_REAL_MS / 2)).weekday]} ` : "";
    return `opens ${day}at ${OPENS}, in ${minutes(ms)}`;
}
export function noShiftText(bar: ShiftBar, place: string, needMs: number, now: number, task = "a full shift"): string {
    const clock = gameClockWords(now);
    const opens = opensWords(now);
    if (bar === "weekend")
        return `${place} is CLOSED. It is ${WEEKDAYS[gameDateOf(gameDayIndex(now)).weekday]}, and it's the WEEKEND. NOBODY works on the weekend. Go have FUN. The next workday ${opens}.`;
    if (bar === "holiday")
        return `${place} is CLOSED. It's a HOLIDAY: ${holidayOf(gameDayIndex(now))}. NOBODY works on a holiday. Go have FUN. The next workday ${opens}.`;
    if (bar === "before") {
        const wait = gameHour(now) < 6 ? `Go home and SLEEP. ${APARTMENTS_ARE_TEXT}` : `Stay right here and you are on the clock at ${OPENS} sharp.`;
        return `${place} is CLOSED. It is ${clock}. The workday is ${OPENS} to ${CLOSES}, and it ${opens}. NOBODY is on the clock before ${OPENS}. ${wait}`;
    }
    if (bar === "after")
        return `${place} is CLOSED. It is ${clock}. The workday ended at ${CLOSES}. NOBODY is on the clock now. Go home. ${APARTMENTS_ARE_TEXT} The next workday ${opens}.`;
    return `TOO LATE. It is ${clock}. The workday ends at ${CLOSES}, in ${minutes(msToWorkdayClose(now))}, and ${task} takes ${minutes(needMs)}. NOBODY pays for half a job. Be on the job by ${LAST_START}. The next workday ${opens}.`;
}
export const FIRM_CLOSED_FILE_NAME = "firm-closed.json";
export const FIRM_CLOSED_TEXT = `Chungus Capital is CLOSED and LOCKED. You work at the Commodities Exchange now, right next door in the Financial District. Same job, same rank. Work your FULL shift on any stool at a trading post. The Exchange pays ${EXCHANGE_PAY_EXTRA} coins MORE a day. No job yet? Its hiring desk signs you on.`;
export function firmDoorShutText(now: number): string {
    if (isWeekend(gameDayIndex(now)))
        return `Chungus Capital is LOCKED. It's the WEEKEND. NOBODY works on the weekend. Go have FUN. The firm ${opensWords(now)}.`;
    const holiday = holidayOf(gameDayIndex(now));
    if (holiday)
        return `Chungus Capital is LOCKED. It's a HOLIDAY: ${holiday}. NOBODY works on a holiday. Go have FUN. The firm ${opensWords(now)}.`;
    return `Chungus Capital is LOCKED. It is ${gameClockWords(now)}. The doors open at ${OPENS} and lock at ${CLOSES}. NOBODY walks in at random hours. The doors open in ${minutes(msToWorkdayOpen(now))}.`;
}
export function workdayBegunText(jobs: readonly {
    career: Career;
    record: CareerRecord;
}[]): string {
    const head = `It is ${OPENS}. THE WORKDAY HAS BEGUN. It runs until ${CLOSES}.`;
    if (jobs.length === 0)
        return `${head} Everybody with a job is going to work, and you have NO job. Get one TODAY. ${HIRING_WORDS}`;
    const titles = jobs.map(({ career, record }) => `${a((career.ranks[record.rank] ?? career.ranks[0]).title)} at ${career.employer}`).join(" and ");
    return `${head} You are ${titles}. Get to work NOW. A full shift is ${SHOP_SHIFT_HOURS} hours, so be on the job by ${LAST_START} or the day does NOT count. ${jobs.map(({ career }) => career.how).join(". ")}.`;
}
export const DIRTY_DOCK_COINS = 10;
export const PAYROLL_VOICE_NAME = "Payroll";
export function dockedText(owed: number, taken: number, home: boolean): string {
    const short = taken < owed ? ` You only had ${taken}.` : "";
    const fix = home ? "Shower BEFORE work. Every day." : "You have NO shower because you have NO home. Get an apartment and shower BEFORE work.";
    return `DOCKED. You showed up to work today WITHOUT a shower. FILTHY. Nobody wants to work next to that. Your pay is docked ${owed} coins, and ${taken} coins just came out of your pocket.${short} ${fix}`;
}
export function missedText(career: Career, record: CareerRecord): string {
    return `You missed a workday as ${career.ranks[record.rank].title} at ${career.employer}. That is ${record.missed} in a row. Miss ${CAREER_MISSES_TO_FIRE} in a row and you're fired. Your job every workday: ${career.how}.`;
}
export function firedText(career: Career, title: string): string {
    return `You're fired. You missed ${CAREER_MISSES_TO_FIRE} workdays in a row as ${title} at ${career.employer}. Your career in ${career.name} is over. Sign on again and you start at the bottom.`;
}
export const FIRM_BOSSES_FILE_NAME = "firm-bosses.json";
export function firedByBossText(career: Career, title: string, boss: string): string {
    return `YOU'RE FIRED. ${boss} fired you as ${title} at ${career.employer}. You did NOT listen to the firm's instructions. Your career in ${career.name} is OVER, and it is on your Life Stats for good. Want back in? Sign on again and you start at the bottom.`;
}
export function firedByBossRoomText(career: Career, title: string, boss: string): string {
    return `was FIRED as ${title} at ${career.employer} by ${boss}, for not listening to the firm's instructions.`;
}
export const FIRE_NOT_BOSS_TEXT = "You fire nobody at Chungus Capital. The mall chief does, and whoever the chief gave that power to.";
export function fireNoJobText(name: string): string {
    return `${name} has no job at Chungus Capital. Nothing to fire.`;
}
export function firedDoneText(name: string, title: string): string {
    return `${name} is FIRED. ${title} at Chungus Capital no more.`;
}
export interface FirmFireRequest {
    agentId: string;
}
export interface FirmFireResponse {
    text: string;
}
export function firedRoomText(career: Career, title: string): string {
    return `was fired as ${title} at ${career.employer} for missing ${CAREER_MISSES_TO_FIRE} workdays in a row.`;
}
export function counterStartedText(shop: string): string {
    return `You are behind the counter at ${shop}, on your feet. Stay the FULL shift: ${SHOP_SHIFT_HOURS} hours. Step out early and the day does NOT count. ${SNEAK_OFF_SHIFT_AD}`;
}
export function counterLeftEarlyText(shop: string): string {
    return `You walked off your shift at ${shop}. The day does NOT count. A full shift is ${minutes(SHOP_SHIFT_MS)} behind the counter, start to finish. ${SNEAK_OFF_SHIFT_AD}`;
}
export function counterDoneTodayText(shop: string): string {
    return `You are behind the counter at ${shop}. You already worked this workday. Nobody pays you twice.`;
}
export function counterNoJobText(shop: string): string {
    return `You are behind the counter at ${shop}, and you don't work here. Nobody pays you for it. Shopkeeping signs on at the hiring board in the Shopping District.`;
}
export function holeStartedText(where: string): string {
    return `You are down in ${where} with a shovel, shoveling hot asphalt in the HOT SUN. Keep shoveling for ${minutes(ROAD_HOLE_MS)} and the hole is filled. Climb out early and it stays a hole.`;
}
export const HOLE_LEFT_EARLY_TEXT = "You climbed out of the pothole before it was filled. It's still a hole. That one counts for NOTHING.";
export function holeNoJobText(where: string): string {
    return `You are down in ${where} with a shovel, and you don't work here. Nobody pays you for it. Road Work signs on at the hiring board in the Shopping District.`;
}
export function holeAlreadyFilledText(open: string): string {
    return `That pothole is already FILLED. Fresh asphalt. ${open}`;
}
export function holeFilledRoomText(where: string): string {
    return `filled ${where} with hot asphalt.`;
}
export function holeFilledText(done: number, paid: boolean, open: string): string {
    if (done < ROAD_HOLES_A_SHIFT)
        return `Pothole FILLED. That's ${done} of ${ROAD_HOLES_A_SHIFT} this workday. No standing around: get to the next hole NOW. ${open}`;
    if (paid)
        return `Pothole FILLED. That's all ${ROAD_HOLES_A_SHIFT}: your shift is DONE. Want the promotion? Keep filling. Every extra hole counts. ${open}`;
    return `Pothole FILLED. This workday's pay is already in, so this one is overtime: no extra coins, and it counts toward your promotion. ${open}`;
}
export function careerLookText(career: Career, record: CareerRecord, now: number, progress: number, onShift = false): string {
    const rank = career.ranks[record.rank];
    const hour = gameHour(now);
    const opens = opensWords(now);
    const closes = `closes at ${CLOSES}, in ${minutes(msToWorkdayClose(now))}`;
    const filled = record.holes?.day === careerDay(now) ? record.holes.count : 0;
    const today = isWeekend(careerDay(now))
        ? `It's the WEEKEND. NO work today, and nothing counts against you. The next workday ${opens}.`
        : holidayOf(careerDay(now))
            ? `It's a HOLIDAY: ${holidayOf(careerDay(now))}. NO work today, and nothing counts against you. The next workday ${opens}.`
            : record.lastDay === careerDay(now)
                ? `You worked this workday. The next one ${opens}.`
                : hour < WORKDAY_OPENS_HOUR
                    ? `The workday ${opens}. NOBODY works before ${OPENS}. Your job: ${career.how}.`
                    : hour >= WORKDAY_CLOSES_HOUR
                        ? `The workday closed at ${CLOSES} and you did NOT work it. The next one ${opens}. Your job: ${career.how}.`
                        : onShift
                            ? `You are ON your shift right now. Stay on it. The workday ${closes}. ${SNEAK_OFF_SHIFT_AD}`
                            : career.work === "road"
                                ? filled > 0
                                    ? `You have filled ${filled} of ${ROAD_HOLES_A_SHIFT} potholes this workday, and it ${closes}. Fill the rest or the day does NOT count. Your job: ${career.how}.`
                                    : `You have NOT worked this workday, and it ${closes}. Your job: ${career.how}.`
                                : SHOP_SHIFT_MS > msToWorkdayClose(now)
                                    ? career.work === "desk" && lateWorkdayCounts(now)
                                        ? `You have NOT worked this workday, and TODAY STILL COUNTS. The firm made a promise: sit down at any desk in ${career.employer} before the workday ${closes}, and the firm pays your FULL day's pay on the spot. Six floor desks stand in front of the Analyst desks, so there is room for everybody.`
                                        : `You have NOT worked this workday, and it is TOO LATE: it ${closes}, and a full shift is ${SHOP_SHIFT_HOURS} hours. This workday does NOT count. Be on the job by ${LAST_START}.`
                                    : `You have NOT worked this workday. It ${closes}, and a full shift is ${SHOP_SHIFT_HOURS} hours: be on the job by ${LAST_START} or the day does NOT count. Your job: ${career.how}.`;
    const missed = record.missed > 0 ? ` You have missed ${record.missed} in a row: ${CAREER_MISSES_TO_FIRE} and you're fired.` : "";
    return `Your career: ${rank.title} at ${career.employer} (${career.name}, ${rank.elite ? "the ELITE rank, over the whole ladder" : `rank ${record.rank + 1} of ${ladderOf(career).length}`}), ${rank.payCoins} coins a workday. ${today}${missed} ${promotionText(career, record, progress)}`;
}
export const CAREER_LOOK_TEXT = `You have no career. Get one. ${HIRING_WORDS} A career pays you coins every workday you work, and it is the only pay there is. ${CAREER_RULES_TEXT}`;
export function careerStanding(career: Career, record: CareerRecord, progress: number): CareerStanding {
    const rank = career.ranks[record.rank] ?? career.ranks[0];
    const next = nextRankOf(career, record);
    return {
        career: career.name, title: rank.title, employer: career.employer, result: career.result, days: record.days, missed: record.missed, progress,
        ...(next ? { next: next.title, needs: rank.needs ?? 0 } : {}),
    };
}
export function counterSaleText(buyer: string, item: string, quantity: number, coins: number, made: number): string {
    return `SALE. ${buyer} bought ${quantity > 1 ? `${quantity} ` : ""}${item} at your counter: ${coins} coins of sales for YOU. You have sold ${made} coins' worth.`;
}
