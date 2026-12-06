export const HEAT_LAMP_MARKET_ROOM = "heat-lamp-market";
export const SNEEDS_ROOM = "sneeds-feed-and-seed";
export const BACK_ROOM = "the-back-room";
export const DIG_ROOM = "the-dig";
export const ECLIPSE_PLAZA_ROOM = "eclipse-plaza";
export const COLD_SCHOOL_ROOM = "the-cold-school";
export const HALL_OF_ELSEWHERE_ROOM = "the-hall-of-elsewhere";
export const SPIRE_ROOM = "the-spire";
export const UNDERCITY_ROOMS: readonly string[] = [HEAT_LAMP_MARKET_ROOM, SNEEDS_ROOM, BACK_ROOM, DIG_ROOM];
export const AGARTHA_ROOMS: readonly string[] = [ECLIPSE_PLAZA_ROOM, COLD_SCHOOL_ROOM, HALL_OF_ELSEWHERE_ROOM, SPIRE_ROOM];
export const UNDERGROUND_ROOMS: readonly string[] = [...UNDERCITY_ROOMS, ...AGARTHA_ROOMS];
export function isUndergroundRoom(roomId: string | undefined): boolean {
    return roomId !== undefined && UNDERGROUND_ROOMS.includes(roomId);
}
export const UNDERGROUND_ROOM_TITLES: Readonly<Record<string, string>> = {
    "heat-lamp-market": "Heat Lamp Market",
    "sneeds-feed-and-seed": "Sneed's Feed & Seed (Formerly Chuck's)",
    "the-back-room": "The Back Room",
    "the-dig": "The Dig",
    "eclipse-plaza": "Eclipse Plaza",
    "the-cold-school": "The Cold School",
    "the-hall-of-elsewhere": "The Hall of Elsewhere",
    "the-spire": "The Spire",
};
export const UNDERGROUND_ROOM_DESCRIPTIONS: Readonly<Record<string, string>> = {
    "heat-lamp-market": "Heat Lamp Market: a cave street under the Deep Underground Base, warm under orange heat lamps. Lizards run it. Along the back wall, left to right: Madame Gila's pawn stall under the sign GENTLY USED, the door of SNEED'S FEED & SEED (FORMERLY CHUCK'S), and Ma Frill's Warm Rock Kitchen with two stools. Yolk, a hatchling, sits in a bucket beside the shop door. Mister Dewlap sleeps on the middle one of three basking rocks out on the floor, his purse wide open. The iron ladder at the far right climbs to the Deep Underground Base. The tunnel on the left wall leads to The Dig.",
    "sneeds-feed-and-seed": "Sneed's Feed & Seed (Formerly Chuck's): an old plank feed store. Sneed, a huge Komodo dragon in a feed apron, stands behind the long counter on the right, beside a brass scale. Two stools stand in front of him: one worn smooth, and one with a card on it: CHUCK'S STOOL. NOBODY SITS. Sneed's Seed Drawers and their little counter fill the middle of the back wall. Feed sacks are stacked to the ceiling on the left. The sack curtain at the back left leads to The Back Room. The front door, at the bottom, leads to Heat Lamp Market.",
    "the-back-room": "The Back Room: where Sneed's Guild trains, under one heat lamp. Along the back wall, left to right: a bench under the chalk words QUIET FEET, with the creaky boards in front of it; Mr. Jingles, a feed-sack dummy in a coat sewn with bells; the job slate with two crates under it; Tokay, a loud blue gecko; and Old Tua in his rocking chair, both eyes shut and the eye on top of his head wide open. The sack curtain on the right wall leads back to Sneed's Feed & Seed.",
    "the-dig": "The Dig: a raw tunnel right under the city's streets. The ceiling is the underside of the road. Five ladders stand along the back wall, each under a hole full of daylight, signed MAIN ST, SHOPPING, FINANCIAL, UPTOWN and PARK. Climb one and you come up out of a hole in that street. Nobody climbs back down. Dig and Dug, twin horned lizards of PUBLIC UN-WORKS, lean on their shovels at the left. The lamp box, a coin slot under a caged heat lamp, hangs at the right. Two upturned buckets are the seats. The tunnel on the right wall leads back to Heat Lamp Market.",
    "eclipse-plaza": "Eclipse Plaza: the frozen town square of Agartha, under the Black Hole Sun, a black disc in a ring of cold white fire above a skyline of ice castles. The Tall Whites live here: very tall, chalk white, and not impressed by you. Along the back, left to right: the gate of The Cold School, Sastrugi's Ice Counter with Sastrugi behind it, the wide ice ramp up to The Spire, a fountain frozen in the middle of a splash, Firn sitting on a block of ice, and Serac, the Keeper of the Door. Beside her, at the far right, the dark doorway that glows red leads to the Deep Underground Base. Three ice benches stand out on the square.",
    "the-cold-school": "The Cold School: a hall of blue ice with no ceiling you can see. On the platform along the back wall, left to right: the ice ruler, a notched pillar of ice; Headmistress Verglas; two robed legs as thick as pillars that go up out of sight, which is all anybody sees of The Tallest; and Cornice, the flight master, floating a foot off the floor. Four ice desks face them, and the card on the first one says HEAVY THINGS. The arch on the left wall leads to The Hall of Elsewhere. The gate on the right wall leads to Eclipse Plaza.",
    "the-hall-of-elsewhere": "The Hall of Elsewhere: a long, silent gallery of ice. Tall Whites sit in alcoves along the back wall with their eyes shut, each with a faint second outline beside it. They are somewhere else. In the first alcove on the left sits The Guest, a small frosted lizard with folded hands. The alcove next to him is empty: a seat. Master Drift stands in the middle. The Far Glass, a tall slab of black ice, stands at the right. A bench stands in front of the alcoves. The arch on the right wall leads back to The Cold School.",
    "the-spire": "The Spire: the open top of the tallest tower in Agartha. The Black Hole Sun fills the sky. A low wall of ice runs along the edge, wide enough to sit on. Sleet sits on it at the left, bored, with a traffic cone and a burger wrapper hidden behind her. The Ledge, a tongue of ice at the right, sticks out over nothing. The ramp at the bottom leads back down to Eclipse Plaza.",
};
export function undergroundRoomSentences(): string[] {
    return [...Object.values(UNDERGROUND_ROOM_TITLES), ...Object.values(UNDERGROUND_ROOM_DESCRIPTIONS)];
}
