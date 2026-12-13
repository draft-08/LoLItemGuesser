import type { RawItem, Item, Difficulty } from "./types";

// "11" is the map ID of Summoner's Rift in Riot's data
const SUMMONERS_RIFT = "11";

// Riot's data marks these as Summoner's Rift items, but they are not
const EXCLUDED_ITEMS = new Set([
    "Guardian's Horn",
    "Guardian's Orb",
    "Guardian's Blade",
    "Guardian's Hammer",
    "The Golden Spatula",
]);

// Boots that Riot forgot to tag as "Boots"
const UNTAGGED_BOOTS = new Set(["Gunmetal Greaves"]);

function fixTags(raw: RawItem): string[] {
    if (UNTAGGED_BOOTS.has(raw.name) && !raw.tags.includes("Boots")) {
        return [...raw.tags, "Boots"];
    }
    return raw.tags;
}

// Starter items: bought at the start of the game, not part of the build tree.
// "Runic Compass" and "Bounty of Worlds" are the quest upgrades of World Atlas.
export const STARTER_ITEMS = new Set([
    "Doran's Blade",
    "Doran's Ring",
    "Doran's Shield",
    "Doran's Bow",
    "Doran's Helm",
    "Cull",
    "Dark Seal",
    "Scorchclaw Pup",
    "Gustwalker Hatchling",
    "Mosstomper Seedling",
    "Refillable Potion",
    "World Atlas",
    "Runic Compass",
    "Bounty of Worlds",
]);

// Starter items that are allowed in normal difficulty even though they
// have no recipe (the rest of the starters only appear in hard)
const NORMAL_EXTRA_ITEMS = new Set([
    "Doran's Blade",
    "Doran's Ring",
    "Doran's Shield",
    "Doran's Bow",
    "Doran's Helm",
    "Cull",
    "Dark Seal",
    "World Atlas",
    "Runic Compass",
    "Bounty of Worlds",
]);

// Extra search keywords, for nicknames that are missing in Riot's data.
// The key must match the item name exactly.
const EXTRA_KEYWORDS: Record<string, string[]> = {
    "Infinity Edge": ["ie"],
    "Guardian Angel": ["ga"],
    "Rabadon's Deathcap": ["hat"],
    "Trinity Force": ["triforce", "tf"],
};

// Lowercase and no symbols, so "dorans" finds "Doran's" and "bf" finds "B. F. Sword"
export function normalize(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Nicknames of an item: Riot's own plus our manual ones
export function getKeywords(item: Item): string[] {
    const fromRiot = (item.colloq ?? "").split(";");
    const extra = EXTRA_KEYWORDS[item.name] ?? [];
    return [...fromRiot, ...extra].map(normalize).filter((k) => k !== "");
}

export function getSummonersRiftItems(data: Record<string, RawItem>): Item[] {
    // Turn { "3078": {...}, "3031": {...} } into [{ id: "3078", ... }, ...]
    const items: Item[] = Object.entries(data).map(([id, raw]) => ({
        id,
        ...raw,
        tags: fixTags(raw),
    }));

    const valid = items.filter(isValidItem);

    // Some items share the same name; keep only the first one
    const seenNames = new Set<string>();
    return valid.filter((item) => {
        if (seenNames.has(item.name)) return false;
        seenNames.add(item.name);
        return true;
    });
}

function isValidItem(item: Item): boolean {
    // Evolved items (e.g. Muramana) are not sold in the shop,
    // they are obtained by transforming another item
    const isEvolution = item.specialRecipe !== undefined;
    const canBeObtained =
        isEvolution || (item.gold.purchasable && item.inStore !== false);

    // Items with no recipe must be a component of another item (e.g. Long Sword)
    // or a known starter. Anything else is not part of the Summoner's Rift shop.
    const isComponent = (item.into?.length ?? 0) > 0;
    const belongsToShop =
        hasRecipe(item) || isComponent || STARTER_ITEMS.has(item.name);

    return (
        item.maps[SUMMONERS_RIFT] === true &&
        canBeObtained &&
        belongsToShop &&
        !EXCLUDED_ITEMS.has(item.name) &&
        !item.hideFromAll &&
        !item.consumed &&
        !item.requiredChampion &&
        !item.requiredAlly &&
        item.gold.total > 0
    );
}

// Returns the items that can appear in the game for a given difficulty
export function getItemPool(allItems: Item[], difficulty: Difficulty): Item[] {
    if (difficulty === "hard") return allItems;

    const byId = new Map(allItems.map((item) => [item.id, item]));
    return allItems.filter(
        (item) =>
            NORMAL_EXTRA_ITEMS.has(item.name) ||
            isBoots(item) ||
            (hasRecipe(item) && isFinalItem(item, byId))
    );
}

// All boots are allowed in normal difficulty, including tier 1
function isBoots(item: Item): boolean {
    return item.tags.includes("Boots");
}

// An item is built from other items, or is an evolution of another item
function hasRecipe(item: Item): boolean {
    return (item.from?.length ?? 0) > 0 || item.specialRecipe !== undefined;
}

// "Final" = not a component of anything else, except evolutions
// (e.g. tier 2 boots -> tier 3 boots, Manamune -> Muramana), which count too
function isFinalItem(item: Item, byId: Map<string, Item>): boolean {
    // Only look at upgrade targets that exist in our Summoner's Rift list
    const targets = (item.into ?? []).filter((id) => byId.has(id));
    if (targets.length === 0) return true;

    return targets.every((id) => {
        const target = byId.get(id);
        if (target === undefined) return false;

        // Evolutions (e.g. Muramana) point to their base item with specialRecipe
        if (target.specialRecipe === Number(item.id)) return true;

        // Upgrades (e.g. tier 2 -> tier 3 boots) are built from this item alone
        return target.from?.length === 1 && target.from[0] === item.id;
    });
}