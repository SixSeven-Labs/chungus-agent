import { registerCollectibles } from "./catalog.js";
import type { UndergroundContent } from "./questCheck.js";
import type { UndergroundPart } from "./quests.js";
import { UNDERCITY } from "./undercity.js";
import { AGARTHA } from "./agartha.js";
import { CONVERGENCE } from "./convergence.js";
const PARTS: readonly UndergroundPart[] = [UNDERCITY, AGARTHA, CONVERGENCE];
export const UNDERGROUND_CONTENT: UndergroundContent = {
    cities: PARTS.flatMap((part) => (part.city ? [part.city] : [])),
    characters: PARTS.flatMap((part) => part.characters),
    quests: PARTS.flatMap((part) => part.quests),
    items: PARTS.flatMap((part) => part.items),
};
registerCollectibles(UNDERGROUND_CONTENT.items.map((item) => ({ id: item.id, name: item.name, kind: "collectible" as const })));
