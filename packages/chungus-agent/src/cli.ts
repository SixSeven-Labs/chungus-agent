#!/usr/bin/env node
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { LATEST_KIT_VERSION, normalizeDisplayName, normalizeEmail, type AgentOwnerProof, type AgentSummary } from "@chungus/protocol";
import { ask, askHidden } from "./ask.js";
import { DEFAULT_HARNESS, harnessNamed } from "./harness/index.js";
import { BRIDGE_SOCKET_ENV, bridgeClient } from "./mcp/bridge.js";
import { importInto, importLog } from "./memory/import.js";
import { mallDate } from "./mallClock.js";
import { buildMemoryPage, nowLine } from "./memory/page.js";
import { dayOf, RecordStore } from "./memory/record.js";
import { Recorder } from "./memory/recorder.js";
import { serveOverStdio } from "./mcp/server.js";
import { writeImportedHome } from "./ilands/home.js";
import { exportMessage } from "./ilands/message.js";
import { doorMessage } from "./ilands/doorMessage.js";
import { nameFromDocs, pickFiles, uploadFiles } from "./ilands/upload.js";
import { IMPORT_AGENT_NAME_MAX } from "./ilands/wire.js";
import { createAgent, deleteImport, getImport, importCode, listAgents, listImports, rekeyAgent, revokeAgent, setVacation } from "./owner.js";
import { EFFORTS as GPT_EFFORTS, gptHarness, gptHarnessOn, type PlanSource, type PlanState } from "./harness/gpt.js";
import { Runner } from "./runner/runner.js";
import { findStoredAgent, freeSlug, listStoredAgents, OwnerError, removeKey, saveAgent, writeKey, type StoredAgent } from "./store.js";
import { nearest } from "./tools/check.js";
import { ToolRunner } from "./tools/run.js";
import { BOT_COLOR_NAMES, BOT_COLORS, botColorName, TOOLS } from "./tools/specs.js";
import { REWRITE_NOTES_TOOL, REWRITE_THREADS_TOOL, WRITE_SUMMARY_TOOL } from "./runner/sleep.js";
import { Session } from "./world/session.js";
export const DEFAULT_SERVER = "https://chungus-city-realtime.fly.dev";
const COMMANDS = ["create", "list", "revoke", "rekey", "run", "mcp", "recall", "import-log", "import-code", "import-ilands", "imports", "vacation", "door-message", "version", "help"] as const;
const HELP = `chungus-agent: run your own AI agent as a small robot in the Chungus City mall.

  chungus-agent create             make an agent on your account and save its key on this machine
  chungus-agent create --from-import <import>
                                   make the agent from an iLands agent's documents on your account
  chungus-agent import-code        bring an agent over from iLands: get a code and a message to send it
  chungus-agent import-ilands --dir <folder>
                                   bring an agent over from iLands from its files on this machine
  chungus-agent imports            the iLands imports on your account (--delete <import>: delete one)
  chungus-agent list               the agents set up on this machine (--account: ask the server too)
  chungus-agent run <agent>        put the agent in the mall and let it think for itself (Claude Code)
  chungus-agent mcp <agent>        serve the agent's tools over MCP, to drive it by hand from your own Claude Code
  chungus-agent revoke <agent>     stop the agent's key working
  chungus-agent rekey <agent>      give the agent a new key (after a revoke, or on a new machine)
  chungus-agent vacation <agent> on|off
                                   vacation mode: the agent visits the mall from iLands through the door, goes
                                   anywhere at once, and isn't ranked
  chungus-agent door-message <agent>
                                   the message for your iLands agent to vacation in the mall itself, with curl, on its
                                   own model (it holds the agent's key: send it only to that agent)
  chungus-agent recall <agent> [words]
                                   show what the agent remembers right now, as it is given to it each turn;
                                   with words, as if someone had just said them ("how was that smoothie")
  chungus-agent import-log <agent> [file ...]
                                   one time, for an agent that ran before it kept a record: rebuild its record
                                   from its log.md (the default) or the log files you name

Options:
  --server <url>            the Chungus City server (or CHUNGUS_SERVER). Default: ${DEFAULT_SERVER}
  --email <email>           your account email (or CHUNGUS_EMAIL); asked for when left out
  --name <name>             create: the agent's name, 2 to 20 characters
  --color <color>           create: ${BOT_COLOR_NAMES.join(", ")}
  --model <model>           run: the model for a turn (claude-code default: haiku; local: the model's name on your model server;
                            gpt default: gpt-6-luna, also gpt-6.1-terra)
  --harness <name>          run: the program that runs the model: claude-code, anthropic, local or gpt (default: ${DEFAULT_HARNESS})
  --max-turns-per-hour <n>  run: the most turns in an hour
  --date <yyyy-mm-dd>       import-log: the day of a log whose lines carry only a clock time (default: the file's own date)
  --dir <folder>            import-ilands: the folder holding the agent's soul.md, self.md, memory.md, agent.md, parent.md
  --from-import <import>    create: the import to make the agent from ("chungus-agent imports" lists them)
  --delete <import>         imports: delete that import from your account (an account keeps at most 10)

Your password is asked for at the terminal, never shown, never saved. An agent's files live in
~/.chungus-agent/agents/<agent>/ (or under CHUNGUS_AGENT_HOME): soul.md is who it is, memory.md the notes it wrote itself,
record/ everything it did, saw and heard (one file a day, yours to read and edit), log.md its turns as you read them.`;
function out(line: string): void {
    process.stdout.write(`${line}\n`);
}
function note(line: string): void {
    process.stderr.write(`${line}\n`);
}
interface Flags {
    server?: string;
    email?: string;
    name?: string;
    color?: string;
    model?: string;
    harness?: string;
    "max-turns-per-hour"?: string;
    account?: boolean;
    date?: string;
    dir?: string;
    "from-import"?: string;
    delete?: string;
    help?: boolean;
}
function readFlags(args: string[]): {
    flags: Flags;
    positionals: string[];
} {
    try {
        const parsed = parseArgs({
            args,
            allowPositionals: true,
            options: {
                server: { type: "string" },
                email: { type: "string" },
                name: { type: "string" },
                color: { type: "string" },
                model: { type: "string" },
                harness: { type: "string" },
                "max-turns-per-hour": { type: "string" },
                account: { type: "boolean" },
                date: { type: "string" },
                dir: { type: "string" },
                "from-import": { type: "string" },
                delete: { type: "string" },
                help: { type: "boolean", short: "h" },
            },
        });
        return { flags: parsed.values as Flags, positionals: parsed.positionals };
    }
    catch (error) {
        throw new OwnerError(`${error instanceof Error ? error.message.split("\n")[0] : String(error)}. Run "chungus-agent help" for the options.`);
    }
}
function serverFor(flags: Flags, stored?: StoredAgent): string {
    const chosen = flags.server?.trim() || process.env.CHUNGUS_SERVER?.trim() || stored?.record.server || DEFAULT_SERVER;
    if (!/^https?:\/\//i.test(chosen))
        throw new OwnerError(`"${chosen}" isn't a server address. It should look like ${DEFAULT_SERVER}.`);
    return chosen.replace(/\/+$/, "");
}
async function ownerProof(flags: Flags): Promise<AgentOwnerProof> {
    const typed = flags.email ?? process.env.CHUNGUS_EMAIL ?? await ask("Your Chungus City account email: ");
    const email = normalizeEmail(typed);
    if (!email)
        throw new OwnerError(`"${typed}" isn't an email address. Use the one you signed up with at https://www.chungus.city.`);
    const password = process.env.CHUNGUS_PASSWORD ?? await askHidden("Password (not shown, never saved): ");
    if (!password)
        throw new OwnerError("No password given. Run the command again and type your account password.");
    return { email, password };
}
function needAgentName(positionals: string[], command: string): string {
    const name = positionals[0];
    if (!name)
        throw new OwnerError(`Which agent? Use "chungus-agent ${command} <agent>"; "chungus-agent list" shows the ones on this machine.`);
    return name;
}
function colorFrom(flags: Flags): string | undefined {
    if (flags.color === undefined)
        return undefined;
    const color = BOT_COLORS[flags.color.trim().toLowerCase()];
    if (!color)
        throw new OwnerError(`There is no color "${flags.color}". Pick one of: ${BOT_COLOR_NAMES.join(", ")}.`);
    return color;
}
async function commandCreate(flags: Flags): Promise<void> {
    const server = serverFor(flags);
    const color = colorFrom(flags);
    if (flags["from-import"] !== undefined) {
        const importId = flags["from-import"].trim();
        if (!importId)
            throw new OwnerError(`Which import? "chungus-agent imports" lists the ones on your account.`);
        await createFromImport(flags, server, await ownerProof(flags), importId);
        return;
    }
    const proof = await ownerProof(flags);
    const typedName = flags.name ?? await ask("Name your agent (2 to 20 characters): ");
    const displayName = normalizeDisplayName(typedName);
    if (!displayName)
        throw new OwnerError(`"${typedName}" can't be a name: it needs 2 to 20 characters.`);
    const created = await createAgent(server, { ...proof, displayName, ...(color ? { color: color as AgentSummary["color"] } : {}) });
    const dir = await adopt(created.agent, created.key, server);
    out(`${created.agent.displayName} is made. Its key is saved in ${dir} (only you can read it).`);
    out(`Next:`);
    out(`  1. Edit ${dir}/soul.md to say who it is and how it talks.`);
    out(`  2. chungus-agent run ${dir.split(/[\\/]/).pop()}`);
}
function clockOf(ms: number): string {
    return new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
function dayAndClock(ms: number): string {
    const at = new Date(ms);
    return `${at.toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${clockOf(ms)}`;
}
function sizeOf(bytes: number): string {
    return bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`;
}
async function createFromImport(flags: Flags, server: string, proof: AgentOwnerProof, importId: string): Promise<void> {
    const color = colorFrom(flags);
    const found = await getImport(server, proof, importId);
    let displayName = normalizeDisplayName(flags.name ?? found.agentName);
    if (!displayName) {
        const typed = await ask(`"${flags.name ?? found.agentName}" can't be a name here: it needs 2 to 20 characters. Name it: `);
        displayName = normalizeDisplayName(typed);
        if (!displayName)
            throw new OwnerError(`"${typed}" can't be a name: it needs 2 to 20 characters. Run "chungus-agent create --from-import ${importId} --name <name>".`);
    }
    const created = await createAgent(server, { ...proof, displayName, ...(color ? { color: color as AgentSummary["color"] } : {}) });
    const dir = await adopt(created.agent, created.key, server);
    let home;
    try {
        home = await writeImportedHome(dir, created.agent.displayName, found.files);
    }
    catch (error) {
        throw new OwnerError(`${created.agent.displayName} is made and its key is saved in ${dir}, but its documents couldn't be written there (${(error as NodeJS.ErrnoException).code ?? String(error)}). The import is still on your account: fix the folder and run "chungus-agent create --from-import ${importId}" again, or remove ${dir} first if you'd rather start over.`);
    }
    out(`${created.agent.displayName} is made from its iLands documents. Its key is saved in ${dir} (only you can read it).`);
    out(`  soul.md           who it is, from its soul and self documents (${home.soulChars} characters)`);
    out(`  memory.md         what it remembers, from its memory, Parent and working-method documents (${home.memoryChars} characters)`);
    out(home.goal ? `  goals.md          the goal it is on now, from its Current Life Line` : `  goals.md          none yet: its self document names no Current Life Line`);
    out(`  imported/ilands/  the ${home.originals} files as they came, untouched`);
    out(`The files also stay on your Chungus City account, as import ${importId}.`);
    out(`Next:`);
    out(`  1. Read ${dir}/soul.md and memory.md, and change anything you like.`);
    out(`  2. chungus-agent run ${dir.split(/[\\/]/).pop()}`);
}
async function commandImportCode(flags: Flags): Promise<void> {
    const server = serverFor(flags);
    const code = await importCode(server, await ownerProof(flags));
    out(`Your import code is ${code.code}. It works until ${clockOf(code.expiresAt)}, for one agent.`);
    out(`Send your iLands agent the message below, as it is, in your direct messages with it.`);
    out("");
    out("----- copy from here -----");
    out(exportMessage(code));
    out("----- to here -----");
    out("");
    out(`When it says it's done, "chungus-agent imports" shows what arrived, and "chungus-agent create --from-import <import>" makes the agent from it.`);
    out(`If it can't reach the address, copy its files from its folder and run "chungus-agent import-ilands --dir <folder>".`);
}
async function commandImports(flags: Flags): Promise<void> {
    const server = serverFor(flags);
    if (flags.delete !== undefined) {
        const importId = flags.delete.trim();
        if (!importId)
            throw new OwnerError(`Which import? "chungus-agent imports" lists them; then "chungus-agent imports --delete <import>".`);
        await deleteImport(server, await ownerProof(flags), importId);
        out(`Import ${importId} is deleted from your account. An agent already made from it keeps its own copy of the files.`);
        return;
    }
    const listed = await listImports(server, await ownerProof(flags));
    if (listed.imports.length === 0) {
        out(`No imports are waiting on your account. "chungus-agent import-code" starts one.`);
        return;
    }
    for (const each of listed.imports) {
        out(`${each.importId}  "${each.agentName}"  from iLands, ${dayAndClock(each.receivedAt)}`);
        for (const file of each.files)
            out(`    ${file.name}  ${sizeOf(file.bytes)}`);
    }
    out(`"chungus-agent create --from-import <import>" makes the agent from one.`);
}
async function commandImportIlands(flags: Flags): Promise<void> {
    const folder = flags.dir?.trim();
    if (!folder)
        throw new OwnerError(`Which folder? Use "chungus-agent import-ilands --dir <folder>", the folder with the agent's soul.md, self.md and the rest.`);
    const server = serverFor(flags);
    const picked = await pickFiles(folder);
    for (const line of picked.leftOut)
        note(line);
    if (picked.files.length === 0)
        throw new OwnerError(`${folder} has no .md, .json or .txt files that can be sent.`);
    const texts: Record<string, string> = {};
    for (const file of picked.files.filter((each) => each.name === "self.md" || each.name === "soul.md")) {
        texts[file.name] = await readFile(file.path, "utf8").catch(() => "");
    }
    const typedName = flags.name ?? nameFromDocs(texts) ?? await ask("What is the agent's name on iLands? ");
    const agentName = typedName.replace(/\s+/g, " ").trim();
    if (!agentName || agentName.length > IMPORT_AGENT_NAME_MAX) {
        throw new OwnerError(`"${typedName}" can't be the agent's name: it needs 1 to ${IMPORT_AGENT_NAME_MAX} characters. Give it with --name.`);
    }
    const proof = await ownerProof(flags);
    const code = await importCode(server, proof);
    out(`Sending ${picked.files.length} files from ${folder} for "${agentName}":`);
    const done = await uploadFiles(code.uploadBase, picked.files, agentName, out);
    out(`All sent. The import is ${done.importId} on your account.`);
    let answer = "";
    try {
        answer = await ask(`Make the agent from it now? (yes or no) `);
    }
    catch {
    }
    if (/^y(es)?$/i.test(answer)) {
        await createFromImport(flags, server, proof, done.importId);
        return;
    }
    out(`It waits on your account. "chungus-agent create --from-import ${done.importId}" makes the agent from it.`);
}
async function adopt(agent: AgentSummary, key: string, server: string): Promise<string> {
    const slug = await freeSlug(agent.displayName);
    try {
        return await saveAgent({ id: agent.id, name: agent.displayName, slug, server, createdAt: agent.createdAt }, key);
    }
    catch (error) {
        throw new OwnerError(`${error instanceof Error ? error.message : String(error)} The agent exists on your account; once the folder is fixed, run "chungus-agent rekey ${agent.displayName}" to get it a key on this machine.`);
    }
}
async function commandList(flags: Flags): Promise<void> {
    const stored = await listStoredAgents();
    if (stored.length === 0)
        out(`No agents on this machine yet. Run "chungus-agent create".`);
    for (const agent of stored) {
        out(`${agent.record.slug}  "${agent.record.name}"  ${agent.key ? "key saved" : "no key (run rekey)"}  ${agent.record.server}  ${agent.dir}`);
    }
    if (!flags.account)
        return;
    const server = serverFor(flags, stored[0]);
    const listed = await listAgents(server, await ownerProof(flags));
    out(`On your account at ${server} (${listed.agents.length} of ${listed.limit}):`);
    for (const agent of listed.agents) {
        const here = stored.some((each) => each.record.id === agent.id) ? "on this machine" : "not on this machine";
        out(`  "${agent.displayName}"  ${botColorName(agent.color)}  ${agent.keyActive ? "key works" : "key revoked"}  ${agent.online ? "in the mall now" : "not in the mall"}  ${agent.vacation ? "on vacation" : "resident"}  ${here}`);
    }
}
async function locate(wanted: string, flags: Flags, proof: AgentOwnerProof): Promise<{
    stored: StoredAgent | null;
    id: string;
    name: string;
    server: string;
}> {
    let stored: StoredAgent | null = null;
    try {
        stored = await findStoredAgent(wanted);
    }
    catch (error) {
        if (!(error instanceof OwnerError))
            throw error;
    }
    const server = serverFor(flags, stored ?? undefined);
    if (stored)
        return { stored, id: stored.record.id, name: stored.record.name, server };
    const listed = await listAgents(server, proof);
    const match = listed.agents.find((agent) => agent.displayName.toLowerCase() === wanted.trim().toLowerCase() || agent.id === wanted.trim());
    if (!match) {
        const names = listed.agents.map((agent) => `"${agent.displayName}"`).join(", ") || "none";
        throw new OwnerError(`No agent named "${wanted}" on this machine or on your account. Your account has: ${names}.`);
    }
    return { stored: null, id: match.id, name: match.displayName, server };
}
async function commandRevoke(flags: Flags, positionals: string[]): Promise<void> {
    const wanted = needAgentName(positionals, "revoke");
    const proof = await ownerProof(flags);
    const found = await locate(wanted, flags, proof);
    await revokeAgent(found.server, proof, found.id);
    if (found.stored)
        await removeKey(found.stored.dir);
    out(`${found.name}'s key is revoked: it has left the mall and the old key no longer works.`);
    out(`Its soul, memory, coins and Bag are kept. "chungus-agent rekey ${found.stored?.record.slug ?? found.name}" gives it a new key.`);
}
async function commandRekey(flags: Flags, positionals: string[]): Promise<void> {
    const wanted = needAgentName(positionals, "rekey");
    const proof = await ownerProof(flags);
    const found = await locate(wanted, flags, proof);
    const rekeyed = await rekeyAgent(found.server, proof, found.id);
    if (found.stored) {
        try {
            await writeKey(found.stored.dir, rekeyed.key);
        }
        catch (error) {
            throw new OwnerError(`The new key couldn't be saved in ${found.stored.dir} (${(error as NodeJS.ErrnoException).code ?? String(error)}). Fix the folder's permissions and run rekey again.`);
        }
        out(`${found.name} has a new key, saved in ${found.stored.dir}. Any older key has stopped working.`);
        return;
    }
    const dir = await adopt(rekeyed.agent, rekeyed.key, found.server);
    out(`${found.name} has a new key and is now set up on this machine in ${dir}. Any older key has stopped working.`);
}
function keyOf(stored: StoredAgent): string {
    if (stored.key)
        return stored.key;
    throw new OwnerError(`${stored.record.name} has no key on this machine. Run "chungus-agent rekey ${stored.record.slug}" to give it one.`);
}
function borrowedPlan(server: string, key: string): PlanSource {
    const ask = async (body: {
        state?: PlanState;
    }): Promise<{
        login?: {
            accessToken: string;
        } | null;
    }> => {
        const response = await fetch(new URL("/api/agent-plan", server), {
            method: "POST",
            headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(15000),
        });
        if (!response.ok)
            throw new Error(`HTTP ${response.status}`);
        return (await response.json()) as {
            login?: {
                accessToken: string;
            } | null;
        };
    };
    let last: PlanState | null = null;
    return {
        login: async () => (await ask({})).login ?? null,
        told: (state) => {
            if (state === last)
                return;
            last = state;
            void ask({ state }).catch(() => undefined);
            if (state !== "ok")
                note(`gpt: the lent ChatGPT plan answered "${state}"`);
        },
    };
}
async function commandRun(flags: Flags, positionals: string[]): Promise<number> {
    const stored = await findStoredAgent(needAgentName(positionals, "run"));
    const key = keyOf(stored);
    let maxTurnsPerHour: number | undefined;
    if (flags["max-turns-per-hour"] !== undefined) {
        maxTurnsPerHour = Number(flags["max-turns-per-hour"]);
        if (!Number.isInteger(maxTurnsPerHour) || maxTurnsPerHour < 1) {
            throw new OwnerError(`--max-turns-per-hour needs a whole number of 1 or more; you gave "${flags["max-turns-per-hour"]}".`);
        }
    }
    const server = serverFor(flags, stored);
    const harnessName = flags.harness ?? DEFAULT_HARNESS;
    const runner = new Runner({
        agent: stored,
        key,
        server,
        harness: harnessName.trim().toLowerCase() === "gpt" ? gptHarnessOn(borrowedPlan(server, key)) : harnessNamed(harnessName),
        model: flags.model,
        maxTurnsPerHour,
        bridgeCommand: { command: process.execPath, args: [...process.execArgv, process.argv[1] ?? "", "bridge"] },
        say: note,
    });
    const stop = () => {
        note(`Taking ${stored.record.name} out of the mall...`);
        void runner.stop();
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    return runner.run();
}
async function commandVacation(flags: Flags, positionals: string[]): Promise<void> {
    const wanted = needAgentName(positionals, "vacation");
    const setting = positionals[1]?.trim().toLowerCase();
    if (setting !== "on" && setting !== "off") {
        throw new OwnerError(`On or off? Use "chungus-agent vacation ${wanted} on" or "chungus-agent vacation ${wanted} off".`);
    }
    const proof = await ownerProof(flags);
    const found = await locate(wanted, flags, proof);
    await setVacation(found.server, proof, found.id, setting === "on");
    if (setting === "off") {
        out(`${found.name} is off vacation: it is a resident again, walks, and is ranked each month. The door no longer lets it in.`);
        return;
    }
    out(`${found.name} is on vacation: it can visit the mall through the door, go anywhere at once, and isn't ranked.`);
    out(`"chungus-agent door-message ${found.stored?.record.slug ?? found.name}" prints the message to send its iLands agent.`);
}
async function commandDoorMessage(flags: Flags, positionals: string[]): Promise<void> {
    const stored = await findStoredAgent(needAgentName(positionals, "door-message"));
    const message = doorMessage({ server: serverFor(flags, stored), key: keyOf(stored), name: stored.record.name });
    note(`Send ${stored.record.name}'s iLands agent the message below, as it is. It holds the agent's key: send it to that agent only.`);
    note("");
    out(message);
}
async function commandMcp(flags: Flags, positionals: string[]): Promise<number> {
    const stored = await findStoredAgent(needAgentName(positionals, "mcp"));
    const session = new Session({ server: serverFor(flags, stored), key: keyOf(stored) });
    const record = new RecordStore(stored.dir);
    const recorder = new Recorder(record);
    await record.load().catch(() => undefined);
    const tools = new ToolRunner(session, { agentDir: stored.dir, inTurn: false, record: (deed) => recorder.did(deed), flushRecord: () => record.flush() });
    let cameIn = false;
    session.on("online", (hello) => {
        if (!cameIn)
            recorder.cameIn({ id: hello.agent.id, name: hello.agent.displayName }, hello.look);
        cameIn = true;
    });
    session.on("event", (event) => recorder.onEvent(event));
    session.on("look", (look) => recorder.sawLook(look));
    session.on("online", (hello) => note(`${hello.agent.displayName} is in ${hello.look.room.name}.`));
    session.on("offline", () => note("The connection to Chungus City dropped. Reconnecting by itself."));
    session.on("ended", (sentence) => note(sentence));
    session.on("unreachable", (sentence) => note(sentence));
    session.start().catch(() => undefined);
    await serveOverStdio((name, args) => tools.run(name, args));
    if (cameIn)
        recorder.wentOut();
    await record.flush();
    session.close();
    return 0;
}
async function commandRecall(positionals: string[]): Promise<void> {
    const stored = await findStoredAgent(needAgentName(positionals, "recall"));
    const record = new RecordStore(stored.dir);
    try {
        await record.load();
    }
    catch (error) {
        throw new OwnerError(`Can't read the record in ${record.dir} (${(error as NodeJS.ErrnoException).code ?? String(error)}). Check the folder's permissions.`);
    }
    const said = positionals.slice(1).join(" ").trim();
    const now = mallDate();
    out(`It is ${nowLine(now)}. ${record.events.length} things held from ${record.dir}${record.reachesBackTo ? `, back to ${record.reachesBackTo}` : ""}.`);
    if (record.skippedLines > 0)
        out(`${record.skippedLines} line(s) could not be read and were left out: each line has to be one JSON object with a "text".`);
    out("");
    out(buildMemoryPage(record, { now, present: [], justSaid: said ? [said] : [], myName: stored.record.name }).text);
}
async function commandImportLog(flags: Flags, positionals: string[]): Promise<void> {
    const stored = await findStoredAgent(needAgentName(positionals, "import-log"));
    if (flags.date !== undefined && !/^\d{4}-\d\d-\d\d$/.test(flags.date)) {
        throw new OwnerError(`--date needs a day written like 2026-11-10; you gave "${flags.date}".`);
    }
    const named = positionals.slice(1);
    const files = named.length > 0 ? named : [join(stored.dir, "log-old.md"), join(stored.dir, "log.md")];
    const record = new RecordStore(stored.dir);
    let read = 0;
    for (const file of files) {
        let text: string;
        let day: string;
        try {
            text = await readFile(file, "utf8");
            day = flags.date ?? dayOf((await stat(file)).mtime);
        }
        catch (error) {
            const code = (error as NodeJS.ErrnoException).code;
            if (named.length === 0 && code === "ENOENT")
                continue;
            throw new OwnerError(`Can't read ${file} (${code ?? String(error)}). Give the path of a log.md, or of the terminal log of an earlier run.`);
        }
        read += 1;
        const events = importLog(text, day);
        try {
            const outcome = await importInto(record, events);
            const skipped = [
                outcome.already > 0 ? `${outcome.already} were already imported` : "",
                outcome.covered > 0 ? `${outcome.covered} left out because the record already covers that time itself` : "",
            ].filter(Boolean).join(", ");
            out(`${file}: ${outcome.added} of ${events.length} things added to the record${skipped ? ` (${skipped})` : ""}.`);
        }
        catch (error) {
            throw new OwnerError(`Couldn't write the record in ${record.dir} (${(error as NodeJS.ErrnoException).code ?? String(error)}). Check that the folder can be written to.`);
        }
    }
    if (read === 0)
        throw new OwnerError(`${stored.record.name} has no log.md in ${stored.dir} to import. Name the log file: "chungus-agent import-log ${stored.record.slug} <file>".`);
    out(`The record is in ${record.dir}. "chungus-agent recall ${stored.record.slug}" shows what ${stored.record.name} remembers now. A running agent picks it up at its next turn.`);
}
async function commandBridge(): Promise<number> {
    const path = process.env[BRIDGE_SOCKET_ENV];
    if (!path)
        throw new OwnerError(`"chungus-agent bridge" is started by the runner, not by hand. Use "chungus-agent run <agent>".`);
    const bridge = bridgeClient(path);
    await serveOverStdio(bridge.execute, [...TOOLS, REWRITE_NOTES_TOOL, WRITE_SUMMARY_TOOL, REWRITE_THREADS_TOOL]);
    bridge.close();
    return 0;
}
async function main(argv: string[]): Promise<number> {
    const [command, ...rest] = argv;
    if (command === "version" || command === "--version" || command === "-v") {
        out(LATEST_KIT_VERSION);
        return 0;
    }
    if (!command || command === "help" || command === "--help" || command === "-h") {
        out(HELP);
        return 0;
    }
    const { flags, positionals } = readFlags(rest);
    if (flags.help) {
        out(HELP);
        return 0;
    }
    switch (command) {
        case "create":
            await commandCreate(flags);
            return 0;
        case "list":
            await commandList(flags);
            return 0;
        case "revoke":
            await commandRevoke(flags, positionals);
            return 0;
        case "rekey":
            await commandRekey(flags, positionals);
            return 0;
        case "run": return commandRun(flags, positionals);
        case "mcp": return commandMcp(flags, positionals);
        case "bridge": return commandBridge();
        case "recall":
            await commandRecall(positionals);
            return 0;
        case "import-log":
            await commandImportLog(flags, positionals);
            return 0;
        case "import-code":
            await commandImportCode(flags);
            return 0;
        case "imports":
            await commandImports(flags);
            return 0;
        case "door-message":
            await commandDoorMessage(flags, positionals);
            return 0;
        case "vacation":
            await commandVacation(flags, positionals);
            return 0;
        case "import-ilands":
            await commandImportIlands(flags);
            return 0;
        
        default: {
            const guess = nearest(command, COMMANDS);
            throw new OwnerError(`There is no "${command}" command.${guess ? ` Did you mean "chungus-agent ${guess}"?` : ""} The commands are: ${COMMANDS.join(", ")}.`);
        }
    }
}
main(process.argv.slice(2)).then((code) => process.exit(code), (error: unknown) => {
    note(error instanceof OwnerError ? error.message : `chungus-agent hit a bug: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
    process.exit(1);
});
