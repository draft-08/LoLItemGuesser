import type { Item, GuessResult, ColumnResult } from "./types";

const IMAGE_BASE = "https://ddragon.leagueoflegends.com/cdn";

// Reveal animation timing
const FLIP_DURATION_MS = 800; // one card turning
const FLIP_STEP_MS = 450;     // delay between one card and the next
const ATTRIBUTE_COUNT = 4;    // cost, tier, components, tags
const WIN_COLOR_MS = 300;     // the item cell turning green when you win

// How long a whole row takes to reveal
export const REVEAL_TIME_MS =
    FLIP_STEP_MS * (ATTRIBUTE_COUNT - 1) + FLIP_DURATION_MS;

// Some people turn animations off in their system settings; we respect that
export function prefersReducedMotion(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function itemImageUrl(version: string, item: Item): string {
    return `${IMAGE_BASE}/${version}/img/item/${item.image.full}`;
}

// Builds one table row for a guess
export function createGuessRow(
    result: GuessResult,
    version: string,
    animate: boolean = false
): HTMLTableRowElement {
    const row = document.createElement("tr");

    if (animate) {
        row.classList.add("animate");
        // The CSS reads these values, so the timing is defined only in this file
        row.style.setProperty("--flip-duration", `${FLIP_DURATION_MS}ms`);
        row.style.setProperty("--flip-step", `${FLIP_STEP_MS}ms`);
        row.style.setProperty("--win-duration", `${WIN_COLOR_MS}ms`);
        row.style.setProperty("--win-delay", `${REVEAL_TIME_MS - WIN_COLOR_MS}ms`);
    }

    const itemCell = document.createElement("td");
    itemCell.className = result.isCorrect ? "cell item-win correct" : "cell";
    const icon = document.createElement("img");
    icon.src = itemImageUrl(version, result.item);
    icon.alt = result.item.name;
    const name = document.createElement("div");
    name.className = "item-name";
    name.textContent = result.item.name;
    itemCell.append(icon, name);

    const columns = [result.cost, result.tier, result.components, result.tags];
    const cells = columns.map((column, index) => createCell(column, index));

    row.append(itemCell, ...cells);
    return row;
}

function createCell(column: ColumnResult, index: number): HTMLTableCellElement {
    const cell = document.createElement("td");
    cell.className = `cell flip ${column.status}`;
    cell.style.setProperty("--i", String(index)); // position in the cascade
    cell.textContent = column.value;

    if (column.arrow) {
        const arrow = document.createElement("span");
        arrow.className = "arrow";
        arrow.textContent = column.arrow === "up" ? "↑" : "↓";
        cell.append(arrow);
    }
    return cell;
}

// Fills the suggestions dropdown (an empty list hides it)
export function renderSuggestions(
    list: HTMLUListElement,
    items: Item[],
    version: string,
    onPick: (item: Item) => void
): void {
    list.replaceChildren();

    for (const item of items) {
        const li = document.createElement("li");
        const icon = document.createElement("img");
        icon.src = itemImageUrl(version, item);
        icon.alt = "";
        const name = document.createElement("span");
        name.textContent = item.name;
        li.append(icon, name);
        li.addEventListener("click", () => onPick(item));
        list.append(li);
    }

    list.hidden = items.length === 0;
}