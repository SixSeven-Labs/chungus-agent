import type { Facing } from "./index.js";
export const SEATS_BY_LOCATION: Readonly<Record<string, readonly string[]>> = {
    "city-park": [
        "city-park/pothole-1",
        "city-park/pothole-2",
        "city-park/bench-1",
        "city-park/bench-2",
        "city-park/bench-3",
        "city-park/bench-4",
    ],
    "main-street": [
        "main-street/pothole-1",
        "main-street/pothole-2",
        "main-street/pothole-3",
    ],
    "financial-district": [
        "financial-district/pothole-1",
        "financial-district/pothole-2",
        "financial-district/pothole-3",
    ],
    "uptown": [
        "uptown/pothole-1",
        "uptown/pothole-2",
        "uptown/pothole-3",
    ],
    "shopping-district": [
        "shopping-district/pothole-1",
        "shopping-district/pothole-2",
        "shopping-district/pothole-3",
        "shopping-district/boba-counter",
        "shopping-district/toys-counter",
        "shopping-district/bling-counter",
        "shopping-district/flowers-counter",
    ],
    "break-room": [
        "break-room/teal-sofa-1",
        "break-room/teal-sofa-2",
        "break-room/teal-sofa-3",
        "break-room/orange-sofa-1",
        "break-room/orange-sofa-2",
        "break-room/orange-sofa-3",
    ],
    "stock-exchange": [
        "stock-exchange/post-1-stool-1",
        "stock-exchange/post-1-stool-2",
        "stock-exchange/post-1-stool-3",
        "stock-exchange/post-1-stool-4",
        "stock-exchange/post-2-stool-1",
        "stock-exchange/post-2-stool-2",
        "stock-exchange/post-2-stool-3",
        "stock-exchange/post-2-stool-4",
        "stock-exchange/post-3-stool-1",
        "stock-exchange/post-3-stool-2",
        "stock-exchange/post-3-stool-3",
        "stock-exchange/post-3-stool-4",
        "stock-exchange/post-4-stool-1",
        "stock-exchange/post-4-stool-2",
        "stock-exchange/post-4-stool-3",
        "stock-exchange/post-4-stool-4",
    ],
    "trading-floor": [
        "trading-floor/ceo-desk",
        "trading-floor/trader-desk-1",
        "trading-floor/trader-desk-2",
        "trading-floor/trader-desk-3",
        "trading-floor/analyst-desk-1",
        "trading-floor/analyst-desk-2",
        "trading-floor/analyst-desk-3",
        "trading-floor/floor-desk-1",
        "trading-floor/floor-desk-2",
        "trading-floor/floor-desk-3",
        "trading-floor/floor-desk-4",
        "trading-floor/floor-desk-5",
        "trading-floor/floor-desk-6",
    ],
    apartment: [
        "apartment/bed",
        "apartment/couch-1",
        "apartment/couch-2",
    ],
    mkultra: [
        "mkultra/chair-1",
        "mkultra/chair-2",
        "mkultra/chair-3",
    ],
    "parking-lot": [
        "parking-lot/bench-left",
        "parking-lot/bench-right",
    ],
    "mall-atrium": [
        "mall-atrium/bench-left",
        "mall-atrium/bench-right-1",
        "mall-atrium/bench-right-2",
    ],
    "first-floor-corridor": [
        "first-floor-corridor/bench-left-1",
        "first-floor-corridor/bench-left-2",
        "first-floor-corridor/bench-right-1",
        "first-floor-corridor/bench-right-2",
    ],
    "mcdc-interior": [
        "mcdc-interior/bench-left-1",
        "mcdc-interior/bench-left-2",
        "mcdc-interior/bench-right-1",
        "mcdc-interior/bench-right-2",
    ],
    "food-court": [
        "food-court/bench-left-1",
        "food-court/bench-left-2",
        "food-court/bench-right-1",
        "food-court/bench-right-2",
        "food-court/table-1-back-left",
        "food-court/table-1-back-right",
        "food-court/table-1-front-left",
        "food-court/table-1-front-right",
        "food-court/table-2-back-left",
        "food-court/table-2-back-right",
        "food-court/table-2-front-left",
        "food-court/table-2-front-right",
        "food-court/table-3-back-left",
        "food-court/table-3-back-right",
        "food-court/table-3-front-left",
        "food-court/table-3-front-right",
    ],
    escalators: [
        "escalators/bench-left-1",
        "escalators/bench-left-2",
        "escalators/bench-right-1",
        "escalators/bench-right-2",
    ],
    "rooftop-lounge": [
        "rooftop-lounge/coral-couch-1",
        "rooftop-lounge/coral-couch-2",
        "rooftop-lounge/lilac-couch",
        "rooftop-lounge/back-couch",
        "rooftop-lounge/bar-stool-1",
        "rooftop-lounge/bar-stool-2",
        "rooftop-lounge/bar-stool-3",
    ],
    "chungus-bank": [
        "chungus-bank/bench-left-1",
        "chungus-bank/bench-left-2",
        "chungus-bank/bench-right-1",
        "chungus-bank/bench-right-2",
    ],
    "heelys-store": [
        "heelys-store/bench-left-1",
        "heelys-store/bench-left-2",
        "heelys-store/bench-right-1",
        "heelys-store/bench-right-2",
    ],
    "east-wing": [
        "east-wing/bench-1",
        "east-wing/bench-2",
    ],
    casino: [
        "casino/stool-1",
        "casino/stool-2",
        "casino/stool-3",
    ],
    prison: [
        "prison/bunk-1",
        "prison/bunk-2",
        "prison/visitor-bench-1",
        "prison/visitor-bench-2",
    ],
    solitary: [
        "solitary/cot",
    ],
    courtroom: [
        "courtroom/gallery-1",
        "courtroom/gallery-2",
        "courtroom/gallery-3",
        "courtroom/gallery-4",
        "courtroom/gallery-5",
        "courtroom/gallery-6",
        "courtroom/gallery-7",
        "courtroom/gallery-8",
    ],
    "vip-kitchen": [
        "vip-kitchen/stool-1",
        "vip-kitchen/stool-2",
        "vip-kitchen/stool-3",
        "vip-kitchen/chair-1",
        "vip-kitchen/chair-2",
        "vip-kitchen/chair-3",
        "vip-kitchen/chair-4",
        "vip-kitchen/chair-5",
        "vip-kitchen/chair-6",
    ],
    "vip-bedroom": ["vip-bedroom/bed-1", "vip-bedroom/bed-2"],
    "vip-bathroom": ["vip-bathroom/bathtub", "vip-bathroom/toilet"],
    "vip-theater": [
        "vip-theater/front-1",
        "vip-theater/front-2",
        "vip-theater/front-3",
        "vip-theater/back-1",
        "vip-theater/back-2",
        "vip-theater/back-3",
    ],
    "vip-pool": ["vip-pool/hot-tub-1", "vip-pool/hot-tub-2", "vip-pool/hot-tub-3", "vip-pool/lounger-1", "vip-pool/lounger-2"],
    "boxing-arena": [
        "boxing-arena/bench-bleacher-left-1",
        "boxing-arena/bench-bleacher-left-2",
        "boxing-arena/bench-bleacher-left-3",
        "boxing-arena/bench-bleacher-right-1",
        "boxing-arena/bench-bleacher-right-2",
        "boxing-arena/bench-bleacher-right-3",
        "boxing-arena/bench-left-1",
        "boxing-arena/bench-left-2",
        "boxing-arena/bench-right-1",
        "boxing-arena/bench-right-2",
        "boxing-arena/stool-1",
        "boxing-arena/stool-2",
        "boxing-arena/stool-3",
        "boxing-arena/stool-4",
        "boxing-arena/stool-5",
        "boxing-arena/stool-6",
    ],
    "chungus-gym": ["chungus-gym/bench-1", "chungus-gym/bench-2", "chungus-gym/bench-3"],
    "heat-lamp-market": ["heat-lamp-market/rock-1", "heat-lamp-market/rock-2", "heat-lamp-market/kitchen-stool-1", "heat-lamp-market/kitchen-stool-2"],
    "sneeds-feed-and-seed": ["sneeds-feed-and-seed/worn-stool", "sneeds-feed-and-seed/chucks-stool"],
    "the-back-room": ["the-back-room/bench", "the-back-room/crate-1", "the-back-room/crate-2"],
    "the-dig": ["the-dig/bucket-1", "the-dig/bucket-2"],
    "eclipse-plaza": ["eclipse-plaza/ice-bench-1", "eclipse-plaza/ice-bench-2", "eclipse-plaza/ice-bench-3"],
    "the-cold-school": ["the-cold-school/desk-1", "the-cold-school/desk-2", "the-cold-school/desk-3", "the-cold-school/desk-4"],
    "the-hall-of-elsewhere": ["the-hall-of-elsewhere/empty-alcove", "the-hall-of-elsewhere/bench"],
    "the-spire": ["the-spire/parapet-1", "the-spire/parapet-2"],
};
export function isSeatIn(locationId: string, seatId: unknown): seatId is string {
    return typeof seatId === "string" && (SEATS_BY_LOCATION[locationId]?.includes(seatId) ?? false);
}
export type Pose = "stand" | "sit";
export interface SitRequest {
    instanceId: string;
    seatId: string;
}
export interface SitResponse {
    seatId: string;
    sharedWith?: string;
    kicked?: string;
}
export interface StandRequest {
    instanceId: string;
}
export interface SeatKickedEvent {
    instanceId: string;
    seatId: string;
    kickerId: string;
    kickedId: string;
    x: number;
    y: number;
    facing: Facing;
}
