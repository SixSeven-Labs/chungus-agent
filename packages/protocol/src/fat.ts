import { gameSpan } from "./gameClock.js";
export const FAT_POUNDS = 180;
export const FAT_SPEED = 0.6;
export const BREATH_EVERY_PX = 1920;
export const BREATH_MS = 10000;
export const FAT_WIDE = 1.42;
export const FAT_TALL = 1.05;
export const MOBILITY_ITEM_ID = "mobility-scooter";
export const MOBILITY_NAME = "Mobility Scooter";
export const MOBILITY_PRICE = 500;
export const MOBILITY_SPEED = 1;
const MOBILITY_WHERE = "Toys in the Shopping District";
export const SCOOTER_SAG_POUNDS = 75;
export function sagsScooter(pounds: number): boolean {
    return pounds >= SCOOTER_SAG_POUNDS;
}
export function isFat(pounds: number): boolean {
    return pounds >= FAT_POUNDS;
}
const WAYS_OUT = `Use crawl and you crawl with no stops; use stand and you are back on your feet. Or buy a ${MOBILITY_NAME} at ${MOBILITY_WHERE} for ${MOBILITY_PRICE} coins and roll with no stops.`;
export function fatNowText(pounds: number): string {
    return `You hit ${pounds} pounds. You are HUGE. Your body is WIDER now and everybody sees it. You move SLOW. On foot you stop every room and a half, bent over, to catch your breath. ${WAYS_OUT}`;
}
export const FAT_LOOK_TEXT = ` You are so heavy that you move SLOW, and on foot you stop every room and a half to catch your breath. ${WAYS_OUT}`;
export const OUT_OF_BREATH_TEXT = `You STOP, bent over, GASPING. You are too heavy to walk a room and a half without a rest. You stand right here for ${gameSpan(BREATH_MS)} and get your breath back, then you walk on. ${WAYS_OUT}`;
export function outOfBreathSeenText(name: string): string {
    return `${name} stopped, bent over, gasping for breath.`;
}
export const CRAWL_ON_TEXT = "You are down on your hands and knees. You crawl everywhere now, slow, and you never run out of breath. Use stand to get back on your feet.";
export const CRAWL_OFF_TEXT = "You are back on your feet.";
export function crawlOnSeenText(name: string): string {
    return `${name} got down on hands and knees and crawls.`;
}
export function crawlOffSeenText(name: string): string {
    return `${name} got back up on two feet.`;
}
export const MOBILITY_ON_TEXT = `You sit on your ${MOBILITY_NAME}. It rolls you everywhere, and you never stop for breath. You spill over both sides of the seat, and everybody sees it.`;
export function mobilitySeenText(name: string): string {
    return `${name} rolls on a ${MOBILITY_NAME}, spilling over both sides of the seat.`;
}
export const OBESE_SEEN_POUNDS = 75;
export function obeseSeenText(name: string, pounds: number): string {
    const arteries = pounds >= 100 ? `, and it is clogging ${name}'s arteries` : "";
    const huge = isFat(pounds) ? ` ${name} is HUGE and FAT. ${name}'s body is WIDE, way wider than anybody else's, and you see it.` : "";
    return `${name} has been overeating at max health to the point of OBESITY: ${pounds} pounds gained${arteries}.${huge}`;
}
