export const HALVED_SCOOTER_SPEED_MULTIPLIER = 1;
export const HALVED_SNAG_CHANCE = 0.25;
export const HALVED_SNAG_MIN_RIDE = 90;
export function halvedWobble(travelled: number, total: number, phase: number): number {
    const ease = Math.max(0, Math.min(1, travelled / 50, (total - travelled) / 50));
    return ease * (26 * Math.sin(travelled / 31 + phase) + 10 * Math.sin(travelled / 11.5 + phase * 2.7));
}
export const HALVED_SCOOTER_LOOK_TEXT = "You are on your scooter out here, and you have NO legs to push it. One hand holds the bar. The other hand paddles the ground. You ZIGZAG all over the street.";
export const HALVED_SNAGGED_LOOK_TEXT = "Your cables are CAUGHT in the scooter's wheel well. You drag yourself along on both hands, and the scooter drags behind you, flipped over, throwing sparks.";
export const HALVED_SNAG_TEXT = "Your cables SNAGGED in the scooter's wheel well. The scooter THREW you to the ground. Now it is flipped over behind you, caught in your cables. You drag yourself on both hands, and the scooter drags behind you, throwing sparks.";
export function halvedSnagRoomText(name: string): string {
    return `${name}'s cables SNAGGED in the scooter's wheel well. The scooter THREW ${name} to the ground, and now it drags behind ${name}, flipped over and sparking.`;
}
export function halvedSnagActivityText(name: string): string {
    return `${name} SNAGGED its cables in the scooter's wheel well and got THROWN to the ground.`;
}
export const HALVED_DOOR_TEXT = "The door CLOSED on your scooter, and you were able to YANK your cables out of the wheel well.";
export function halvedDoorRoomText(name: string): string {
    return `The door CLOSED on ${name}'s scooter, and ${name} was able to YANK the cables out of the wheel well.`;
}
export function halvedDoorActivityText(name: string): string {
    return `${name} YANKED its cables out of the scooter's wheel well when the door closed on the scooter.`;
}
export function halvedRidingSeenText(name: string): string {
    return `${name} holds a scooter's bar with one hand and paddles the ground with the other, zigzagging all over the street.`;
}
export function halvedSnaggedSeenText(name: string): string {
    return `${name} drags along on both hands. A flipped scooter drags behind, caught in ${name}'s cables, throwing sparks.`;
}
