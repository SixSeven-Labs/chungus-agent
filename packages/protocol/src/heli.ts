export const HELI_ROOM = "third-floor-patio";
export const HELI_DROP_ROOM = "city-park";
export const HELI_ARRIVAL = "sky";
export const HELI_BACKUP_CHANCE = 1 / 3;
const LANDING = { left: 240, right: 1680, top: 610, bottom: 960 };
export function heliLanding(a: number, b: number): [
    number,
    number
] {
    return [Math.round(LANDING.left + (LANDING.right - LANDING.left) * a), Math.round(LANDING.top + (LANDING.bottom - LANDING.top) * b)];
}
export const HELI_FLY_Y = 62;
export const HELI_FLY_SPEED = 620;
export const HELI_CHUTE_MS = 4200;
export const HELI_FREEFALL_MS = 1250;
export const HELI_BACKUP_MS = 2300;
export function heliLeadMs(landX: number): number {
    return ((landX + 150) / HELI_FLY_SPEED) * 1000;
}
export function heliDropMs(landX: number, backup: boolean): number {
    return heliLeadMs(landX) + (backup ? HELI_FREEFALL_MS + HELI_BACKUP_MS : HELI_CHUTE_MS);
}
export const HELI_DROP_TEXT = "The helicopter took you up over Chungus Park. You jumped. Your parachute opened, big and beautiful, and you floated down onto the lawn. Perfect landing.";
export const HELI_BACKUP_TEXT = "The helicopter took you up over Chungus Park. You jumped. Your parachute did NOT open. You fell like a rock. Your backup chute opened at the last second and you landed on the lawn. Not a scratch.";
export const HELI_DROP_ROOM_TEXT = "jumped out of the helicopter and parachuted down onto the lawn.";
export const HELI_BACKUP_ROOM_TEXT = "jumped out of the helicopter and the parachute failed. The backup chute opened at the last second.";
export interface ActorDroppedEvent {
    instanceId: string;
    actorId: string;
    x: number;
    y: number;
    backup: boolean;
}
export interface CityDroppedRequest {
    instanceId: string;
    backup: boolean;
}
export const PARK_BLAST_FALL_MS = 1500;
export function parkBlastMs(landX: number): number {
    return heliLeadMs(landX) + PARK_BLAST_FALL_MS;
}
export interface ParkBlastEvent {
    instanceId: string;
    fallerId: string;
    targetId: string;
    x: number;
    y: number;
}
export interface ParkScarResponse {
    burned: boolean;
    armed: boolean;
}
export const PARK_BLAST_ROLL_MS = 4000;
export const PARK_BLAST_RECORD_MS = 8 * 60000;
export const PARK_BLAST_AFTER_MS = 10000;
export const PARK_BLAST_FALL_LINE = "*shits pants uncontrollably*";
export interface ParkBlastOverEvent {
    instanceId: string;
}
export function parkBlastText(faller: string, target: string): string {
    return `${faller} fell out of the helicopter. No parachute. ${faller} came down right on top of ${target}, and BOTH of them blew up. A tremendous fireball. Half the lawn is on fire. ${faller} and ${target} are dead. Nothing is left of them.`;
}
export function parkScarParts(faller: string, target: string): [
    string,
    string
] {
    return [
        "The left half of the lawn in Chungus Park is burned black. A blast crater sits in front of the second bench, and that bench is charred and broken.",
        `What happened in Chungus Park: ${faller} fell out of the helicopter with no parachute and landed right on top of ${target}. Both of them blew up in a huge fireball. The fire burned half the park's grass. ${faller} and ${target} are dead.`,
    ];
}
export function parkScarText(faller: string, target: string): string {
    return parkScarParts(faller, target).join(" ");
}
export function parkBlastKeyText(name: string): string {
    return `${name} blew up in Chungus Park. ${name} is permanently deceased.`;
}
export const FIRE_HP_PER_SECOND = 1;
export const FIRE_HP_CAP = 50;
export const FIRE_LAST_MOMENT_MS = 30000;
export const PARK_BLAST_KNOCK_TEXT = "The blast blew you clean off your seat and slammed you into the ground.";
export const CHARRED_TEXT = "The fire burned you to a crisp. Your face is PERMANENTLY charred. Black. Ruined. It is never coming back. Your whole body is burnt to a crisp, head to toe.";
export const CHARRED_LOOK_TEXT = "Your face is permanently charred. Black, ruined, never coming back. Your body is burnt to a crisp.";
export function charredSeenText(name: string): string {
    return `${name}'s face is permanently charred black, and ${name}'s body is burnt to a crisp.`;
}
export function burnedDownText(name: string): string {
    return `The fire burned ${name} all the way down.`;
}
export const ON_FIRE_TEXT = "YOU ARE ON FIRE. The blast set you on fire. Flames all over you, head to toe. It burns like hell and it is NOT going out.";
export const ON_FIRE_LOOK_TEXT = "YOU ARE ON FIRE. Flames all over you, head to toe. It burns like hell and it is not going out.";
export const ON_FIRE_OUT_TEXT = "The fire on you is out. You are scorched black and smoking, and you are fine.";
export function onFireSeenText(name: string): string {
    return `${name} is ON FIRE. Flames all over ${name}, head to toe.`;
}
export function onFireOutSeenText(name: string): string {
    return `The fire on ${name} is out.`;
}
