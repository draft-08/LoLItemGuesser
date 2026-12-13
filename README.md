# LoLItemGuesser

A Loldle-style guessing game for League of Legends items. Guess the mystery
item using clues from your previous guesses.

**Play it here:** https://draft-08.github.io/LoLItemGuesser/

## How to play

Type the name of an item and submit your guess. Each guess shows how it
compares with the mystery item:

- **Green**: exact match
- **Orange**: partial match (shared tags)
- **Red**: no match
- **Arrows**: the mystery item's value is higher (↑) or lower (↓)

Columns: cost, tier (starter, basic, epic, legendary), number of components
and tags.

## Modes

- **Daily**: one item per day, the same for everyone.
- **Infinite**: random items, as many as you want. The item only changes when
  you press "New item".

Each mode has two difficulties:

- **Normal**: items that are not components of other items (plus all boots,
  item evolutions and a few starters).
- **Hard**: every item of Summoner's Rift, including basic items and starters.

Your progress is saved in your browser for each mode and difficulty.

## Built with

- TypeScript
- Vite
- Riot's [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)
  for item data and icons (always the latest game version)

## Running locally

```bash
git clone https://draft-08.github.io/LoLItemGuesser/
cd LoLItemGuesser
npm install
npm run dev
```

To create a production build: `npm run build`.

## Project structure

```
src/
├── main.ts      entry point, game state and events
├── api.ts       downloads data from Data Dragon
├── items.ts     filters items and builds the pool for each difficulty
├── game.ts      secret item selection and guess comparison
├── ui.ts        rendering and reveal animation
├── storage.ts   saving progress in the browser
├── types.ts     shared types
└── style.css
```

## Legal

LoLItemGuesser was created under Riot Games' "Legal Jibber Jabber" policy
using assets owned by Riot Games. Riot Games does not endorse or sponsor this
project.

This is a free, non-commercial fan project. League of Legends and all related
assets are property of Riot Games, Inc.

The source code is released under the MIT License (see `LICENSE`). The license
does not cover Riot's assets.