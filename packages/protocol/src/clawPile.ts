import { CLAW_PRIZES, type ClawRarity, clawPrize } from "./claw.js";
import { TENT_RARITIES, type TentMachine, type TentPrize, type TentRarity } from "./clawTent.js";
export const ARCADE_PILE = "arcade";
export const PILE_CELL = 90;
export const PILE_LEFT = 120;
export const PILE_FLOOR = 610;
export const PILE_WIDE = 5;
export const PILE_ROWS = 4;
export const PILE_PIECES = 16;
export const CLAW_AROUND_PX = 18;
export const SLIP_DRIFT_SLOTS = 2;
export const CLAW_GRIP_ONE_IN: Readonly<Record<ClawRarity, number>> = {
    common: 2,
    uncommon: 10,
    rare: 25,
    jackpot: 200,
};
export const SKILL_TENT_MACHINES: readonly TentMachine["id"][] = ["mega-zoo", "mega-vault", "mega-pot", "mega-museum", "mega-crown"];
export function isSkillPile(machine: string): boolean {
    return machine === ARCADE_PILE || (SKILL_TENT_MACHINES as readonly string[]).includes(machine);
}
export interface ClawPilePiece {
    key: number;
    prizeId: string;
    row: number;
    col: number;
}
export interface ClawPileView {
    machine: string;
    pieces: ClawPilePiece[];
}
export interface ClawPileRequest {
    instanceId: string;
    machine: string;
}
export type ClawAimOutcome = "won" | "slipped" | "missed" | "buried" | "empty";
export interface ClawSkillResult {
    outcome: ClawAimOutcome;
    key: number | null;
    aim: number;
    pile: ClawPileView;
}
export function pileRowWidth(row: number): number {
    return row % 2 === 1 ? PILE_WIDE - 1 : PILE_WIDE;
}
export function pileSlotX(row: number, col: number): number {
    return PILE_LEFT + col * PILE_CELL + (row % 2 === 1 ? PILE_CELL / 2 : 0);
}
export function pileSpot(row: number, col: number, radius: number): {
    x: number;
    y: number;
} {
    const cellMiddle = PILE_FLOOR - PILE_CELL / 2 - row * PILE_CELL * (Math.sqrt(3) / 2);
    return { x: pileSlotX(row, col), y: cellMiddle + Math.max(0, PILE_CELL / 2 - radius) };
}
function supportsOf(row: number, col: number): {
    row: number;
    col: number;
}[] {
    if (row === 0)
        return [];
    const below = row - 1;
    const cols = row % 2 === 1 ? [col, col + 1] : [col - 1, col];
    return cols.filter((each) => each >= 0 && each < pileRowWidth(below)).map((each) => ({ row: below, col: each }));
}
function at(pieces: readonly ClawPilePiece[], row: number, col: number): ClawPilePiece | undefined {
    return pieces.find((piece) => piece.row === row && piece.col === col);
}
export function piecesOn(pieces: readonly ClawPilePiece[], piece: ClawPilePiece): ClawPilePiece[] {
    return pieces.filter((other) => other.row === piece.row + 1 && supportsOf(other.row, other.col).some((slot) => slot.row === piece.row && slot.col === piece.col));
}
function touches(piece: ClawPilePiece, aim: number, radiusOf: (prizeId: string) => number): boolean {
    return Math.abs(pileSlotX(piece.row, piece.col) - aim) < radiusOf(piece.prizeId);
}
export function judgeAim(pieces: readonly ClawPilePiece[], aim: number, radiusOf: (prizeId: string) => number): {
    kind: "empty" | "missed" | "buried" | "around";
    piece: ClawPilePiece | null;
} {
    const under = pieces.filter((piece) => touches(piece, aim, radiusOf));
    if (under.length === 0)
        return { kind: "empty", piece: null };
    const top = under.reduce((high, piece) => (piece.row > high.row ? piece : high));
    if (Math.abs(pileSlotX(top.row, top.col) - aim) > CLAW_AROUND_PX)
        return { kind: "missed", piece: top };
    if (piecesOn(pieces, top).length > 0)
        return { kind: "buried", piece: top };
    return { kind: "around", piece: top };
}
export function settlePile(pieces: ClawPilePiece[]): ClawPilePiece[] {
    let next = pieces.map((piece) => ({ ...piece }));
    for (let moved = true; moved;) {
        moved = false;
        for (const piece of [...next].sort((a, b) => a.row - b.row)) {
            const gap = supportsOf(piece.row, piece.col).find((slot) => !at(next, slot.row, slot.col));
            if (!gap)
                continue;
            next = next.map((each) => (each.key === piece.key ? { ...each, row: gap.row, col: gap.col } : each));
            moved = true;
            break;
        }
    }
    return next;
}
function freeSlots(pieces: readonly ClawPilePiece[]): {
    row: number;
    col: number;
}[] {
    const slots: {
        row: number;
        col: number;
    }[] = [];
    for (let row = 0; row < PILE_ROWS; row += 1) {
        for (let col = 0; col < pileRowWidth(row); col += 1) {
            if (at(pieces, row, col))
                continue;
            const supports = supportsOf(row, col);
            if (row === 0 || supports.every((slot) => at(pieces, slot.row, slot.col)))
                slots.push({ row, col });
        }
    }
    return slots;
}
export function landPiece(pieces: ClawPilePiece[], piece: ClawPilePiece, x: number, not?: {
    row: number;
    col: number;
}): ClawPilePiece[] {
    const rest = pieces.filter((each) => each.key !== piece.key);
    const free = freeSlots(rest);
    const elsewhere = free.filter((slot) => !not || slot.row !== not.row || slot.col !== not.col);
    const choices = elsewhere.length > 0 ? elsewhere : free;
    if (choices.length === 0)
        return rest;
    const best = [...choices].sort((a, b) => Math.abs(pileSlotX(a.row, a.col) - x) - Math.abs(pileSlotX(b.row, b.col) - x) || a.row - b.row)[0];
    return [...rest, { ...piece, row: best.row, col: best.col }];
}
export interface PileStock {
    prizeId: string;
    rank: number;
}
export function buildPile(stock: readonly PileStock[], random: (limit: number) => number, firstKey: number): ClawPilePiece[] {
    const slots: {
        row: number;
        col: number;
    }[] = [];
    for (let row = 0; row < PILE_ROWS; row += 1) {
        const cols = Array.from({ length: pileRowWidth(row) }, (_, col) => col);
        for (let index = cols.length - 1; index > 0; index -= 1) {
            const other = random(index + 1);
            [cols[index], cols[other]] = [cols[other], cols[index]];
        }
        slots.push(...cols.map((col) => ({ row, col })));
    }
    const ordered = stock
        .map((each) => ({ each, depth: each.rank + random(90) / 100 }))
        .sort((a, b) => b.depth - a.depth)
        .slice(0, slots.length);
    return settlePile(ordered.map(({ each }, index) => ({ key: firstKey + index, prizeId: each.prizeId, row: slots[index].row, col: slots[index].col })));
}
export function pileSpent(pieces: readonly ClawPilePiece[], stock: readonly PileStock[]): boolean {
    if (pieces.length === 0)
        return true;
    if (stock.length === 0)
        return false;
    const lowest = Math.min(...stock.map((each) => each.rank));
    const easiest = new Set(stock.filter((each) => each.rank === lowest).map((each) => each.prizeId));
    return !pieces.some((piece) => easiest.has(piece.prizeId));
}
const ARCADE_RANKS: Readonly<Record<ClawRarity, number>> = { common: 0, uncommon: 1, rare: 2, jackpot: 3 };
export function arcadeStock(): PileStock[] {
    const live = CLAW_PRIZES.filter((prize) => prize.inPile > 0);
    const stock: PileStock[] = live.map((prize) => ({ prizeId: prize.id, rank: ARCADE_RANKS[prize.rarity] }));
    const commons = live.filter((prize) => prize.rarity === "common").flatMap((prize) => Array.from({ length: prize.inPile }, () => prize));
    for (let index = 0; stock.length < PILE_PIECES && commons.length > 0; index += 1) {
        stock.push({ prizeId: commons[index % commons.length].id, rank: 0 });
    }
    return stock;
}
export function arcadePieceRadius(prizeId: string): number {
    return clawPrize(prizeId)?.radius ?? 36;
}
export function arcadeGripOneIn(prizeId: string): number {
    const prize = clawPrize(prizeId);
    return prize ? CLAW_GRIP_ONE_IN[prize.rarity] : 1;
}
function tentRank(rarity: TentRarity): number {
    return TENT_RARITIES.indexOf(rarity);
}
function topTier(rarity: TentRarity): boolean {
    return rarity === "legendary" || rarity === "mythic" || rarity === "one-of-one";
}
export function tentPieceRadius(machine: TentMachine, prize: TentPrize): number {
    return machine.kind === "gacha" ? (topTier(prize.rarity) ? 46 : 40) : topTier(prize.rarity) ? 40 : 34;
}
export function tentPileable(machine: TentMachine, gone: (itemId: string) => boolean = () => false): TentPrize[] {
    return machine.prizes.filter((prize) => prize.chance > 0 && !gone(prize.itemId));
}
export function tentStock(machine: TentMachine, gone?: (itemId: string) => boolean): PileStock[] {
    const prizes = tentPileable(machine, gone);
    const stock: PileStock[] = prizes.map((prize) => ({ prizeId: prize.itemId, rank: tentRank(prize.rarity) }));
    const lowest = Math.min(...prizes.map((prize) => tentRank(prize.rarity)));
    const fillers = prizes.filter((prize) => tentRank(prize.rarity) === lowest);
    for (let index = 0; stock.length < PILE_PIECES && fillers.length > 0; index += 1) {
        stock.push({ prizeId: fillers[index % fillers.length].itemId, rank: lowest });
    }
    return stock;
}
export function tentGripOneIn(machine: TentMachine, prizeId: string): number {
    const prize = machine.prizes.find((each) => each.itemId === prizeId);
    const weight = prize ? machine.odds[prize.rarity] ?? 0 : 0;
    return weight > 0 ? Math.max(1, Math.round(100000 / weight)) : 1;
}
export function oneInWords(oneIn: number): string {
    return oneIn <= 1 ? "Every time" : `1 in ${oneIn.toLocaleString("en-US")}`;
}
export function tentGripRows(machine: TentMachine): [
    string,
    string
][] {
    const rows: [
        string,
        string
    ][] = [["Claw not around a piece", "Nothing"]];
    for (const rarity of TENT_RARITIES) {
        const inTier = tentPileable(machine).filter((prize) => prize.rarity === rarity);
        if (inTier.length === 0)
            continue;
        const oneIn = oneInWords(tentGripOneIn(machine, inTier[0].itemId));
        if (topTier(rarity))
            rows.push(...inTier.map((prize): [
                string,
                string
            ] => [`${prize.plain}, gripped`, oneIn]));
        else
            rows.push([`${rarity[0].toUpperCase()}${rarity.slice(1)}, gripped`, oneIn]);
    }
    return rows;
}
export const CLAW_SKILL_NOTE = "Line the claw up dead over a piece. Off center, it closes on air. A piece with anything on top of it can't be grabbed: dig it out. The good stuff sits at the bottom. Got it? Then the grip decides. Take the last easy piece and the machine is stocked again.";
