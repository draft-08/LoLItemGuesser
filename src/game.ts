import type {
    Item,
    Difficulty,
    ColumnResult,
    GuessResult,
} from "./types";
import { STARTER_ITEMS } from "./items";

const TIER_LABELS = ["Starter", "Basic", "Epic", "Legendary"];

// ---------- Choosing the secret item ----------

// Same item for everyone on the same day (and difficulty), no server needed
export function getDailySecret(
    pool: Item[],
    difficulty: Difficulty,
    date: string = todayKey()
): Item {
    // Sort so the order doesn't depend on how Riot happens to list the items
    const sorted = [...pool].sort((a, b) => Number(a.id) - Number(b.id));
    const index = hashString(`${date}-${difficulty}`) % sorted.length;
    return sorted[index];
}

export function getRandomSecret(pool: Item[]): Item {
    return pool[Math.floor(Math.random() * pool.length)];
}

// Today's date as "2026-12-13" (UTC, so it changes at the same moment for everyone)
export function todayKey(): string {
    return new Date().toISOString().slice(0, 10);
}

// Turns a text into a (always the same) positive number
function hashString(text: string): number {
    let hash = 0;
    for (const char of text) {
        hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    }
    return hash;
}

// ---------- Comparing a guess with the secret ----------

export function compareItems(guess: Item, secret: Item): GuessResult {
    return {
        item: guess,
        isCorrect: guess.id === secret.id,
        cost: compareNumbers(guess.gold.total, secret.gold.total),
        tier: compareNumbers(
            getTier(guess),
            getTier(secret),
            (tier) => TIER_LABELS[tier]
        ),
        components: compareNumbers(
            getComponentCount(guess),
            getComponentCount(secret)
        ),
        tags: compareLists(guess.tags, secret.tags),
    };
}

// 0 = starter, 1 = basic, 2 = epic, 3 = legendary
function getTier(item: Item): number {
    if (STARTER_ITEMS.has(item.name)) return 0;
    if (item.depth !== undefined) return Math.min(item.depth, 3);
    // No depth: evolutions (e.g. Muramana) are legendary, the rest are basic
    return item.specialRecipe !== undefined ? 3 : 1;
}

function compareNumbers(
    guess: number,
    secret: number,
    format: (n: number) => string = String
): ColumnResult {
    if (guess === secret) {
        return { status: "correct", value: format(guess) };
    }
    return {
        status: "wrong",
        value: format(guess),
        arrow: secret > guess ? "up" : "down",
    };
}

// Evolutions are built from a single item
function getComponentCount(item: Item): number {
    if (item.from) return item.from.length;
    return item.specialRecipe !== undefined ? 1 : 0;
}

function compareLists(guess: string[], secret: string[]): ColumnResult {
    const value = guess.length > 0 ? guess.join("\n") : "None";

    const sameSize = guess.length === secret.length;
    const allShared = guess.every((tag) => secret.includes(tag));
    if (sameSize && allShared) return { status: "correct", value };

    const someShared = guess.some((tag) => secret.includes(tag));
    return { status: someShared ? "partial" : "wrong", value };
}