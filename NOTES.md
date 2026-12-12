# Workstream W: World, NPCs and quests (`ws/world`)

## Built

All in `public/js/world/`, loaded in one block marked `world` in `public/index.html` (after the events block, before the old game files).

- `logic.js` (`window.PTWorldLogic`): pure logic, no screens, works in Node. Holds the one settings object `SETTINGS.myShop` (shelf size, price limits and +/- steps, customer timing, the price-to-chance table, catch-up cap, base price for prize items, whether event items can be sold). Seeded random numbers, quest picking, progress, claiming, which items each shop sells, sale simulation.
- `ui.js` (`window.PTWorld`): map places (positions in %), placeholder emoji for NPC portraits (objects, not characters), item icons (art if `item.art`, colour blob for paints, else emoji), speech bubbles with 🔊, a toast, `PTWorld.activeEvent()` (uses `PTEvents.active()`, falls back to event dates).
- `map.js`: hub tile **Paw Town** (order 20) and a hub tile **My shop** (order 30, as listed in shell.md). The town map has 5 big places: Tilly's food and toys, Bruno's dress-up shop, Mabel's home shop, the post office (Pip) and My shop. The background is `art/maps/summer.png`, and during an event its `mapSkin` is layered on top. If a picture is missing, the CSS town (grass, roads, emoji trees) shows through, so nothing needs checking first. Badges: a number on the post office when rewards are waiting, 🪙 on My shop when the till has coins. During an event the greeting is the event's and pine trees become 🎄.
- `shops.js`: `npc-shop` screen (`PT.go("npc-shop", { id })`). Portrait (`art/npcs/...` from npcs.json, emoji underneath until it exists), a random `hello` line read aloud, tabs from the NPC's `shop.tabs` (only tabs with stock), item cards (tap the picture to hear name, price and how many you own), and a big 🪙 price button to buy. `PTWorld.buy(npcId, key)` uses `PT.spend` then `PT.give`; it returns `{ ok:false, reason:"short", need }` and changes nothing when coins are short, and the NPC says their `short` line plus "You need N more."
- `quests.js`: `post-office` screen and the daily quests. `quests.perDay` quests per child per day, picked with a seed of date + child, filtered by `ages` ("a" Terry, "b" Jackson), stored in `save.quests` (made fresh on sign-in and whenever touched on a new day). Progress bars, reward icons, a big Claim button, a 🔊 on every quest that reads the ask, progress and reward. Claiming pays coins (`PT.addCoins`), items (`PT.give`) and `xp` to the active pet.
- `myshop.js`: `my-shop` screen. Move things from the bag to the shelf ("Sell"), set the price with -5/-1/+1/+5 (no typing), a face shows the price: 😀 bargain, 🙂 fair, 🤔 pricey, and it is spoken. "Take back" returns one to the bag. Open/closed toggle, till with Collect, a "Sold" strip. `save.shop` is created on first open as `{ open: true, till: 0, stock: [] }`. Event-rarity items (Christmas presents) show "💝 Keep" and cannot be sold (`sellEventItems: false`). Customers: every 5 minutes, 60% chance someone comes, picks a random shelf line, and buys with a chance from the price table (price ÷ base price). Catch-up runs on sign-in (my hook is put first in `signIn` so it reads `updatedAt` before other hooks change it) and every minute through `PT.hooks.tick`, capped at 12 hours away.
- `world.css`: styles for all of the above (phone tweaks under 480 px).
- `test/world.test.js`: 18 tests. Quest picks are stable per day and child, change across days and respect ages. Progress follows goal and target, caps at count, and arcade-score keeps the best. Claiming works once. `PTWorld.progress`/`claim` work through PT. Buying with too few coins fails cleanly. Shop stock comes from content, with event items only during the event. Cheaper prices sell more often. Catch-up steps and the cap. Sales are repeatable with a fixed seed and the till adds up. A closed shop sells nothing. The full My shop flow through PT. World files stay under 400 lines. (New file in `test/`, which Q owns; it does not touch other tests.)

