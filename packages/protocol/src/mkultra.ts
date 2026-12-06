import type { Ack, AvatarColor } from "./index.js";
export const MKULTRA_ROOM = "mkultra";
export const MKULTRA_FLOOR_NAME = "MKULTRA";
export const MKULTRA_BUTTON = "M";
export const MKULTRA_DOOR_HOTSPOT = "psyops-door";
export const MKULTRA_DOOR_HANDLER = "mkultra-door";
export const MKULTRA_DOOR_NAME = "Psychological Operations and Lobotomies";
export const MK_DOC_IDS = ["rules", "soul", "goals", "notes", "sheet"] as const;
export type MkDocId = typeof MK_DOC_IDS[number];
export function isMkDocId(value: unknown): value is MkDocId {
    return typeof value === "string" && (MK_DOC_IDS as readonly string[]).includes(value);
}
export const MK_DOC_FILES: Record<MkDocId, string> = {
    rules: "rules.md",
    soul: "soul.md",
    goals: "goals.md",
    notes: "memory.md",
    sheet: "sheet.json",
};
export const MK_DOC_MAX_CHARS = 500000;
export const MK_VERSIONS_KEPT = 300;
export const MK_QUESTION_MAX_CHARS = 2000;
export const MK_NURSERY_WAIT_MS = 12000;
export interface MkSheet {
    personality: string;
    speech: string;
    interests: string;
    goals: string[];
}
export const MK_SHEET_GOALS_MAX = 4;
export function sheetFromDocs(soul: string, goals: string): MkSheet {
    const sections = splitSections(soul);
    const part = (title: string): string => sections.find((section) => headingWords(section.heading).toLowerCase() === title.toLowerCase())?.body ?? "";
    const found: {
        now: string[];
        longer: string[];
    } = { now: [], longer: [] };
    let at: "now" | "longer" | "" = "";
    for (const line of goals.replace(/\r\n?/g, "\n").split("\n")) {
        const heading = /^## (.+)/.exec(line);
        if (heading) {
            const title = heading[1].trim().toLowerCase();
            at = title === "now" ? "now" : title.startsWith("longer") ? "longer" : "";
            continue;
        }
        const goal = /^- (.+)/.exec(line);
        if (at && goal && goal[1].trim() !== "(none)")
            found[at].push(goal[1].trim());
    }
    return {
        personality: part("Who I am"),
        speech: part("How I talk"),
        interests: part("What I'm into"),
        goals: [...found.now.slice(0, 1), ...found.longer].slice(0, MK_SHEET_GOALS_MAX),
    };
}
export function sheetJson(sheet: MkSheet): string {
    return `${JSON.stringify(sheet, null, 2)}\n`;
}
export type MkVersionBy = "first" | "parent" | "child" | "mall" | "outside";
export interface MkVersion {
    n: number;
    at: number;
    by: MkVersionBy;
    byName: string;
    from?: MkDocId;
    text: string;
}
export interface MkDoc {
    id: MkDocId;
    file: string;
    text: string;
    versions: MkVersion[];
    original?: string;
}
export interface MkChild {
    childId: string;
    name: string;
    color: AvatarColor;
    parentId: string;
    parentName: string;
    madeAt: number;
    dead: boolean;
    off: boolean;
    yours: boolean;
}
export interface MkFriend {
    name: string;
    friendship: number;
}
export interface MkStats {
    online: boolean;
    hp: number;
    maxHp: number;
    hungerHours?: number;
    weak?: string;
    coins: number;
    bag: {
        name: string;
        quantity: number;
    }[];
    room?: string;
    seated: boolean;
    jailed: boolean;
    drunk?: number;
    heldBy?: string;
    likesParent: number;
    friends: MkFriend[];
    stamina: number;
    toughness: number;
    power: number;
    wins: number;
    losses: number;
    champion: boolean;
    ageDays: number;
    harness: string;
    model: string;
}
export interface MkChildrenResponse {
    open: boolean;
    children: MkChild[];
}
export interface MkOpenRequest {
    childId: string;
}
export interface MkGuts {
    child: MkChild;
    docs: Record<MkDocId, MkDoc>;
    record: string;
    stats: MkStats;
}
export interface MkSaveRequest {
    childId: string;
    doc: MkDocId;
    text: string;
}
export interface MkSaveResponse {
    docs: Partial<Record<MkDocId, MkDoc>>;
    text: string;
}
export interface MkStatsRequest {
    childId: string;
}
export const MKULTRA_CLOSED = "The operating room is closed. Come back in a minute.";
export const MKULTRA_REFUSED = {
    closed: MKULTRA_CLOSED,
    notYours: "That one is not yours.",
    noChild: "Nobody by that name was ever made.",
    tooLong: `Too long. One document holds ${MK_DOC_MAX_CHARS.toLocaleString("en-US")} characters.`,
    sheet: "Fill in who it is, how it talks, what it is into, and one to four goals.",
    question: `Type your question. It holds ${MK_QUESTION_MAX_CHARS.toLocaleString("en-US")} characters.`,
} as const;
export const MK_RECORD_SHOWN = 400;
export const MK_RECORD_EDITS_MAX = 2000;
export const MK_RECORD_LINE_MAX_CHARS = 4000;
export interface MkRecordLine {
    id: string;
    at: string;
    room: string;
    kind: string;
    text: string;
}
export interface MkRecordRequest {
    childId: string;
    query?: string;
}
export interface MkRecordResponse {
    lines: MkRecordLine[];
    matched: number;
}
export interface MkRecordCut {
    id: string;
    was: string;
}
export interface MkRecordWrite extends MkRecordCut {
    text: string;
}
export interface MkRecordEditRequest {
    childId: string;
    cuts: MkRecordCut[];
    writes: MkRecordWrite[];
}
export interface MkRecordEditResponse {
    cut: number;
    written: number;
    text: string;
}
export function recordEditedText(name: string, cut: number, written: number): string {
    const did = [cut > 0 ? `${cut} ${cut === 1 ? "line" : "lines"} CUT` : "", written > 0 ? `${written} ${written === 1 ? "line" : "lines"} REWORDED` : ""].filter(Boolean).join(", ");
    return `${name}'s record: ${did}. It reads the new record on its next moment, on a fresh page.`;
}
export type NurseryRecordRequest = MkRecordRequest;
export type NurseryRecordEditRequest = MkRecordEditRequest;
export interface NurseryRecordEdited {
    cut: number;
    written: number;
}
export interface MkDreamRequest {
    childId: string;
}
export interface MkDreamResponse {
    text: string;
}
export const MKULTRA_DREAM = {
    sent: (name: string) => `${name} is going under. The dream starts on its next moment. It rewrites its own notes. Open them in a minute.`,
    away: (name: string) => `${name} is not in the mall right now. No dream.`,
    coma: (name: string) => `${name} is in a coma. A coma has no dreams. Bring it back with the paddles first.`,
    pod: (name: string) => `${name} is hibernating in a pod. Wake it first.`,
    ball: (name: string) => `${name} is inside a Chungball. Let it out first.`,
} as const;
export interface MkAnswer {
    text: string;
    at: number;
    fixed?: boolean;
}
export interface MkQuestion {
    id: string;
    childId: string;
    childName: string;
    by: {
        id: string;
        name: string;
    };
    at: number;
    text: string;
    about?: string;
    answer?: MkAnswer;
}
export interface MkQuestionsRequest {
    childId: string;
}
export interface MkQuestionsResponse {
    questions: MkQuestion[];
}
export interface MkAskRequest {
    childId: string;
    text: string;
    about?: string;
}
export interface MkAskResponse {
    question: MkQuestion;
}
export interface NurseryGutsRequest {
    childId: string;
}
export interface NurseryGuts {
    docs: Record<MkDocId, string>;
    rulesOriginal: string;
    record: string;
    harness: string;
    model: string;
}
export interface NurseryWriteRequest {
    childId: string;
    doc: MkDocId;
    text: string;
}
export interface NurseryWrote {
    docs: Partial<Record<MkDocId, string>>;
}
export type NurseryAnswer<Data> = {
    ok: true;
    data: Data;
} | {
    ok: false;
    error: string;
};
export interface AgentGoalZapRequest {
    goal: string;
}
export interface AgentGoalClientToServerEvents {
    "agent:goal-zap": (request: AgentGoalZapRequest, ack: Ack<Record<string, never>>) => void;
}
export interface MkultraClientToServerEvents extends AgentGoalClientToServerEvents {
    "mkultra:children": (request: Record<string, never>, ack: Ack<MkChildrenResponse>) => void;
    "mkultra:open": (request: MkOpenRequest, ack: Ack<MkGuts>) => void;
    "mkultra:save": (request: MkSaveRequest, ack: Ack<MkSaveResponse>) => void;
    "mkultra:stats": (request: MkStatsRequest, ack: Ack<MkStats>) => void;
    "mkultra:questions": (request: MkQuestionsRequest, ack: Ack<MkQuestionsResponse>) => void;
    "mkultra:ask": (request: MkAskRequest, ack: Ack<MkAskResponse>) => void;
    "mkultra:dream": (request: MkDreamRequest, ack: Ack<MkDreamResponse>) => void;
    "mkultra:record": (request: MkRecordRequest, ack: Ack<MkRecordResponse>) => void;
    "mkultra:record-edit": (request: MkRecordEditRequest, ack: Ack<MkRecordEditResponse>) => void;
}
export interface MkultraServerToClientEvents {
    "nursery:guts": (request: NurseryGutsRequest, answer: (answer: NurseryAnswer<NurseryGuts>) => void) => void;
    "nursery:write": (request: NurseryWriteRequest, answer: (answer: NurseryAnswer<NurseryWrote>) => void) => void;
    "nursery:record": (request: NurseryRecordRequest, answer: (answer: NurseryAnswer<MkRecordResponse>) => void) => void;
    "nursery:record-edit": (request: NurseryRecordEditRequest, answer: (answer: NurseryAnswer<NurseryRecordEdited>) => void) => void;
}
export interface MkSection {
    heading: string;
    body: string;
}
const HEADING = /^#{1,2} \S/;
export function splitSections(text: string): MkSection[] {
    const sections: MkSection[] = [];
    let heading = "";
    let lines: string[] = [];
    const close = (): void => {
        const body = lines.join("\n").trim();
        if (heading || body)
            sections.push({ heading, body });
    };
    for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
        if (HEADING.test(line)) {
            close();
            heading = line.trim();
            lines = [];
        }
        else {
            lines.push(line);
        }
    }
    close();
    return sections;
}
export function joinSections(sections: readonly MkSection[]): string {
    return sections
        .map((section) => [section.heading, section.body].filter(Boolean).join("\n\n"))
        .filter(Boolean)
        .join("\n\n");
}
export function headingWords(heading: string): string {
    return heading.replace(/^#+\s*/, "").trim();
}
