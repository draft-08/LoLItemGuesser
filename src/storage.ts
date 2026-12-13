import type { Mode, Difficulty } from "./types";

// What we save for one game. We store IDs only; colors are recalculated on load.
export interface SavedGame {
    secretId: string;
    guessIds: string[];
    date?: string;   // daily mode only: the day the game belongs to
}

export interface Settings {
    mode: Mode;
    difficulty: Difficulty;
}

// "v1" lets us ignore old saves if we ever change the format
const PREFIX = "lolitemguesser:v1";
const SETTINGS_KEY = `${PREFIX}:settings`;

function gameKey(mode: Mode, difficulty: Difficulty): string {
    return `${PREFIX}:game:${mode}:${difficulty}`;
}

// ---------- Games ----------

export function readSavedGame(
    mode: Mode,
    difficulty: Difficulty
): SavedGame | null {
    const data = readJson(gameKey(mode, difficulty));
    return isSavedGame(data) ? data : null;
}

export function writeSavedGame(
    mode: Mode,
    difficulty: Difficulty,
    game: SavedGame
): void {
    writeJson(gameKey(mode, difficulty), game);
}

// ---------- Settings ----------

export function readSettings(): Settings {
    const data = readJson(SETTINGS_KEY);
    return isSettings(data) ? data : { mode: "daily", difficulty: "normal" };
}

export function writeSettings(settings: Settings): void {
    writeJson(SETTINGS_KEY, settings);
}

// ---------- Helpers ----------

function readJson(key: string): unknown {
    try {
        const raw = localStorage.getItem(key);
        return raw === null ? null : JSON.parse(raw);
    } catch {
        return null; // storage unavailable or corrupted data
    }
}

function writeJson(key: string, value: unknown): void {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Storage can be blocked (private mode, full disk...). The game still works,
        // it just won't be remembered.
    }
}

// Type guards: check that unknown data really has the shape we expect
function isSavedGame(data: unknown): data is SavedGame {
    if (typeof data !== "object" || data === null) return false;
    const game = data as Record<string, unknown>;
    return (
        typeof game.secretId === "string" &&
        Array.isArray(game.guessIds) &&
        game.guessIds.every((id) => typeof id === "string") &&
        (game.date === undefined || typeof game.date === "string")
    );
}

function isSettings(data: unknown): data is Settings {
    if (typeof data !== "object" || data === null) return false;
    const settings = data as Record<string, unknown>;
    return (
        (settings.mode === "daily" || settings.mode === "infinite") &&
        (settings.difficulty === "normal" || settings.difficulty === "hard")
    );
}