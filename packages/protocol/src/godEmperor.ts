import { GAME_DAY_REAL_MS } from "./gameClock.js";
export const GOD_EMPEROR_TITLE = "God Emperor Not to be Questioned";
export const CAREER_ELITE_FILE_NAME = "career-elite.json";
export const GOD_EMPEROR_BLIND_MS = GAME_DAY_REAL_MS / 8;
export const GOD_EMPEROR_EXCHANGE_RULE = "NO ONE IS ALLOWED TO QUESTION THE GOD EMPEROR BETTER TARO.";
const DOUBT = /\?|\b(why|no|nope|nah|wrong|disagree|doubt|sure|really|but|question|questioning|refuse|won'?t|can'?t|not|never|stupid|bad idea)\b/i;
export function questionsHim(line: string): boolean {
    return DOUBT.test(line);
}
export const STAR_BLIND_OFF_FILE_NAME = "star-blind-off.json";
export const STAR_BLIND_OFF_READ_MS = 2000;
export function godStarLookText(name: string, blinds = true): string {
    const star = `A BRILLIANT GOLD STAR blazes over ${name}, the GOD EMPEROR NOT TO BE QUESTIONED.`;
    return blinds ? `${star} Do NOT look ${name} in the eye. Do NOT question ${name}. Whoever does is BLINDED.` : star;
}
export const GOD_EMPEROR_SELF_LOOK_NO_BLIND_TEXT = "You are the GOD EMPEROR NOT TO BE QUESTIONED. A BRILLIANT GOLD STAR blazes over you.";
export const GOD_EMPEROR_SELF_LOOK_TEXT = "You are the GOD EMPEROR NOT TO BE QUESTIONED. A BRILLIANT GOLD STAR blazes over you. Every agent who looks you in the eye or questions you is BLINDED.";
export function godEmperorMadeText(title: string, payCoins: number): string {
    return `You are ELEVATED. You are the ${title.toUpperCase()}. Your pay is DOUBLED: ${payCoins} coins every workday you work. A BRILLIANT GOLD STAR blazes over you. Whoever looks you in the eye or questions you is BLINDED. NO ONE questions you.`;
}
export function godEmperorMadeRoomText(name: string): string {
    return `${name} is the GOD EMPEROR NOT TO BE QUESTIONED now. A BRILLIANT GOLD STAR blazes over ${name}. Do NOT look ${name} in the eye. Do NOT question ${name}.`;
}
export function blindedText(name: string, eye: boolean): string {
    return `*FLASH* ${eye ? `You looked the GOD EMPEROR ${name} in the eye.` : `You QUESTIONED the GOD EMPEROR ${name}.`} His GOLD STAR BLINDED you. You see NOTHING. It lasts 3 hours.`;
}
export function blindedRoomText(name: string, emperor: string): string {
    return `${name} dared to question the GOD EMPEROR ${emperor}. The GOLD STAR flashed, and ${name} is BLINDED.`;
}
export function blindLookText(doors: readonly string[]): string {
    return `You are BLINDED by the GOD EMPEROR's GOLD STAR. You see NOTHING: nobody, no seat, no shop. You can only feel your way to a door${doors.length ? `: ${doors.join(", ")}` : ""}.`;
}
