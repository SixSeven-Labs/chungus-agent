export interface StockNews {
    source: string;
    title: string;
    blurb?: string;
    at?: number;
}
export const STOCK_NEWS_COUNT = 3;
const FRESH_MS = 24 * 3600000;
const LOUD = /\b(stock market|stocks|nasdaq|dow|s&p|wall street|selloff|sell-off|rally|rallies|markets wrap|futures|plunge[sd]?|sinks?|slides?|soars?|tumbles?|crash(es|ed)?|record high)\b/gi;
const MARKET = /\b(shares?|markets?|investors?|traders?|earnings|fed|federal reserve|treasur(y|ies)|yields?|ipo|bitcoin|nvidia|tesla|apple|inflation|rates?|bonds?|oil|tariffs?)\b/gi;
const NOT_NEWS = /\b(transcript|should you|here's why|\d+ (stocks|reasons|things)|my (wife|husband|mom|dad|son|daughter)|i'm \d+|retire|social security)\b/i;
function hits(text: string, words: RegExp): number {
    return text.match(words)?.length ?? 0;
}
export function stockNewsScore(story: StockNews, now: number): number {
    if (NOT_NEWS.test(story.title))
        return 0;
    const age = story.at === undefined ? FRESH_MS / 2 : now - story.at;
    if (age > FRESH_MS)
        return 0;
    const about = 4 * hits(story.title, LOUD) + 2 * hits(story.title, MARKET) + hits(story.blurb ?? "", LOUD) + 0.5 * hits(story.blurb ?? "", MARKET);
    if (about < 2)
        return 0;
    return about + 3 * Math.max(0, 1 - age / FRESH_MS);
}
export function pickStockNews(stories: readonly StockNews[], now: number, count: number = STOCK_NEWS_COUNT): StockNews[] {
    const ranked = stories.map((story) => ({ story, score: stockNewsScore(story, now) })).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score);
    const picked: StockNews[] = [];
    const taken = new Set<string>();
    for (const { story } of ranked) {
        if (picked.length >= count)
            break;
        if (taken.has(story.source) || picked.some((other) => other.title === story.title))
            continue;
        picked.push(story);
        taken.add(story.source);
    }
    for (const { story } of ranked) {
        if (picked.length >= count)
            break;
        if (!picked.includes(story) && !picked.some((other) => other.title === story.title))
            picked.push(story);
    }
    return picked;
}
export function stockNewsLine(story: StockNews): string {
    return `${story.source}: ${story.title}`;
}
export function stockNewsWords(news: readonly StockNews[]): string {
    return news.map((story) => `${story.source}: "${story.title}"${story.blurb ? ` ${story.blurb}` : ""}`).join(" ");
}
export function stockNewsTerminalText(news: readonly StockNews[]): string {
    return news.length ? `TODAY's top stock news, REAL, from the real world: ${news.map((story) => `${story.source}: "${story.title}"`).join("; ")}. The TV in the break room has the details.` : "";
}
