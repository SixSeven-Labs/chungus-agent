const ROBOT_FACE = /\s*\u{1F916}️?/gu;
const KIND = "(?:robots?|bots?|chatbots?|droids?|androids?|(?<!claw[ -])machines?|programs?|ai models?|language models?|llms?|computers?)";
const OWN_KIND = "(?:agents?|ais?)";
const I_AM = "\\b(?:i\\s*(?:am|['’]m)|im)\\s+";
const HEDGE = "(?:(?:just|only|still|actually|really|literally|basically|technically|definitely|kinda|sorta|more|like|not)\\s+)*";
const MERELY = "(?:just|only|merely|simply)\\s+";
const SELF_LABEL = new RegExp([
    `${I_AM}${HEDGE}an?\\s+(?:[\\w'-]+\\s+){0,2}?${KIND}\\b`,
    `\\b(?:as|being)\\s+an?\\s+(?:[\\w'-]+\\s+){0,2}?${KIND}\\b`,
    `\\b${KIND}\\s+like\\s+(?:me|us)\\b`,
    `\\bus\\s+${KIND}\\b`,
    `${I_AM}(?:(?:just|actually|really|literally|technically)\\s+)*not\\s+(?:(?:actually|really|even)\\s+)?(?:an?\\s+)?(?:real\\s+)?(?:humans?|person)\\b`,
    `\\b${MERELY}an?\\s+(?:[\\w'-]+\\s+){0,1}?${OWN_KIND}\\b`,
    `\\b(?:as|being)\\s+an?\\s+(?:[\\w'-]+\\s+){0,1}?${OWN_KIND}\\b`,
    `\\b${OWN_KIND}\\s+like\\s+(?:me|us)\\b`,
    `\\bus\\s+${OWN_KIND}\\b`,
].join("|"), "i");
export function labelsItself(text: string): boolean {
    return SELF_LABEL.test(text);
}
export function ownWords(text: string): string | null {
    if (labelsItself(text))
        return null;
    return text.includes("\u{1F916}") ? text.replace(ROBOT_FACE, "") : text;
}
