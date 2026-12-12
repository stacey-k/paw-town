# Paw Town: rules for every agent

Paw Town is a pet world and learning game for two boys in New Zealand: Terry (5, Year 1) and Jackson (7, Years 2 to 3). It is in the spirit of Neopets: adopt and care for upright animal pets, earn coins by learning and playing, spend them in shops, dress the pets up and decorate their homes. It must be playable on an iPad on **Christmas morning, 25 December 2026**. The full plan is the "Paw Town: full game plan" doc; this file is the part you need while coding.

## Commands

- `npm start`: runs the game locally on http://localhost:8080 (no install step).
- `npm test`: every test, including the contracts. **Must pass before you offer a branch for merge.**
- `npm run art`: lists every picture the game can use and which exist.

## How the code is laid out

- `public/`: the game. Plain JavaScript in classic `<script>` tags, no framework, no bundler, no build step. Globals are shared across files on purpose; load order is in `public/index.html`.
- `public/js/save-v2.js`: the save format and the upgrade from older saves. Shared; changes go through the orchestrator.
- `content/`: game content as JSON (species, items, NPCs, quests, events). Edit content here, not in code.
- `contracts/`: the shared agreements (see `contracts/README.md`). Read them before you start.
- `test/`: Node's built-in test runner (`node --test`). No test libraries.
- `server.js`: the local development server. Production runs on Cloudflare (platform workstream).

## Workstreams and what each owns

Work only in the files your workstream owns. If you need something from another workstream's files or a contract change, write it in your branch's `NOTES.md` and stop that part; the orchestrator sorts it out at the daily merge.

| Workstream | Branch | Owns |
| --- | --- | --- |
| P. Platform and accounts | `ws/platform` | `api/`, `public/js/sync.js`, `wrangler.toml`, deploy settings |
| C. Pets and inventory | `ws/pets` | `public/js/pets/`, `content/species.json`, `content/items.json` |
| W. World, NPCs and quests | `ws/world` | `public/js/world/`, `content/npcs.json`, `content/quests.json` |
| X. Christmas event | `ws/event` | `public/js/events/`, `content/events/` |
| L. Learning, arcade and parents | `ws/learn` | `public/js/learn/`, `public/js/arcade/`, `public/js/parent/` |
| Q. Testing and release | `ws/qa` | `test/`, `RELEASE.md` |

The existing files (`core.js`, `world.js`, `arcade.js`, `questions.js`, `art.js`) are being split into these folders. Move code out of them only for your own workstream's features, and leave a one-line comment where it went.

## Coding rules

- Keep files under 400 lines. Prefer small functions with plain names.
- **Read-aloud:** every new piece of text a child sees goes through the shared `say()` so it can be spoken. NPC lines and quest asks stay under 120 characters.
- **Kid-friendly:** big tap targets (at least 48 px), no text-only instructions for Terry, no timers that punish, no losing items or pets. A neglected pet gets sad and sleepy, never sick or gone.
- **Art:** never hand-draw characters. Use the file names in `content/species.json` and `contracts/`; until the art exists, use the placeholder the game falls back to. Approved AI art is added by the orchestrator.
- **Saves:** never change the save shape yourself. Read and write it through `save-v2.js` helpers.
- **Economy:** prices, rewards and limits live in content files or one settings object, never scattered through code.
- **Free only:** no paid services, no tracking, no third-party scripts beyond Google Fonts.
- **Privacy:** store first names, pet data and learning results only.

## Done means

1. `npm test` passes, with new tests for what you built (logic, not pixels).
2. The game still runs with `npm start` and with no network.
3. You played it in a browser at iPad size (820 x 1180) and at phone size (390 x 844) and nothing is cut off.
4. Your `NOTES.md` says what you built, what you couldn't, and anything another workstream needs to know.
