// An item exactly as it appears in Riot's JSON
export interface RawItem {
    name: string;
    plaintext: string;
    from?: string[];   // IDs of the components ("?" for missing)
    into?: string[];   // IDs of the items it upgrades into
    image: { full: string };
    gold: {
        base: number;
        total: number;
        sell: number;
        purchasable: boolean;
    };
    tags: string[];
    maps: Record<string, boolean>;   // e.g. { "11": true, "12": false }
    stats: Record<string, number>;   // e.g. { FlatMovementSpeedMod: 25 }
    depth?: number;
    inStore?: boolean;
    requiredChampion?: string;
    consumed?: boolean;
    requiredAlly?: string;
    hideFromAll?: boolean;
    specialRecipe?: number;   // ID of the base item this one evolves from
    colloq?: string;   // nicknames separated by ";" (e.g. ";bork;botrk")
}

// The full response of the item.json file
export interface ItemDataResponse {
    data: Record<string, RawItem>;   // key = item ID, value = the item
}

// An item with its ID included (Riot keeps the ID outside the item itself)
export interface Item extends RawItem {
    id: string;
}
export type Mode = "daily" | "infinite";

export type Difficulty = "normal" | "hard";

export type MatchStatus = "correct" | "partial" | "wrong";



// The result of comparing one column (e.g. the "Cost" column)
export interface ColumnResult {
    status: MatchStatus;
    value: string;           // text shown in the cell
    arrow?: "up" | "down";   // numeric columns: is the secret higher or lower?
}

// The result of comparing a whole guess against the secret item
export interface GuessResult {
    item: Item;
    isCorrect: boolean;
    cost: ColumnResult;
    tier: ColumnResult;
    components: ColumnResult;
    tags: ColumnResult;
}