Checked in headless Chromium at 820 x 1180 and 390 x 844: hub, town, town on 25 Dec, each shop, buying, too few coins, post office before and after claiming, My shop empty, priced and after sales. No horizontal overflow, no page errors.

## Quest goals: who should call `PTWorld.progress(goal, amount, target)`

`window.PTWorld.progress` returns the ids of quests that this call finished, and shows a toast. It does nothing if no child is playing, so it is safe to call at any time. Guard with `window.PTWorld &&` in case the world files are not loaded.

| Goal | Who calls | amount | target |
| --- | --- | --- | --- |
| `school-round` | L (learning), after any school round | 1 | (none) |
| `subject-round` | L, after a round in a subject | 1 | subject id: `maths`, `spell`, `puzzle`, `science`, `reo` |
| `perfect-round` | L, when every answer was right first time | 1 | (optional subject) |
| `arcade-play` | L (arcade), when a game ends | 1 | game id (optional) |
| `arcade-score` | L (arcade), when a game ends | the score (best is kept) | game id, e.g. `x-meteor` |
| `feed` / `play` / `bath` / `sleep` | C (pets), when the child does it | 1 | (none) |
| `bank` | whoever owns the bank (L or C) | coins put in | (none) |
| `event-claim` | X (event), when a present is opened | 1 | event id (optional) |
| `buy` | W, done: each NPC shop purchase | 1 | NPC id |
| `visit-place` | W, done: on entering a place | 1 | `general-store`, `outfit-shop`, `home-shop`, `post-office`, `my-shop` |

When a quest has a `target`, only calls with the same target count. A quest without a target counts every call for its goal, whatever target is passed.

## Not built / open

