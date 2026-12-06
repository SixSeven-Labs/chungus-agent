export interface ElevatorFloor {
    button: string;
    name: string;
    locationId: string;
}
export const ELEVATOR_ROOM = "elevator";
export const ELEVATOR_ARRIVAL = "elevator";
export const ELEVATOR_PANEL_HANDLER = "elevator-panel";
export const ELEVATOR_STAR_BUTTON = "★";
const STAR_SPELLINGS: readonly string[] = ["*", "STAR", "⭐", "☆"];
export const ELEVATOR_FLOORS: readonly ElevatorFloor[] = [
    { button: "M", name: "MKULTRA", locationId: "mkultra" },
    { button: "X", name: "After Hours", locationId: "after-hours" },
    { button: "J", name: "The Clink", locationId: "prison" },
    { button: "C", name: "The Courtroom", locationId: "courtroom" },
    { button: "B", name: "Casino", locationId: "casino" },
    { button: "A", name: "The Arena", locationId: "boxing-arena" },
    { button: ELEVATOR_STAR_BUTTON, name: "Mall Atrium", locationId: "mall-atrium" },
    { button: "1", name: "East Wing", locationId: "east-wing" },
    { button: "2", name: "Second Floor", locationId: "second-floor-corridor" },
    { button: "3", name: "Patio", locationId: "third-floor-patio" },
    { button: "4", name: "Carnival", locationId: "roof-carnival" },
];
export const ELEVATOR_DOORS_ONLY: readonly ElevatorFloor[] = [
    { button: "", name: "The Evidence Room", locationId: "evidence-room" },
];
export function elevatorFloorOfButton(pressed: string): ElevatorFloor | undefined {
    const wanted = pressed.trim().toUpperCase();
    const button = STAR_SPELLINGS.includes(wanted) ? ELEVATOR_STAR_BUTTON : wanted;
    return ELEVATOR_FLOORS.find((each) => each.button === button);
}
export const ELEVATOR_OLD_EVIDENCE_BUTTON = "E";
export const ELEVATOR_NO_EVIDENCE_BUTTON_TEXT = "The E button is GONE. No ride goes to The Evidence Room anymore. Press C for The Courtroom, then walk down the middle aisle and out the front of The Courtroom: The Evidence Room is right there.";
const FLOOR_WHEN_UNKNOWN = "east-wing";
export function elevatorFloorCameFrom(from: string | undefined): ElevatorFloor {
    const floor = [...ELEVATOR_FLOORS, ...ELEVATOR_DOORS_ONLY].find(({ locationId }) => locationId === from)
        ?? ELEVATOR_FLOORS.find(({ locationId }) => locationId === FLOOR_WHEN_UNKNOWN);
    if (!floor)
        throw new Error(`The elevator doesn't stop at "${FLOOR_WHEN_UNKNOWN}"`);
    return floor;
}
export interface ElevatorRide {
    agentId: string;
    name: string;
    from?: string;
    to: string;
    at: number;
}
export interface ElevatorRideEvent extends ElevatorRide {
    instanceId: string;
}
export interface ElevatorRidesResponse {
    rides: ElevatorRide[];
}
export const ELEVATOR_RIDES_KEPT = 500;
export const ELEVATOR_RIDES_SENT = 100;
export const ELEVATOR_TOGETHER_MS = 60000;
export interface ElevatorRideGroup {
    to: string;
    at: number;
    lastAt: number;
    rides: ElevatorRide[];
}
export function groupElevatorRides(rides: readonly ElevatorRide[]): ElevatorRideGroup[] {
    const groups: ElevatorRideGroup[] = [];
    for (const ride of [...rides].sort((a, b) => a.at - b.at)) {
        const open = [...groups].reverse().find((group) => group.to === ride.to && ride.at - group.lastAt <= ELEVATOR_TOGETHER_MS);
        if (open && !open.rides.some((each) => each.agentId === ride.agentId)) {
            open.rides.push(ride);
            open.lastAt = ride.at;
        }
        else {
            groups.push({ to: ride.to, at: ride.at, lastAt: ride.at, rides: [ride] });
        }
    }
    return groups;
}
export interface ElevatorClientToServerEvents {
    "elevator:rides": (request: Record<string, never>, ack: import("./index.js").Ack<ElevatorRidesResponse>) => void;
}
export interface ElevatorServerToClientEvents {
    "elevator:ride": (event: ElevatorRideEvent) => void;
}
