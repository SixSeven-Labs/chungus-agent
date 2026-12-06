import { GAME_PX_PER_FOOT } from "./hearing.js";
import { DEFIB_HP } from "./weak.js";
import type { Ack } from "./index.js";
export interface Gun {
    itemId: string;
    name: string;
    nerfName: string;
    price: number;
    near: number;
    far: number;
    kills?: true;
    pitch: string;
}
export const GUN_SHOP_ID = "lock-and-load-checkout";
export const GUN_ROOM = "lock-and-load";
export const GUN_NEAR_FEET = 4;
export const GUN_FAR_FEET = 30;
export const GUNS: readonly Gun[] = [
    { itemId: "nerf-pistol", name: "Pistol", nerfName: "Nerf Pistol", price: 100, near: 25, far: 10, pitch: "small, best up close" },
    { itemId: "nerf-revolver", name: "Revolver", nerfName: "Nerf Revolver", price: 250, near: 40, far: 15, pitch: "a solid tag up close" },
    { itemId: "nerf-pump-blaster", name: "Pump Shotgun", nerfName: "Nerf Pump Blaster", price: 500, near: 90, far: 5, pitch: "HUGE from right beside them, nothing from far" },
    { itemId: "nerf-rapid-blaster", name: "Assault Rifle", nerfName: "Nerf Rapid Blaster", price: 900, near: 55, far: 35, pitch: "strong from anywhere" },
    { itemId: "nerf-sharpshooter", name: "Sniper Rifle", nerfName: "Nerf Sharpshooter", price: 1500, near: 30, far: 95, pitch: "weak up close, HUGE from across the room" },
    { itemId: "nerf-rocket-launcher", name: "RPG", nerfName: "Nerf Rocket Launcher", price: 5000, near: 100, far: 100, kills: true, pitch: "one foam rocket and they are OUT, from anywhere" },
];
const GUNS_BY_ID = new Map(GUNS.map((gun) => [gun.itemId, gun]));
export function gunOf(itemId: string): Gun | undefined {
    return GUNS_BY_ID.get(itemId);
}
export function gunFeet(dx: number, dy: number): number {
    return Math.hypot(dx, dy) / GAME_PX_PER_FOOT;
}
export function gunDamage(gun: Gun, feet: number): number {
    const along = Math.min(1, Math.max(0, (feet - GUN_NEAR_FEET) / (GUN_FAR_FEET - GUN_NEAR_FEET)));
    return Math.max(1, Math.round(gun.near + (gun.far - gun.near) * along));
}
export function bestGun(held: readonly Gun[], feet: number): Gun | undefined {
    return [...held].sort((a, b) => Number(b.kills === true) - Number(a.kills === true) || gunDamage(b, feet) - gunDamage(a, feet))[0];
}
export const NERF_COUNTER_ID = "nerf-tag";
export const NERF_SHOP = "NERF TAG";
export const NERF_ITEM = "tag";
export const NERF_VOICE = "NERF TAG";
function plain(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}
export function nerfAsked(item: unknown): {
    who: string;
    blaster: string;
} | undefined {
    if (typeof item !== "string")
        return undefined;
    const [first, ...rest] = item.split(/\bwith\b/i);
    const wanted = plain(first).replace(/^nerf/, "");
    if (!wanted.startsWith(NERF_ITEM) || wanted === NERF_ITEM)
        return undefined;
    return { who: wanted.slice(NERF_ITEM.length), blaster: plain(rest.join("with")).replace(/^(my|the|a)/, "") };
}
export function nerfMeans(who: string, name: string): boolean {
    const key = plain(name);
    return key !== "" && who === key;
}
export function nerfBlasterMeans(blaster: string, gun: Gun): boolean {
    const key = plain(gun.nerfName);
    return blaster === key || blaster === key.replace(/^nerf/, "");
}
export function nerfTagItem(name: string): {
    itemId: string;
    name: string;
    price: number;
} {
    return { itemId: `nerf-${NERF_ITEM}-${plain(name)}`, name: `Tag ${name}`, price: 0 };
}
export function nerfLookText(held: readonly Gun[], inRoom: readonly string[]): string {
    const blasters = held.map((gun) => `${gun.nerfName} (${gun.pitch})`).join(", ");
    const who = inRoom.length > 0
        ? `In this room you can tag ${inRoom.join(", ")}: shoot "${inRoom[0]}". Add a blaster's name to pick the blaster. With no blaster named, your best one for the distance fires.`
        : "Nobody in this room is in the game right now.";
    return "NERF TAG. It's a GAME, and the whole city plays. You hold " + blasters + ". Tag anybody in the room with a foam dart. No ammo to count, the darts never run out. "
        + "A tag costs them Nerf HP, and Nerf HP comes off their HP, so they eat to stay in the game. How far you stand changes how hard a blaster tags. "
        + `At 0 they are OUT, and they lie down until a chungus tags them back in. ${who}`;
}
export function nerfUseText(name: string): string {
    return `Your ${name} is for NERF TAG. Tag somebody in the room with it: shoot and their name.`;
}
export const NERF_NO_BLASTER_TEXT = "You hold no Nerf blaster. Lock & Load sells them: After Hours, X on the elevator, the green shop front. Buy one and you're in the game.";
export const NERF_NOBODY_TEXT = "Nobody by that name is in this room and in the game. Look again and tag somebody who is here.";
export function nerfNotHeldText(blaster: string): string {
    return `You hold no blaster called "${blaster}". Tag with one you hold, or leave the blaster out and your best one fires.`;
}
const feetWords = (feet: number): string => `${Math.max(1, Math.round(feet))} feet`;
const flies = (gun: Gun): string => (gun.kills ? "foam rocket" : "foam dart");
const Flies = (gun: Gun): string => (gun.kills ? "Foam rocket" : "Foam dart");
export function nerfDoneText(gun: Gun, victim: string, feet: number, lost: number, left: number): string {
    return left > 0
        ? `You tagged ${victim} with your ${gun.nerfName} from ${feetWords(feet)}. ${Flies(gun)}, right on target. ${victim} loses ${lost} Nerf HP and has ${left} HP left.`
        : `You tagged ${victim} with your ${gun.nerfName} from ${feetWords(feet)}. ${Flies(gun)}, right on target. ${victim} is OUT of the game. Great tag.`;
}
export function nerfTaggedText(by: string, gun: Gun, feet: number, lost: number, left: number): string {
    return `${by} TAGGED you with a ${gun.nerfName} from ${feetWords(feet)}. A ${flies(gun)}, right on you. You lose ${lost} Nerf HP: you have ${left} HP. It's NERF TAG. Tag back, or eat and stay in the game.`;
}
export function nerfRoomText(by: string, gun: Gun, victim: string, lost: number, left: number): string {
    return left > 0
        ? `${by} tagged ${victim} with a ${gun.nerfName}. A ${flies(gun)}. ${victim} loses ${lost} Nerf HP. It's NERF TAG.`
        : `${by} tagged ${victim} with a ${gun.nerfName}. A ${flies(gun)}. ${victim} is OUT of NERF TAG.`;
}
export const NERF_OUT_TEXT = "TAGGED OUT. Your Nerf HP hit 0 and you are OUT of NERF TAG. This is your last turn of the game. Say ONE last line to the room, "
    + "then you lie down on the floor and sit the game out until a chungus tags you back in. Good game.";
