import "./style.css";
import { getLatestVersion, getItems } from "./api";
import {
  getSummonersRiftItems,
  getItemPool,
  normalize,
  getKeywords,
} from "./items";
import { getDailySecret, getRandomSecret, compareItems, todayKey } from "./game";
import {
  createGuessRow,
  renderSuggestions,
  REVEAL_TIME_MS,
  prefersReducedMotion,
} from "./ui";
import {
  readSavedGame,
  writeSavedGame,
  readSettings,
  writeSettings,
} from "./storage";
import type { SavedGame } from "./storage";
import type { Item, Difficulty, Mode, GuessResult } from "./types";


const MAX_SUGGESTIONS = 8;

// Finds an element of the page, or fails loudly if it doesn't exist
function getElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const statusText = getElement<HTMLParagraphElement>("#status");
const searchInput = getElement<HTMLInputElement>("#search");
const suggestionsList = getElement<HTMLUListElement>("#suggestions");
const tableBody = getElement<HTMLTableSectionElement>("#results-body");
const newItemButton = getElement<HTMLButtonElement>("#new-item");
const modeButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("#mode-toggle button")
);
const difficultyButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("#difficulty-toggle button")
);

// Marks the button whose data attribute matches the value as the active one
function setActive(
  buttons: HTMLButtonElement[],
  attribute: "mode" | "difficulty",
  value: string
): void {
  for (const button of buttons) {
    button.classList.toggle("active", button.dataset[attribute] === value);
  }
}

async function main() {
  statusText.textContent = "Loading items...";
  searchInput.disabled = true;

  const version = await getLatestVersion();
  const response = await getItems(version);
  const allItems = getSummonersRiftItems(response.data);
  const pools: Record<Difficulty, Item[]> = {
    normal: getItemPool(allItems, "normal"),
    hard: getItemPool(allItems, "hard"),
  };

  // ---------- Game state ----------
  const settings = readSettings();
  let mode: Mode = settings.mode;
  let difficulty: Difficulty = settings.difficulty;
  let guesses: GuessResult[] = [];
  let won = false;
  let currentMatches: Item[] = [];
  let revealing = false; // true while a row is being revealed
  let revealTimer: number | undefined;
  let secret = pickSecret(); // replaced right away by loadGame() below

  function pickSecret(): Item {
    const pool = pools[difficulty];
    return mode === "daily"
      ? getDailySecret(pool, difficulty)
      : getRandomSecret(pool);
  }

  // Empties the table and the search box
  function resetBoard(): void {
    window.clearTimeout(revealTimer);
    revealing = false;
    guesses = [];
    won = false;
    currentMatches = [];
    tableBody.replaceChildren();
    searchInput.value = "";
    renderSuggestions(suggestionsList, [], version, submitGuess);
    newItemButton.hidden = mode === "daily";
  }

  // Compares a guess with the secret and adds its row to the table
  function addGuess(item: Item, animate: boolean = false): void {
    const result = compareItems(item, secret);
    guesses.push(result);
    tableBody.prepend(createGuessRow(result, version, animate)); // newest on top
    if (result.isCorrect) won = true;
  }

  function updateView(): void {
    const count = guesses.length;
    if (won && !revealing) {
      const word = count === 1 ? "guess" : "guesses";
      statusText.textContent = `You found it: ${secret.name} (${count} ${word})`;
    } else {
      statusText.textContent = `Guesses: ${count}`;
    }
    searchInput.disabled = won || revealing;
  }

  // ---------- Saving and loading ----------
  function save(): void {
    writeSavedGame(mode, difficulty, {
      secretId: secret.id,
      guessIds: guesses.map((g) => g.item.id),
      date: mode === "daily" ? todayKey() : undefined,
    });
  }

  // Always starts a fresh game, ignoring any saved one
  function startNewGame(): void {
    secret = pickSecret();
    resetBoard();
    save();
    updateView();
  }

  // Tries to restore a saved game. Returns false if the save is not valid anymore.
  function restoreGame(saved: SavedGame): boolean {
    const pool = pools[difficulty];

    if (mode === "daily") {
      // A daily game only counts on the day it was played, and only
      // if today's item is still the same (a patch can change the pool)
      if (saved.date !== todayKey()) return false;
      if (saved.secretId !== getDailySecret(pool, difficulty).id) return false;
    }

    const byId = new Map(pool.map((item) => [item.id, item]));
    const savedSecret = byId.get(saved.secretId);
    if (!savedSecret) return false; // the item doesn't exist anymore

    secret = savedSecret;
    resetBoard();
    for (const id of saved.guessIds) {
      const item = byId.get(id);
      if (item) addGuess(item);
    }
    updateView();
    return true;
  }

  // Loads the saved game for the current mode and difficulty,
  // or starts a new one if there is none (or it is not valid anymore)
  function loadGame(): void {
    const saved = readSavedGame(mode, difficulty);
    if (!saved || !restoreGame(saved)) startNewGame();
  }

  // ---------- Guessing ----------
  function findMatches(query: string): Item[] {
    const guessedIds = new Set(guesses.map((g) => g.item.id));
    const nameStarts: Item[] = [];
    const nameContains: Item[] = [];
    const keywordMatches: Item[] = [];

    for (const item of pools[difficulty]) {
      if (guessedIds.has(item.id)) continue;
      const name = normalize(item.name);
      if (name.startsWith(query)) nameStarts.push(item);
      else if (name.includes(query)) nameContains.push(item);
      else if (getKeywords(item).some((k) => k.startsWith(query))) {
        keywordMatches.push(item);
      }
    }
    // Names first, nicknames last
    return [...nameStarts, ...nameContains, ...keywordMatches].slice(
      0,
      MAX_SUGGESTIONS
    );
  }

  function submitGuess(item: Item): void {
    if (won || revealing) return;

    const animate = !prefersReducedMotion();
    addGuess(item, animate);
    save();

    searchInput.value = "";
    currentMatches = [];
    renderSuggestions(suggestionsList, [], version, submitGuess);

    if (!animate) {
      updateView();
      return;
    }

    // Wait for the animation before showing the result
    revealing = true;
    updateView();
    revealTimer = window.setTimeout(() => {
      revealing = false;
      updateView();
      if (!won) searchInput.focus();
    }, REVEAL_TIME_MS);
  }

  // ---------- Events ----------
  searchInput.addEventListener("input", () => {
    const query = normalize(searchInput.value);
    currentMatches = query === "" ? [] : findMatches(query);
    renderSuggestions(suggestionsList, currentMatches, version, submitGuess);
  });

  // Enter picks the first suggestion
  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && currentMatches.length > 0) {
      submitGuess(currentMatches[0]);
    }
  });

  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      mode = button.dataset.mode as Mode;
      setActive(modeButtons, "mode", mode);
      writeSettings({ mode, difficulty });
      loadGame();
    });
  }

  for (const button of difficultyButtons) {
    button.addEventListener("click", () => {
      difficulty = button.dataset.difficulty as Difficulty;
      setActive(difficultyButtons, "difficulty", difficulty);
      writeSettings({ mode, difficulty });
      loadGame();
    });
  }

  // The only way to change the secret item in infinite mode
  newItemButton.addEventListener("click", startNewGame);

  // ---------- Start ----------
  setActive(modeButtons, "mode", mode);
  setActive(difficultyButtons, "difficulty", difficulty);
  loadGame();
}

main().catch((error) => {
  statusText.textContent = "Could not load the item data. Try reloading the page.";
  console.error(error);
});