- **Event shop items are not on sale.** `christmas-2026.json` lists `shopItems` (santa hat, Christmas tree, candy-cane paint), but all three have `price: 0` in items.json, which the schema says means "prizes only". The code already places event items in the right shop (by `item.shop`, or else the NPC whose tabs include the item's kind) during the event. It needs real prices from C (items.json) or a decision from X/orchestrator. Test coverage uses a priced copy.
- No `art/maps/summer.png`, `art/maps/christmas.png` or `art/npcs/*` yet. The map and portraits show placeholders until the orchestrator adds the art (same file names as content/contracts).
- Bruno's "rare" tab only shows items with `rarity: "rare"` (gold paint, crown). The old game's "rare shelf changes daily" is not ported.
- Sale catch-up across page reloads uses `save.updatedAt` as the last-seen time, because the save has nowhere for the shop's own last check. It works, but any save during play moves it.
- Items worn by a pet can still be put on the shelf if they are in the inventory. C should say whether worn items stay in `inventory`; if they do, My shop should hide the worn ones (`stockProblem` is the place).

## Needs from others

- **C (pets):** call `feed`/`play`/`bath`/`sleep` progress; prices for event items (see above); say how worn items are counted.
- **L (learning/arcade):** call `school-round`, `subject-round`, `perfect-round`, `arcade-play`, `arcade-score` and `bank`.
- **X (event):** call `event-claim` when a present is opened.

## Contract changes wanted (orchestrator)

- `save.schema.json` → `shop`: add optional `checkedAt` (ISO time of the last sale check), so sales while away don't depend on `updatedAt`.
- Optional: `quests.schema.json` → let `target` be `"any"` explicitly. Not needed now.
- `npcs.schema.json`: optional `emoji` per NPC for the placeholder portrait (now in `ui.js` as `NPC_ICON`).

---

# Workstream X: Christmas event (`ws/event`)

## Built

- `public/js/events/engine.js`: the event engine.
  - `PTEvents.active()` gives the event from `PT.content.events` that is on today (start and end days included), or null.
  - `PTEvents.dayNumber()` gives 1 on the first day, 0 when no event is on.
  - Also `PTEvents.soon()` (next event within 7 days, with `daysLeft`), `forTile()`, `presents(ev)`, `open(ev, day)`, `itemEmoji(key)`, `itemName(key)`.
  - Settings in one object (`SETTINGS`): countdown days (7), catch-up days after the end (14), emoji stand-ins by item kind.
  - Grown-up preview: `?date=YYYY-MM-DD` in the address replaces `PT.now()` with a clock set to that day that still ticks. It only applies when the parameter is there and is a real date. `PTEvents.previewDate` says which date is in use.
- `public/js/events/calendar.js`: the hub tile "Christmas" (order 5), the 12-present calendar, the unwrap screen and the "Christmas soon" countdown tile ("5 sleeps until the Christmas presents start!") for the 7 days before.
  - Today's present has a dashed red outline. Presents that can be opened wiggle. Future ones are grey with 💤. Opened ones show what was inside.
  - Missed days stay openable. The tile also stays for up to 14 days after the event ends while any present is still unopened, so nothing is lost.
  - Opening saves the claim through `PT.update` (into `save.events[eventId].claimed`), then gives items with `PT.give` and coins with `PT.addCoins`.
  - Every line is spoken with `PT.sayIfOn` on arrival and has a 🔊 button. Tapping a waiting or opened present says what it is. The prize is spoken when it appears.
  - `prefers-reduced-motion`: no wiggle, no lid animation, no snow, and the prize shows at once.
- `public/js/events/welcome.js`: Christmas morning. On the event's first day (25 Dec), signing in shows a "Christmas morning!" screen with the event greeting, an "Open my first present" button and a "Later" button. It shows once per child per page load, and only while present 1 is unopened.
- `public/js/events/events.css`: the presents are drawn with CSS shapes only (box, lid, ribbon, bow, number). There are no characters.
- `public/index.html`: one block marked `events` after `shell.js`.
- `test/events.test.js`: 10 tests. They cover the date edges (start, end, outside), the day number across the new year, the countdown window, opening once per child per day, future days waiting, catching up missed days, the catch-up window, parsing `?date=`, the preview clock, and opening through PT (only the playing child gets the prize, and it is stored).

Checked in headless Chromium at 820x1180 and 390x844 for `?date=2026-12-25`, `2026-12-20` and `2026-12-29`. Nothing is cut off, there is no sideways scroll, and every button is at least 44 px. Most are much bigger: presents are about 110 to 170 px.

## Not built

- Map skin: `mapSkin` is exposed through `PTEvents.active()`, but the town map (workstream W) has to use it, and `maps/christmas.png` does not exist yet.
- Event shop stock: shops (W/C) can add `PTEvents.active().shopItems`.
- Present art: CSS boxes for now. If art arrives, `box()` in `calendar.js` is the one place to swap it.

## Needs from others

- **Orchestrator / platform: `server.js` does not serve `content/`.** It only serves `public/`, so `fetch("content/...")` returns 404 and every content list (species, items, events) is empty under `npm start`. The Christmas tile never shows locally until this is fixed, either by serving `/content/` too or by copying content into `public/` at deploy. I tested by routing `/content/` requests to the repo files inside Playwright. I did not change `server.js`.
- **Orchestrator (`shell.js`):** a signIn hook can't choose the first screen, because `PT.signIn` calls `PT.go("hub")` after the hooks run. `welcome.js` switches screens in a `queueMicrotask` (before paint, so there is no flash). A cleaner fix: let a signIn hook return a screen name, or add `PT.hooks.firstScreen`.
- **Pets (C), `content/items.json`:** `food:christmas-pudding` uses 🎄, the same emoji as the tree; 🍮 would fit better. `paint:candy-cane` and `room:summer-beach` have no `emoji`, so they show stand-ins 🎨 and 🏖️.
- **Read-aloud:** the 🔊 buttons only show when `body.can-speak` is set, and only `world.js` sets that today. Whoever takes over that code should keep setting it.
- **QA (Q):** `test/events.test.js` is a new file in `test/` (no existing file changed). It is there because `node --test` only finds tests in `test/`. Move it or own it as you like.

## Contract changes wanted

- None needed. "Welcome already shown" is not stored. It counts as shown once present 1 is opened, or after it has been shown once since the page loaded. If S wants it shown exactly once ever per child, `save.events[id]` would need an optional `welcomed` field.
