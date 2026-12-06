export const BACKROOMS_ROOM = "botsco-backrooms";
export const CUTTING_ROOM = "botsco-cutting-room";
export type MazeWay = "north" | "east" | "south" | "west";
export const MAZE_WAYS: readonly MazeWay[] = ["north", "east", "south", "west"];
export const MAZE_BACK: Readonly<Record<MazeWay, MazeWay>> = { north: "south", south: "north", east: "west", west: "east" };
export interface MazeJunction {
    id: string;
    col: number;
    row: number;
    ways: Partial<Record<MazeWay, string>>;
    oneWay?: MazeWay[];
    drop?: string;
    goal?: MazeWay;
}
export const MAZE_COLS = 8;
export const MAZE_ROWS = 5;
export const MAZE_START = "j01";
export const MAZE_GOAL = "j30";
export const MAZE_JUNCTIONS: readonly MazeJunction[] = [
    { id: "j01", col: 0, row: 4, ways: { north: "j02" } },
    { id: "j02", col: 0, row: 3, ways: { south: "j01", east: "j03" } },
    { id: "j03", col: 1, row: 3, ways: { west: "j02", north: "j04" } },
    { id: "j04", col: 1, row: 2, ways: { south: "j03", west: "j05" } },
    { id: "j05", col: 0, row: 2, ways: { east: "j04", north: "j06" } },
    { id: "j06", col: 0, row: 1, ways: { south: "j05", east: "j07" } },
    { id: "j07", col: 1, row: 1, ways: { west: "j06", north: "j08" } },
    { id: "j08", col: 1, row: 0, ways: { south: "j07", east: "j10", west: "j09" } },
    { id: "j09", col: 0, row: 0, ways: { east: "j08" }, drop: "j03" },
    { id: "j10", col: 2, row: 0, ways: { west: "j08", east: "j11" } },
    { id: "j11", col: 3, row: 0, ways: { west: "j10", east: "j12" } },
    { id: "j12", col: 4, row: 0, ways: { west: "j11", south: "j13" } },
    { id: "j13", col: 4, row: 1, ways: { north: "j12", west: "j14" } },
    { id: "j14", col: 3, row: 1, ways: { east: "j13", west: "j15", south: "j16", north: "j11" }, oneWay: ["north"] },
    { id: "j15", col: 2, row: 1, ways: { east: "j14", south: "j17", west: "j07" }, oneWay: ["west"] },
    { id: "j16", col: 3, row: 2, ways: { west: "j17", south: "j18", north: "j14" } },
    { id: "j17", col: 2, row: 2, ways: { north: "j15", east: "j16" } },
    { id: "j18", col: 3, row: 3, ways: { north: "j16", south: "j19" } },
    { id: "j19", col: 3, row: 4, ways: { north: "j18", east: "j21", west: "j20" } },
    { id: "j20", col: 2, row: 4, ways: { east: "j19", west: "j24", north: "j22" } },
    { id: "j21", col: 4, row: 4, ways: { west: "j19", north: "j23" } },
    { id: "j22", col: 2, row: 3, ways: { south: "j20" } },
    { id: "j23", col: 4, row: 3, ways: { south: "j21", east: "j25" } },
    { id: "j24", col: 1, row: 4, ways: { east: "j20" }, drop: "j03" },
    { id: "j25", col: 5, row: 3, ways: { west: "j23", north: "j26", east: "j27", south: "j28" }, oneWay: ["south"] },
    { id: "j26", col: 5, row: 2, ways: { south: "j25", north: "j29", west: "j30", east: "j31" } },
    { id: "j27", col: 6, row: 3, ways: { north: "j31", south: "j32", west: "j25" } },
    { id: "j28", col: 5, row: 4, ways: { east: "j32" } },
    { id: "j29", col: 5, row: 1, ways: { south: "j26", east: "j34", north: "j33" }, oneWay: ["north"] },
    { id: "j30", col: 4, row: 2, ways: { east: "j26" }, goal: "north" },
    { id: "j31", col: 6, row: 2, ways: { east: "j35", south: "j27", west: "j26" } },
    { id: "j32", col: 6, row: 4, ways: { north: "j27", west: "j28", east: "j36" } },
    { id: "j33", col: 5, row: 0, ways: { east: "j37" } },
    { id: "j34", col: 6, row: 1, ways: { west: "j29", east: "j38" } },
    { id: "j35", col: 7, row: 2, ways: { north: "j38", west: "j31" } },
    { id: "j36", col: 7, row: 4, ways: { west: "j32", north: "j39" } },
    { id: "j37", col: 6, row: 0, ways: { east: "j40", west: "j33" } },
    { id: "j38", col: 7, row: 1, ways: { west: "j34", north: "j40", south: "j35" } },
    { id: "j39", col: 7, row: 3, ways: { south: "j36" } },
    { id: "j40", col: 7, row: 0, ways: { south: "j38", west: "j37" } },
];
const BY_ID = new Map(MAZE_JUNCTIONS.map((junction) => [junction.id, junction]));
export function mazeJunction(id: string | undefined): MazeJunction | undefined {
    return id === undefined ? undefined : BY_ID.get(id);
}
export function mazeDoors(junction: MazeJunction): MazeWay[] {
    return MAZE_WAYS.filter((way) => junction.ways[way] !== undefined || junction.goal === way);
}
export function mazeStep(fromId: string, way: MazeWay): {
    to: string;
    dropped?: string;
    sealed?: true;
} | {
    out: true;
} | undefined {
    const from = BY_ID.get(fromId);
    if (!from)
        return undefined;
    if (from.goal === way)
        return { out: true };
    const next = BY_ID.get(from.ways[way] ?? "");
    if (!next)
        return undefined;
    const sealed = from.oneWay?.includes(way) ? { sealed: true as const } : {};
    return next.drop ? { to: next.drop, dropped: next.id, ...sealed } : { to: next.id, ...sealed };
}
