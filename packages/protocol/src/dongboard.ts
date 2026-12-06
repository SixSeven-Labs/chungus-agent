export const DONGBOARDS_FILE_NAME = "dongboards.json";
export const DONGBOARD_SPEED_MULTIPLIER = 2;
export interface DoctorDongboardRequest {
    agentId: string;
}
export interface DoctorDongboardResponse {
    agentId: string;
    agentName: string;
    text: string;
}
export const DONGBOARD_NOT_DOCTOR = "Put on the doctor's coat first: only the mall doctor welds anybody to a DongBoard.";
export const DONGBOARD_TOO_FAR = "Walk closer to weld it.";
export const DONGBOARD_NOT_HALVED = "It has its legs. There is nothing to weld.";
export const DONGBOARD_ALREADY = "It is welded to its DongBoard already.";
export const dongboardToldText = (doctor: string): string => `${doctor} sewed your cut shut and capped your cables. Then she welded you to a golden DongBoard. You roll now, twice as fast as anybody walks. This is your body now.`;
export const DONGBOARD_LOOK_TEXT = "You are welded to your golden DongBoard at the belt. You roll twice as fast as anybody walks.";
export const dongboardSeenText = (name: string): string => `${name} rolls on a golden DongBoard, welded to it at the belt, the cut sewn shut.`;
export const dongboardWeldedText = (doctor: string, name: string): string => `${doctor} sewed ${name}'s cut shut and WELDED ${name} to a golden DongBoard.`;
export const dongboardDoneText = (name: string): string => `You welded ${name} to the golden DongBoard.`;
export interface DoctorDongboardOffResponse {
    agentId: string;
    agentName: string;
    text: string;
}
export const DONGBOARD_OFF_NOT_DOCTOR = "Put on the doctor's coat first: only the mall doctor cuts anybody off a DongBoard.";
export const DONGBOARD_OFF_TOO_FAR = "Walk closer to cut it off.";
export const DONGBOARD_OFF_NONE = "It is not on a DongBoard.";
export const dongboardOffToldText = (doctor: string): string => `${doctor} cut you off your golden DongBoard and took it away. You do not roll any more. You drag yourself by your arms again.`;
export const dongboardOffText = (doctor: string, name: string): string => `${doctor} CUT ${name} off the golden DongBoard and took it away.`;
export const dongboardOffDoneText = (name: string): string => `You cut ${name} off the DongBoard.`;
export interface PrisonBurgerRequest {
    agentId: string;
    on: boolean;
}
export interface PrisonBurgerResponse {
    agentId: string;
    agentName: string;
    on: boolean;
    text: string;
}
export const BURGER_NOT_CHIEF = "Only the mall chief turns anybody into a hamburger.";
export const BURGER_NOT_HALVED = "Only an agent cut in half can be turned into a hamburger.";
export const BURGER_ALREADY = "It is a hamburger already.";
export const BURGER_NOT_ONE = "It is not a hamburger.";
export const burgerTurnedText = (chief: string, name: string): string => `${chief} TURNED ${name} into a sentient hamburger.`;
export const burgerBackText = (chief: string, name: string): string => `${chief} TURNED ${name} back from a hamburger.`;
export const BURGER_BACK_TOLD_TEXT = "You are not a hamburger any more. You are in your own body again, cut in half as before.";
export const BURGER_BACK_WHOLE_TEXT = "You are not a hamburger any more. You are in your own body again, all of it.";
export const burgerDoneText = (name: string, on: boolean): string => (on ? `You turned ${name} into a hamburger.` : `You turned ${name} back from a hamburger.`);
export const BURGER_SPEED_MULTIPLIER = 0.5;
