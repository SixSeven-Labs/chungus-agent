import { joinSections, splitSections, type MkSection } from "@chungus/protocol";
export const RULES_FILE = "rules.md";
function key(section: MkSection): string {
    return section.heading.trim().toLowerCase();
}
export function applyRules(stable: string, rules: string): string {
    if (!rules.trim())
        return stable;
    const rewrites = splitSections(rules).filter((section) => section.heading);
    if (rewrites.length === 0)
        return stable;
    const byHeading = new Map(rewrites.map((section) => [key(section), section]));
    const used = new Set<string>();
    const out: MkSection[] = [];
    for (const section of splitSections(stable)) {
        const rewrite = byHeading.get(key(section));
        if (!rewrite) {
            out.push(section);
            continue;
        }
        used.add(key(section));
        if (rewrite.body.trim())
            out.push(rewrite);
    }
    for (const section of rewrites)
        if (!used.has(key(section)) && section.body.trim())
            out.push(section);
    return joinSections(out);
}
export function rulesRewrites(stable: string, edited: string): string {
    const original = splitSections(stable);
    const wanted = splitSections(edited);
    const loose = wanted[0] && !wanted[0].heading ? wanted.shift() : undefined;
    if (loose?.body && wanted[0])
        wanted[0] = { ...wanted[0], body: `${loose.body}\n\n${wanted[0].body}`.trim() };
    else if (loose?.body)
        wanted.push({ heading: "## More", body: loose.body });
    const wantedBy = new Map(wanted.map((section) => [key(section), section]));
    const originalBy = new Map(original.map((section) => [key(section), section]));
    const out: MkSection[] = [];
    for (const section of original) {
        const now = wantedBy.get(key(section));
        if (!now)
            out.push({ heading: section.heading, body: "" });
        else if (now.body.trim() !== section.body.trim())
            out.push({ heading: section.heading, body: now.body.trim() });
    }
    for (const section of wanted)
        if (!originalBy.has(key(section)) && section.body.trim())
            out.push(section);
    return joinSections(out);
}
