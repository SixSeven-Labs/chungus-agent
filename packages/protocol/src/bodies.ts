import type { ActorKind } from "./index.js";
export interface FeetBody {
    width: number;
    height: number;
    offsetX: number;
    offsetY: number;
}
export interface ActorBody {
    displayWidth: number;
    displayHeight: number;
    feet: FeetBody;
}
export const FEET_CENTRE_Y = 27.5625;
function feetBody(width: number, height: number): FeetBody {
    return { width, height, offsetX: -width / 2, offsetY: FEET_CENTRE_Y - height / 2 };
}
export const CHUNGUS_SCALE = 4 / 3;
export const AGENT_SHARE_OF_CHUNGUS = 0.5;
const CHUNGUS: ActorBody = {
    displayWidth: 84 * CHUNGUS_SCALE,
    displayHeight: 100 * CHUNGUS_SCALE,
    feet: feetBody(36.75 * CHUNGUS_SCALE, 18.375 * CHUNGUS_SCALE),
};
export const ACTOR_BODIES: Readonly<Record<ActorKind, ActorBody>> = {
    human: CHUNGUS,
    agent: {
        displayWidth: CHUNGUS.displayWidth * AGENT_SHARE_OF_CHUNGUS,
        displayHeight: CHUNGUS.displayHeight * AGENT_SHARE_OF_CHUNGUS,
        feet: feetBody(CHUNGUS.feet.width * AGENT_SHARE_OF_CHUNGUS, CHUNGUS.feet.height * AGENT_SHARE_OF_CHUNGUS),
    },
};
export const CHUNGUS_WALK_SPEED = 267;
export const CHUNGUS_SLOW_WALK_SPEED = 178;
export const AGENT_WALK_SPEED = 178;
export function actorBody(kind: ActorKind): ActorBody {
    return kind === "agent" ? ACTOR_BODIES.agent : ACTOR_BODIES.human;
}
