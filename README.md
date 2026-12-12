# Paw Town

A pet world and learning game for Terry (5) and Jackson (7). It runs from this PC and is played in a browser on the PC or on the iPad over home wifi.

## Run it

You need [Node.js](https://nodejs.org) (LTS version, free). There is nothing else to install.

**In VS Code**

1. File > Open Folder, and pick this `paw-town` folder.
2. Press **F5**. The server starts and the game opens in your browser.

Or open the terminal (Ctrl + `) and type `npm start`, then go to http://localhost:8080.

**Without VS Code**: double-click `start.bat`.

**On the iPad**: with the server running, type the "On the iPad/phone" address from the terminal into Safari. The first time, Windows may ask about the firewall: allow it on private networks. Use Share > Add to Home Screen to make it feel like an app.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Runs the game server on port 8080 |
| `npm run dev` | Same, and restarts when `server.js` changes |
| `npm test` | Checks every question generator, the puzzles, the pet drawing and the picture art |
| `npm run art` | Lists every picture the game can use and which exist |

Set a different port with `set PORT=9000` before `npm start`.

## Where things are

| File | What is in it |
| --- | --- |
| `server.js` | The web server and save API. No packages. |
| `public/js/questions.js` | Word lists, facts, and the question generators for each age and level |
| `public/js/core.js` | Shop catalogue, pet drawing, sounds, learning rounds, results, puzzle games |
| `public/js/world.js` | Map, pet home, market, bank, lucky wheel, awards, saves |
| `public/js/arcade.js` | The canvas engine and the five action games |
| `public/js/art.js` | Uses pictures from `public/art` in place of drawn art |
| `public/art/` | The pictures, and `manifest.js` listing them |
| `tools/` | The Blender render script and the picture list |
| `public/style.css` | Colours and layout |
| `data/save.json` | Both children's progress, with one dated backup per day |

Edits to anything in `public` show up on the next browser refresh; no build step.

## Tuning

- **Prices and items**: the `SHOP` object in `core.js` and the additions at the top of `world.js`.
- **Arcade speed**: each game in `arcade.js` starts with a `speed` and a `slow` flag (Terry plays the slow version).
- **Daily arcade coin cap**: `ARC_CAP` in `world.js`.
- **Star targets for arcade games**: `ARCADE` in `world.js`, as `[Terry, Jackson]`.
- **Grown-up settings** (stats, sound, lock games until missions are done, reset): the "For grown-ups" panel on the first screen.

## Art

All final art is AI-generated (Hugging Face) and approved by S; see `ART.md`. Until a picture exists, the game uses its drawn fallback, so art can arrive a piece at a time with no code changes. `npm run art` lists every picture and which exist.

## Building in parallel

Read `CLAUDE.md` (rules for every agent) and `contracts/README.md` (the shared agreements) before changing anything.
