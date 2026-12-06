import { ACTOR_BODIES } from "./bodies.js";
export const AGENT_HEARING_FEET = 20;
export const MASTIFF_HEIGHT_FEET = 2.5;
export const GAME_PX_PER_FOOT = ACTOR_BODIES.agent.displayHeight / MASTIFF_HEIGHT_FEET;
export const AGENT_HEARING_PX = AGENT_HEARING_FEET * GAME_PX_PER_FOOT;
export const DIRECT_LINE_WAKES_RESTING = true;
export type UnheardReason = "far" | "asleep";
