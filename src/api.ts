import type { ItemDataResponse } from "./types";

const BASE_URL = "https://ddragon.leagueoflegends.com";

// Returns the latest game version, e.g. "16.3.1"
export async function getLatestVersion(): Promise<string> {
    const res = await fetch(`${BASE_URL}/api/versions.json`);
    if (!res.ok) {
        throw new Error(`Could not fetch game versions (${res.status})`);
    }
    const versions: string[] = await res.json();
    return versions[0];
}

// Downloads every item for a given game version and language
export async function getItems(
    version: string,
    locale: string = "en_US"
): Promise<ItemDataResponse> {
    const res = await fetch(`${BASE_URL}/cdn/${version}/data/${locale}/item.json`);
    if (!res.ok) {
        throw new Error(`Could not fetch items (${res.status})`);
    }
    return res.json();
}