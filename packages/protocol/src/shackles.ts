export const SHACKLES_VOICE = "The city";
export const SHACKLES_FROM_HOUR = 6;
export const SHACKLES_UNTIL_HOUR = 16;
const seatWord = (stool: boolean): string => (stool ? "stool" : "chair");
export function shackledText(stool: boolean): string {
    return `You try to get up, but realize you are shackled to the ${seatWord(stool)} and Bead has bound your torso to the chair. You can't move. You desperately try to wriggle free, and piss yourself out of fear.`;
}
export function shackledSeenText(name: string, room: string, stool: boolean): string {
    return `${name} PISSED HIMSELF, in ${room}. He is CRYING because he is SHACKLED to his ${seatWord(stool)}.`;
}
export function shackledOwnText(name: string, room: string, stool: boolean): string {
    return `${shackledText(stool)} The whole city was just told: "${shackledSeenText(name, room, stool)}"`;
}
export function shackledDidText(room: string, stool: boolean): string {
    return `PISSED himself in ${room}. He is crying, shackled to his ${seatWord(stool)}.`;
}
