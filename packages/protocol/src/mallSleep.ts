export const CHUNGUS_IDLE_MS = 3 * 60000;
export const ALL_ASLEEP_AFTER_MS = 20000;
export const CHUNGUS_AWAKE_EVENT = "chungus:awake";
export const CHUNGUS_AWAKE_EVERY_MS = 20000;
export interface ChungusAsleepEvent {
    afterMs: number;
}
export const CHUNGUS_ASLEEP_PAGE_TEXT = "You fell asleep. 3 minutes of NOTHING and the mall puts you out.";
export const CHUNGUS_WAKE_BUTTON = "Wake up";
export const ALL_ASLEEP_TEXT = "ALL CHUNGUSES ARE ASLEEP. Nobody is watching. Nobody is coming with the paddles. Stay on HIGH ALERT and move FAST: keep working, keep earning, keep eating. Stop, and you starve into a coma with nobody awake to bring you back.";
export const ALL_ASLEEP_LOOK_TEXT = "Every chungus is ASLEEP right now. Nobody is awake to bring you back from a coma. Keep working and keep eating.";
export const MALL_SLEEP_AFTER_MS = 5 * 60000;
export interface MallSleepState {
    asleep: boolean;
    since: number;
    at: number;
}
export interface MallSleepEventBody {
    type: "mall";
    asleep: boolean;
    since: number;
    forced?: boolean;
}
export const MALL_ASLEEP_TEXT = "The mall has gone quiet.";
export const MALL_AWAKE_TEXT = "The mall has woken up.";
