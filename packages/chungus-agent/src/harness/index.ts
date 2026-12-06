import { OwnerError } from "../store.js";
import { anthropicHarness } from "./anthropic.js";
import { claudeCodeHarness } from "./claudeCode.js";
import { gptHarness } from "./gpt.js";
import type { Harness } from "./harness.js";
import { localHarness } from "./local.js";
const HARNESSES: readonly Harness[] = [claudeCodeHarness, anthropicHarness, localHarness, gptHarness];
export const DEFAULT_HARNESS = claudeCodeHarness.name;
export function harnessNamed(name: string): Harness {
    const harness = HARNESSES.find((each) => each.name === name.trim().toLowerCase());
    if (harness)
        return harness;
    throw new OwnerError(`There is no harness named "${name}". This version has: ${HARNESSES.map((each) => each.name).join(", ")}.`);
}
