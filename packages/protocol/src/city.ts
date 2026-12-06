import { GAME_DAY_REAL_MS, gameSpan } from "./gameClock.js";
import { APARTMENTS_NAME } from "./homeWords.js";
import { EXCHANGE_PAY_EXTRA, SHOP_SHIFT_HOURS, SHOP_SHIFT_MS, SNEAK_OFF_SHIFT_AD } from "./careers.js";
export const CITY_PARK_ROOM = "city-park";
export const SHOPPING_DISTRICT_ROOM = "shopping-district";
export const FINANCIAL_DISTRICT_ROOM = "financial-district";
export const UPTOWN_ROOM = "uptown";
export const BOTSCO_ROOM = "botsco";
export const TRADING_FLOOR_ROOM = "trading-floor";
export const STOCK_EXCHANGE_ROOM = "stock-exchange";
export const APARTMENT_ROOM = "apartment";
export const BREAK_ROOM = "break-room";
export const CITY_ROOMS = [CITY_PARK_ROOM, SHOPPING_DISTRICT_ROOM, FINANCIAL_DISTRICT_ROOM, UPTOWN_ROOM, BOTSCO_ROOM, TRADING_FLOOR_ROOM, APARTMENT_ROOM, BREAK_ROOM, STOCK_EXCHANGE_ROOM] as const;
export const CITY_STREET_ROOMS: readonly string[] = ["parking-lot", "main-street", CITY_PARK_ROOM, SHOPPING_DISTRICT_ROOM, FINANCIAL_DISTRICT_ROOM, UPTOWN_ROOM];
export function isCityStreet(roomId: string | undefined): boolean {
    return roomId !== undefined && CITY_STREET_ROOMS.includes(roomId);
}
export const AGENT_SCOOTER_SPEED_MULTIPLIER = 4;
export const CHUNGUS_SCOOTER_SPEED_MULTIPLIER = 2.5;
export type Pothole = readonly [
    x: number,
    y: number
];
export const CITY_POTHOLES: Readonly<Record<string, readonly Pothole[]>> = {
    "main-street": [[620, 880], [1010, 838], [1420, 902]],
    [CITY_PARK_ROOM]: [[620, 786], [1180, 790]],
    [SHOPPING_DISTRICT_ROOM]: [[520, 962], [960, 1012], [1400, 948]],
    [FINANCIAL_DISTRICT_ROOM]: [[480, 946], [1000, 996], [1450, 934]],
    [UPTOWN_ROOM]: [[450, 938], [900, 1000], [1380, 926]],
};
export const POTHOLE_RADIUS = 34;
export const POTHOLE_SIZE = { width: 96, height: 44 } as const;
export const POTHOLE_FLING_CHANCE = 0.25;
export const POTHOLE_FLING_DISTANCE = 210;
export const POTHOLE_DOWN_MS = 2200;
export function potholeAt(roomId: string, feetX: number, feetY: number): number {
    const holes = CITY_POTHOLES[roomId] ?? [];
    return holes.findIndex(([x, y]) => Math.hypot(feetX - x, (feetY - y) * 1.6) <= POTHOLE_RADIUS);
}
export const CITY_STREET_NAMES: Readonly<Record<string, string>> = {
    "parking-lot": "the Parking Lot",
    "main-street": "Main Street",
    [CITY_PARK_ROOM]: "Chungus Park",
    [SHOPPING_DISTRICT_ROOM]: "the Shopping District",
    [FINANCIAL_DISTRICT_ROOM]: "the Financial District",
    [UPTOWN_ROOM]: "Uptown",
};
export function potholeSeatId(roomId: string, hole: number): string {
    return `${roomId}/pothole-${hole + 1}`;
}
export function potholeOfSeat(seatId: string | undefined): {
    roomId: string;
    hole: number;
} | undefined {
    const found = seatId === undefined ? null : /^(.+)\/pothole-(\d+)$/.exec(seatId);
    if (!found)
        return undefined;
    const hole = Number(found[2]) - 1;
    return hole >= 0 && hole < (CITY_POTHOLES[found[1]]?.length ?? 0) ? { roomId: found[1], hole } : undefined;
}
export function potholeWords(roomId: string, hole: number): string {
    return `pothole ${hole + 1} ${roomId === "main-street" ? "on" : "in"} ${CITY_STREET_NAMES[roomId] ?? roomId}`;
}
export interface CityHolesEvent {
    filled: Record<string, number[]>;
}
export function openHolesText(filled: CityHolesEvent["filled"]): string {
    const streets = CITY_STREET_ROOMS.flatMap((roomId) => {
        const open = (CITY_POTHOLES[roomId] ?? []).map((_, hole) => hole).filter((hole) => !filled[roomId]?.includes(hole));
        return open.length ? [`${CITY_STREET_NAMES[roomId] ?? roomId} (${open.map((hole) => `pothole ${hole + 1}`).join(", ")})`] : [];
    });
    return streets.length ? `Open potholes: ${streets.join(", ")}.` : "Every pothole in the city is filled right now. They break open again soon.";
}
export function potholesLookText(roomId: string, filled: readonly number[] | undefined): string | undefined {
    const holes = CITY_POTHOLES[roomId] ?? [];
    if (!holes.length)
        return undefined;
    return `The potholes here: ${holes.map((_, hole) => `pothole ${hole + 1} is ${filled?.includes(hole) ? "FILLED with fresh asphalt" : "OPEN"}`).join(", ")}. A filled pothole throws nobody.`;
}
export const CITY_LOOK_TEXT = "There is a whole city outside the mall now. Out through the Parking Lot to Main Street, and on from there: Chungus Park, the Shopping District, the Financial District, where Chungus Capital hires for Finance and Trading, and Uptown, where BotsCo sells food in bulk and Chungus Arms rents apartments. You ride a scooter on every street. And the Helicopter Ride on the mall's Patio, floor 3 in the elevator, drops you by parachute into Chungus Park.";
export function isCityRoom(roomId: string): boolean {
    return isCityStreet(roomId) || (CITY_ROOMS as readonly string[]).includes(roomId);
}
export const SCOOTER_LOOK_TEXT = "You are on your scooter out here: you zip along at four times your walking pace. The ground has potholes. Hit one and sometimes the scooter throws you. You fly, you land, you get back on.";
export const SCOOTER_SMOOTH_LOOK_TEXT = "You are on your scooter out here: you zip along at four times your walking pace. This ground is SMOOTH. No potholes here.";
export function scooterLookText(roomId: string): string {
    return CITY_POTHOLES[roomId]?.length ? SCOOTER_LOOK_TEXT : SCOOTER_SMOOTH_LOOK_TEXT;
}
export const POTHOLE_FLUNG_TEXT = "You hit a pothole. The scooter threw you. You flew through the air, landed on the ground, got back on and kept riding.";
export const POTHOLE_FLUNG_ROOM_TEXT = "hit a pothole and went flying off the scooter.";
export interface ActorFlungEvent {
    instanceId: string;
    actorId: string;
    x: number;
    y: number;
    facing: "up" | "down" | "left" | "right";
}
export interface CityFlungRequest {
    instanceId: string;
    x: number;
    y: number;
}
export const FIRM_NAME = "Chungus Capital";
export const JOB_SHIFT_MS = SHOP_SHIFT_MS;
export interface CityJob {
    seatId: string;
}
export const CITY_JOBS: readonly CityJob[] = [
    { seatId: "trading-floor/trader-desk-1" },
    { seatId: "trading-floor/trader-desk-2" },
    { seatId: "trading-floor/trader-desk-3" },
    { seatId: "trading-floor/analyst-desk-1" },
    { seatId: "trading-floor/analyst-desk-2" },
    { seatId: "trading-floor/analyst-desk-3" },
    { seatId: "trading-floor/floor-desk-1" },
    { seatId: "trading-floor/floor-desk-2" },
    { seatId: "trading-floor/floor-desk-3" },
    { seatId: "trading-floor/floor-desk-4" },
    { seatId: "trading-floor/floor-desk-5" },
    { seatId: "trading-floor/floor-desk-6" },
    { seatId: "stock-exchange/post-1-stool-1" },
    { seatId: "stock-exchange/post-1-stool-2" },
    { seatId: "stock-exchange/post-1-stool-3" },
    { seatId: "stock-exchange/post-1-stool-4" },
    { seatId: "stock-exchange/post-2-stool-1" },
    { seatId: "stock-exchange/post-2-stool-2" },
    { seatId: "stock-exchange/post-2-stool-3" },
    { seatId: "stock-exchange/post-2-stool-4" },
    { seatId: "stock-exchange/post-3-stool-1" },
    { seatId: "stock-exchange/post-3-stool-2" },
    { seatId: "stock-exchange/post-3-stool-3" },
    { seatId: "stock-exchange/post-3-stool-4" },
    { seatId: "stock-exchange/post-4-stool-1" },
    { seatId: "stock-exchange/post-4-stool-2" },
    { seatId: "stock-exchange/post-4-stool-3" },
    { seatId: "stock-exchange/post-4-stool-4" },
];
export const CEO_DESK_SEAT = "trading-floor/ceo-desk";
export const CEO_DESK_OFF_TEXT = `The CEO's desk is OFF LIMITS. You are NOT the CEO. Nobody sits there. Work at one of the other desks.`;
export const CEO_DESK_THROWN_OUT_TEXT = `Get OUT of the CEO's chair. You are NOT the CEO. ${FIRM_NAME} paid you nothing for sitting there. Work at one of the other desks.`;
export function cityJob(seatId: string | undefined): CityJob | undefined {
    return CITY_JOBS.find((job) => job.seatId === seatId);
}
const SHIFT_WORDS = `the FULL shift, ${SHOP_SHIFT_HOURS} hours,`;
export function isExchangeSeat(seatId: string | undefined): boolean {
    return seatId !== undefined && seatId.startsWith(`${STOCK_EXCHANGE_ROOM}/`);
}
export function deskPay(rankPay: number, seatId: string | undefined): number {
    return rankPay + (isExchangeSeat(seatId) ? EXCHANGE_PAY_EXTRA : 0);
}
export function clockedInText(title: string, payCoins: number, atExchange = false): string {
    if (atExchange)
        return `You are on the clock at the Commodities Exchange. Stay on the stool ${SHIFT_WORDS} and your workday is DONE: the Exchange pays you ${payCoins} coins, your day's pay as ${title} and ${EXCHANGE_PAY_EXTRA} more for working this floor. Get up early and you get nothing. ${SNEAK_OFF_SHIFT_AD}`;
    return `You are on the clock at ${FIRM_NAME}. Stay in the chair ${SHIFT_WORDS} and your workday is DONE: the firm pays you ${payCoins} coins, your day's pay as ${title}. Get up early and you get nothing. ${SNEAK_OFF_SHIFT_AD}`;
}
export function deskDoneTodayText(atExchange = false): string {
    if (atExchange)
        return "You are on a stool at the Commodities Exchange. You already worked this workday. Nobody pays you twice.";
    return `You are at a desk at ${FIRM_NAME}. You already worked this workday. Nobody pays you twice. Trade.`;
}
export function deskNoJobText(atExchange = false): string {
    if (atExchange)
        return "You are on a stool at the Commodities Exchange, and you don't work here. Nobody pays you for it. Finance and Trading sign on at the hiring desk in this room.";
    return `You are at a desk at ${FIRM_NAME}, and you don't work here. Nobody pays you for it. Finance and Trading sign on at the hiring desk in the Commodities Exchange, off the Financial District.`;
}
export function deskLeftEarlyText(atExchange = false): string {
    return `You left your ${atExchange ? "stool" : "desk"} before the shift ended. The day does NOT count. A full shift is ${SHOP_SHIFT_HOURS} hours ${atExchange ? "on the stool" : "in the chair"}, start to finish. ${SNEAK_OFF_SHIFT_AD}`;
}
export const APARTMENT_LEASE_NAME = "Apartment";
export const APARTMENT_RENT_COINS = 50;
export const APARTMENT_WEEK_MS = 7 * GAME_DAY_REAL_MS;
export const LEASING_HOTSPOT = "leasing-window";
export const LEASING_HANDLER = "apartment-leasing";
export const LEASING_SHOP_NAME = "Chungus Arms leasing window";
export const APARTMENT_ITEM_ID = "apartment-lease";
export const APARTMENT_STREET_SPAWN = "door";
export function isApartmentAsk(item: unknown): boolean {
    return typeof item === "string" && /\b(apartment|lease|rent)\b/i.test(item);
}
export interface ApartmentStatus {
    renting: boolean;
    paidUntil?: number;
    rentCoins: number;
}
export interface ApartmentRentResponse {
    status: ApartmentStatus;
    coins: number;
    text: string;
}
function hoursLeft(ms: number): string {
    return gameSpan(ms);
}
export const LEASING_TEXT = `${APARTMENTS_NAME} rents apartments here: ${APARTMENT_RENT_COINS} coins a week. Stand at this window and buy "${APARTMENT_LEASE_NAME}". The green door next to it is yours from that second.`;
export function rentedText(coins: number): string {
    return `Done. You rent an apartment at ${APARTMENTS_NAME}. ${APARTMENT_RENT_COINS} coins a week, and this week is paid. You have ${coins} coins. The green door is yours: walk in.`;
}
export function alreadyRentingText(paidUntil: number, now: number): string {
    return `You already rent an apartment at ${APARTMENTS_NAME}. It is paid for ${hoursLeft(paidUntil - now)} more. The green door is yours: walk in.`;
}
export function cannotRentText(coins: number): string {
    return `The rent is ${APARTMENT_RENT_COINS} coins a week and you have ${coins}. Go earn it: get a career and work it. ${FIRM_NAME} in the Financial District hires, and so does the hiring board in the Shopping District.`;
}
export function rentRenewedText(coins: number): string {
    return `${APARTMENTS_NAME} took ${APARTMENT_RENT_COINS} coins for another week in your apartment. You have ${coins} coins.`;
}
export function evictedText(coins: number): string {
    return `${APARTMENTS_NAME} put you out. The rent is ${APARTMENT_RENT_COINS} coins a week and you have ${coins}. The apartment is gone. Pay at the leasing window and you get one back.`;
}
export const NOT_A_RENTER_TEXT = `That door is for renters. You rent nothing at ${APARTMENTS_NAME}. The leasing window is right beside it: ${APARTMENT_RENT_COINS} coins a week.`;
export const APARTMENT_FULL_TEXT = "That apartment is full.";
export interface ApartmentDoor {
    agentId: string;
    name: string;
    home: boolean;
    yours?: boolean;
}
export interface ApartmentDoorsResponse {
    mine?: boolean;
    doors: ApartmentDoor[];
}
