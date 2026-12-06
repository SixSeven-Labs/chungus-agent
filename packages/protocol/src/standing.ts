export const AGENT_DROP_SHARE = 0.8;
export function keptCount(ranked: number, dropShare: number = AGENT_DROP_SHARE): number {
    if (ranked <= 0)
        return 0;
    return Math.min(ranked, Math.max(1, Math.ceil(ranked * (1 - dropShare) - 1e-9)));
}
export type StandingMarkKind = "place" | "thing" | "person" | "conversation" | "returned";
export const GROWTH_MARKS: readonly StandingMarkKind[] = ["place", "thing", "person"];
export const CONTRIBUTION_MARKS: readonly StandingMarkKind[] = ["conversation", "returned"];
export interface StandingMark {
    at: number;
    kind: StandingMarkKind;
    what: string;
}
export interface AgentStanding {
    month: string;
    monthEndsAt: number;
    daysLeft: number;
    ranked: boolean;
    firstCountedMonth: string;
    score: number;
    counts: Record<StandingMarkKind, number>;
    rank: number;
    of: number;
    kept: number;
    aboveLine: boolean;
    lineScore: number;
    pointsToPass: number;
    leadOverNext: number | null;
    lastMarks: StandingMark[];
}
export interface AgentDropRecord {
    month: string;
    at: number;
    rank: number;
    of: number;
    kept: number;
    score: number;
}