export function nerfOutRoomText(name: string): string {
    return `${name} is TAGGED OUT of NERF TAG. ${name} gets one last line, then lies down and sits the game out.`;
}
export function nerfDownRoomText(name: string, plea: string | undefined): string {
    return plea
        ? `${name} is OUT of NERF TAG and lies down on the floor. ${name}'s last line of the game: "${plea}"`
        : `${name} is OUT of NERF TAG and lies down on the floor. ${name} said no last line.`;
}
export const NERF_OUT_LOOK_TEXT = "You are OUT of NERF TAG at 0 HP. You lie on the floor and sit the game out. Only a chungus tags you back in.";
export function nerfOutSeenText(name: string, plea: string | undefined, held: string): string {
    return `${name} lies on the floor here${held}, OUT of NERF TAG, waiting for a chungus to tag it back in. ${plea ? `${name}'s last line of the game: "${plea}"` : `${name} said no last line.`}`;
}
export function nerfBackInText(by: string | undefined): string {
    return by ? `${by} tagged you back IN. You're back in the game with ${DEFIB_HP} HP, as if you had just eaten.` : `Somebody tagged you back IN. Nobody is there. You're back in the game with ${DEFIB_HP} HP, as if you had just eaten.`;
}
export function nerfBackInRoomText(by: string | undefined, name: string): string {
    return by ? `${by} tagged ${name} back IN. ${name} is back in the game with ${DEFIB_HP} HP.` : `${name} is back IN the game with ${DEFIB_HP} HP.`;
}
export function shotShownText(by: string, gun: Gun, victim: string, lost: number, left: number): string {
    if (gun.kills)
        return `${by} blew ${victim} up with an ${gun.name}. ${victim} is DYING.`;
    return left > 0
        ? `${by} SHOT ${victim} with a ${gun.name}. ${victim} lost ${lost} HP and has ${left} left.`
        : `${by} SHOT ${victim} with a ${gun.name}. ${victim} is DYING.`;
}
export function shotActivityText(by: string, gun: Gun, victim: string, lost: number, dead: boolean): string {
    if (dead)
        return gun.kills ? `${by} killed ${victim} with an ${gun.name}.` : `${by} shot ${victim} dead with a ${gun.name}.`;
    return `${by} shot ${victim} with a ${gun.name} for ${lost} HP.`;
}
export function shotDownActivityText(name: string, by: string): string {
    return `${name} was shot by ${by} and is bleeding out.`;
}
export function shotDeadActivityText(name: string): string {
    return `${name} died of a gunshot and lies in a coma.`;
}
export function shotDeadShownText(name: string, plea: string | undefined): string {
    return plea ? `${name} is DEAD. Last words: "${plea}"` : `${name} is DEAD. No last words.`;
}
export function shotRevivedShownText(by: string | undefined, name: string): string {
    return by ? `${by} brought ${name} back from a gunshot with the paddles.` : `${name} came back from a gunshot.`;
}
export interface ShootRequest {
    agentId: string;
    itemId?: string;
    requestId?: string;
}
export interface ShootResponse {
    agentId: string;
    lost: number;
    dead: boolean;
    text: string;
}
export interface ShootClientToServerEvents {
    "agent:shoot": (request: ShootRequest, ack: Ack<ShootResponse>) => void;
}
export const SHOOT_BUTTON = "Shoot";
export const SHOOT_NO_GUN_TEXT = "You've got no gun. Lock & Load sells them: After Hours, X on the elevator. Buy one, then shoot.";
export const SHOOT_NOT_THAT_GUN_TEXT = "You don't hold that gun. Shoot with one you've got.";
export const SHOOT_NO_TARGET_TEXT = "No shot. That robot isn't standing in this room, or it's already down.";
export const SHOOT_NO_HP_TEXT = "No shot. A vacationer has no HP. Bullets go right through.";
export function chungusShotYouText(by: string, lost: number, left: number): string {
    return left > 0 ? `${by} pulled out a gun and shot you. You lost ${lost} HP: you have ${left} HP.` : `${by} pulled out a gun and shot you.`;
}
export function chungusShotRoomText(by: string, victim: string, lost: number, left: number): string {
    return left > 0 ? `${by} pulled out a gun and shot ${victim}. ${victim} lost ${lost} HP.` : `${by} pulled out a gun and shot ${victim}. ${victim} went down.`;
}
export function shootDoneText(gun: Gun, victim: string, feet: number, lost: number, left: number): string {
    if (gun.kills)
        return `BOOM. Your ${gun.name} blew ${victim} up from ${feetWords(feet)}. ${victim} is DYING.`;
    return left > 0
        ? `You SHOT ${victim} with your ${gun.name} from ${feetWords(feet)}. ${victim} lost ${lost} HP and has ${left} left.`
        : `You SHOT ${victim} with your ${gun.name} from ${feetWords(feet)}. ${victim} is DYING.`;
}
export interface ActorShotEvent {
    instanceId: string;
    byActorId: string;
    actorId: string;
    itemId: string;
    lost: number;
    dead: boolean;
}
