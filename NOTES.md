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
# Platform and accounts (ws/platform): notes

## Built

- **Worker** (`api/index.js`, `api/auth.js`, `api/store.js`, `api/schema-check.js`): every endpoint in `contracts/api.md` except the January ones.
  - Picture sign-in: salted PBKDF2-SHA256 hashes (Web Crypto), 30-day tokens (only their SHA-256 is stored), 5 wrong tries in 10 minutes locks that child for 10 minutes (the 6th try gets 429, even if right). Lockouts are per child, not per IP, so no IPs are stored.
  - `GET/PUT /api/save`: schema check (same rules as `test/helpers/schema.js`, a test keeps them in step), save must belong to the token's child, later `updatedAt` wins (`409 { error: "stale", updatedAt, save }` sends the newer copy back), same `updatedAt` is a no-op `200`, 5-second throttle (`429 { retryAfter }`), a save dated more than 10 minutes in the future is stored with the server time so a fast clock can't win forever. One backup per child per UTC day (the save as it stood at that day's first write), kept 14 days.
  - Parent: `POST /api/parent` (1-hour token, same lockout), `GET/PUT /api/family` (PUT checks the family schema), `POST /api/parent/pictures`, `POST /api/parent/pin`.
  - Extras (not in the contract, see below): `GET /api/health`, `POST /api/setup`, `GET /api/parent/backups?child=a`, `POST /api/parent/restore`.
  - Tables are created on first request (`api/schema.sql`), so S doesn't have to run SQL.
- **Storage interface** `makeStore(db)` in `api/store.js`, written for D1. Tests and the local adapter run it on `api/dev/fake-d1.js` (Node's built-in in-memory SQLite behind the D1 calls), so the real SQL is tested.
- `api/generated.js`: the save/family schemas, SQL and picture ids, generated by `node api/dev/build.js` (a Worker can't read files). A test fails if it is out of date: **after a contract change on main, run `node api/dev/build.js` on this branch.**
- `wrangler.toml`: Worker + static assets from `public/` + D1 binding; free plan only. `[build]` runs `api/deploy/copy-content.js`, which copies `content/` to `public/content/` before every deploy (orchestrator's note; `public/content/` added to `.gitignore`).
- `content/signin-pictures.json`: the 9 sign-in pictures (emoji on coloured tiles; no character art).
- **Front end** `public/js/sync.js` (script tag after `shell.js` in `index.html`, marked "platform"):
  - Probes `/api/health`. The local `npm start` server answers 404, so it counts as offline and the shell's own "Who is playing?" screen and local saves are used unchanged.
  - Online: re-registers `players` as tap-your-face, then 3 of 9 big pictures (slots fill as you tap, Undo, auto-checks on the third). Wrong: "Not quite, try again" (spoken, never says which). Locked: "Time for a little rest. Try again soon, or ask a grown-up." If the network drops mid sign-in, it signs the child in locally.
  - On success: pull the save (later `updatedAt` wins; a blank save on a device that never synced never beats the server's), load family settings into `PT.family`, then `PT.signIn(child)`.
  - Sync via `PT.hooks.save`, at most once every 5 seconds per child; offline or 429 retries on the next save or the minute tick; a 409 adopts the newer server copy (re-renders only if on the hub).
  - First-run setup (`pp-setup`): setup code (if configured), PIN twice, each child picks 3 pictures and repeats them.
  - `window.PTPlatform`: `checkPin(pin)` resolves `true` / `false` (see `lastPinError`: `"wrong"` or `"locked"`) / `null` (offline and this device has never checked the PIN). Also `saveFamily()`, `resetPictures(child, pictures)`, `changePin(pin)` (each needs a successful `checkPin` first, returns true/false), `online()`, `openSetup()`.
- `api/dev/serve.js`: local stand-in for Cloudflare (game + real API + SQLite file) on port 8787.
- `DEPLOY.md`: step-by-step for S (Git integration first, wrangler as alternative, setup code, family setup, free limits, recovery).

## Tests

`api/test/*.test.js` (picked up by `npm test`): 33 new tests covering sign-in success/failure/lockout, token expiry, save round trip, stale write, schema rejection, throttle, future clock, backup pruning and restore, PIN and family, generated-file drift, the schema checker matching `test/helpers/schema.js`, and `sync.js` running in Node against the real Worker (offline fallback, pull onto a new device, push, stale push, checkPin online/offline, saveFamily). `npm test`: 90 pass, 0 fail. (Node prints one "SQLite is experimental" warning; harmless.)

Played in headless Chromium at 820x1180 and 390x844: offline fallback on the local server shows the old player screen; against the local API: setup (PIN, both children's pictures), faces, picture grid, wrong pictures message, right pictures to the hub. Nothing cut off, no page errors.

## Not built

- January endpoints (`/api/visit/:child`, `/api/gift`).
- UI for restore/backups and for resetting pictures or the PIN: the API and `PTPlatform` helpers exist; the grown-ups screen (L) needs the buttons.
- Offline loading of the page itself (no service worker). Once loaded, play continues without network; opening the page needs internet.
- Not deployed: no Cloudflare account yet. `wrangler.toml` has a placeholder database id. Not tested against real wrangler/workerd (no network for packages); the Worker only uses standard Request/Response/Web Crypto.

## Needs from other workstreams

- **L (parents):** the grown-ups screen should call `await PTPlatform.checkPin(pin)` when `PTPlatform` exists and `PTPlatform.online()`; after changing `PT.family` call `PT.persist()` then `PTPlatform.saveFamily()`. Buttons wanted: "New pictures for Terry/Jackson" (use the pictures grid idea, or ask me to expose the picker), "Change PIN".
- **Orchestrator / shell:**
  - `shell.js` `defaultFamily()` has no `version: 1`, so local `PT.family` doesn't fit `family.schema.json`. `saveFamily()` adds it before sending; better to add it in the shell.
  - `sync.js` keeps tokens in `localStorage` key `paw-town-auth` through `PT.store` (not the save key). The shell rule says not to write localStorage directly; please confirm this is fine or add a `PT.store`-style slot for platform data.
  - Picture-each-time: children enter their pictures every sign-in even with a stored token (stops siblings playing as each other). The token is used for background sync. Easy to change if S prefers tap-your-face only.
  - When the hub's "← Players" is tapped, `PT.child` stays set; harmless, but a `PT.signOut()` would be tidier.

## Contract changes wanted (`contracts/api.md`)

- Add `GET /api/health` → `{ app: "paw-town", api: 1, setup, setupCode }` (how the game tells the real API from the local server, and whether first-run setup is needed).
- Add `POST /api/setup` `{ code?, pin, pictures: { a, b } }` → `{ parentToken, expires }`; only once (`409 already-set-up`); `403` if the optional `SETUP_CODE` secret is set and the code is wrong.
- Add `GET /api/parent/backups?child=a` → `{ child, days }` and `POST /api/parent/restore` `{ child, day }` (restored save gets `updatedAt` = now so it wins).
- Document: `409 { error: "stale", updatedAt, save }` on PUT `/api/save`; `429 { error: "too-soon", retryAfter }` for the throttle; `429 { error: "locked", retryAfter }` for lockouts; `401 { error: "sign-in-needed" }` for missing or expired tokens.
- Note that a child's `/api/signin` 6th try (after 5 wrong) is the first `429`.


---

# ws/pets: Pets and inventory (workstream C)

## Built

All in `public/js/pets/`, loaded in `public/index.html` straight after `shell.js` in one block marked "pets".

| File | What it does |
| --- | --- |
| `logic.js` (`PetLogic`) | The rules, no screen code, Node-testable. **`SETTINGS` is the one settings object**: decay rates, floor 10, low 30, free bath/sleep/pat amounts, toy repeat share, used-up toys, xp, pet limit, name suggestions, category list, care bar colours. Care decay and catch-up, applying care effects, moods and mood lines, adopt (petSlots, max 3, name cleaning), feed, play toy, wear/take off, paint, and the paint recolour maths. |
| `render.js` (`PetDraw`) | Draws a pet on a canvas: base picture recoloured through `mask.png` for its paint (luminance relative to the median masked luminance, so shading and outlines stay; brighter fur blends toward white so light paints don't clip). Cached per species, paint and mood. Mood pictures from `species.json` are used automatically once they exist, otherwise the base. Outfits at the species anchors: item `art` if the picture loads, otherwise the item emoji. No art at all: species emoji placeholder. |
| `care.js` (`PetCare`) | Feed, play (toys, or a free tickle), bath, sleep, wear, paint, and `use(key)` routing. Decay on `PT.hooks.tick` (stored only once a value has dropped by 1, so saves aren't written every minute) and catch-up on `PT.hooks.signIn` from `care.updatedAt`. Calls `PTWorld.progress("feed"/"play"/"bath"/"sleep", 1)` when `window.PTWorld` exists (bubble bath counts as "bath"). |
| `adopt.js` | Adopt screen: the 5 animals shown with their real art painted coral, plain animal word only. Type a name or tap a suggested name (so Terry can adopt without typing). New pet starts `paint: "coral"` and gets `paint:coral` in the bag. |
| `view.js` | Hub tile "My pets" (order 10). Active pet large, painted and dressed; mood shown as a picture (💤 / 🍎 / ⚽ / 🛁 bubble, plus a soft filter: sleepy, sad, grubby) and a spoken line; four picture care bars with no numbers; big Feed / Play / Bath / Sleep / Dress up / Paint / My bag buttons; picker panel for snacks, toys, outfits and paints; pet switcher and "Adopt" when there's a free slot. |
| `inventory.js` | "My bag": everything owned, grouped by category with emoji or art and counts, Feed / Play / Wear / Take off / Paint buttons that act on the active pet and go to the pet screen. Things that can't be used on a pet (furniture, rooms) are shown without a button. |
| `pets.css` | Styles for the above (sticker-book look, 48 px+ targets). |

Decisions worth knowing:
- Outfit slots store the item id (`"santa"`), the same way `paint` stores `"coral"`. Full keys are accepted too.
- Paint brushes and toys are **kept** when used (no losing items), except `toy:bubble-bath` (listed in `SETTINGS.usedUpToys`). Food is eaten. A toy played again on the same day gives 30% of its effect (uses `daily.toysPlayed`).
- Care never goes below 10; moods are happy / ok / hungry / sad / grubby / sleepy / excited. Nothing says sick or gone.
- Every line a child sees is spoken: `PT.sayIfOn` on arrival, `PT.say` after every action, 🔊 buttons on headings.

`content/species.json`: anchors tuned to the real art for each species (the generic 0.16/0.30/0.48 put hats and glasses on the forehead and scarves on the mouth), and `art.size` set to each base picture's real size (they are not 640 x 768).

## Tests

`test/pets.test.js` (11 tests; `test/` is QA's folder, this is a new file only): decay rates, catch-up to the floor over days, two-step catch-up equals one step, clock going backwards, moods never say sick, feeding effects and caps and used-up stacks, toys kept and repeat share, wear and paint toggles, adopt limits and name cleaning with a schema check of the save, paint maths on a 5-pixel array (median shade becomes the paint exactly, darker stays darker, unmasked untouched), half-grey mask blending, every paint has a colour and every eat/play item has effects. `npm test`: 68 pass.

Checked in headless Chromium at 820 x 1180 and 390 x 844: adopt, naming, pet view, dressed, painted, sleepy, feed picker, bag, two pets, all five species dressed. No horizontal scroll, nothing cut off.

## Not built / open

- Mood pictures (hungry, excited) don't exist yet; the base is used and they switch on automatically when added at the `species.json` paths.
- Outfit item art doesn't exist yet; emojis stand in. `hat:santa` uses 🎅 (a Santa face), which looks odd on a pet's head until the real hat art arrives at gate D.
- Furniture, rooms, petpets, books and cards show in the bag but have no Use (home decorating belongs to whoever builds rooms).
- No coins or stars for caring (economy owner's call; easy to add to `SETTINGS`).

## Needs from others

- ~~`server.js` didn't serve `content/`~~: fixed on main (merged in); checked again in the browser after the merge.
- ~~`can-speak` only set by legacy `world.js`~~: the shell sets it now (merged in).
- **World (W):** I call `PTWorld.progress(goal, 1)` with `feed`, `play`, `bath`, `sleep`. Nothing for `buy` (shops) from here.
- **Shops / economy:** shops should `PT.give()` items; the bag and pickers read the inventory directly. Selling paints that kids keep forever means paint prices are one-off.

## Contract changes wanted

None needed. Optional nice-to-have: an `anchor` field on wearable items (e.g. capes on `back`), since `extra` items currently always go on the `neck` anchor.

## Answers to the town workstream (after merging main, 12 Dec)

1. **Event shop items now have prices** (`content/items.json`): `hat:santa` 40, `paint:candy-cane` 30, `furn:christmas-tree` 60. The event lists them as `shopItems`, so a price fits. They're also advent calendar gifts, so kids can get them free or buy another. They have no `shop` field on purpose, so `shopStock` only puts them on sale during the event. They are still `rarity: "event"`, so My shop keeps them as "💝 Keep" and they can't be sold.
2. **Worn items stay in the inventory.** Wearing or painting never changes counts. Use `window.PTPets.isWorn(key)`: it's true while any of the playing child's pets wears that hat, glasses or extra, *or is painted with that paint brush*. My shop should not let a child sell an item while `isWorn(key)` is true. (If a worn item ever leaves the inventory anyway, the pet keeps wearing it; nothing breaks.) `PTPets` also has `activePet()` and `use(key)`.
3. **Quest progress:** `PTWorld.progress("feed" | "play" | "bath" | "sleep", 1)` is called, guarded, after each care action. Bubble bath counts as `bath`, and the free tickle counts as `play`.
4. **Emoji:** `food:christmas-pudding` 🍮, `paint:candy-cane` 🍬 (the bag and pickers show paints as a colour swatch anyway), `room:summer-beach` 🏖️, and `room:meadow` 🌼.

New test: `isWorn` across two pets, for outfits and paint. `npm test` after the merge: 129 pass.
---

# Workstream L: Learning, arcade and grown-ups (`ws/learn`)

## Built

The old game's missions, rounds and arcade now run inside the shell with the v2 save. Coins go through `PT.addCoins`, everything else through `PT.update`. The temporary "Missions and games" tile is gone from `boot.js`, and `index.html` no longer loads `questions.js`, `core.js`, `art.js`, `world.js` or `arcade.js` (the new `world/` block stays). Every file is under 400 lines.

- `public/js/learn/questions.js` (`PTBank`): the curriculum and question generators, moved from `public/js/questions.js`. The old file is now a one-line shim so `core.js`/`world.js` still load in `test/game.test.js`. The moved parts of `core.js`, `world.js` and `arcade.js` each have a one-line "moved to" comment.
- `public/js/learn/logic.js` (`PTLearn`): pure rules, tested in Node. **`SETTINGS` is the one economy object**: round coins, perfect bonus, level up/down, mission bonus, streak bonus, story and tracing coins, the arcade daily cap (60), coins per arcade game, puzzle coins, adult hold time. Also: daily rollover, missions, rounds, streaks, the arcade cap, best scores, games lock, minutes and time limit, the tracing score.
- `learn/rounds.js`: the **Missions** hub tile (order 40). Shows today's 3 missions (one maths, one reading/stories/writing, one other where the subjects allow; the same all day) and every activity on shelves, with level pips. Question rounds: 5 questions, read aloud, "build a word" tiles, praise, combo, results. Answers right first time go into `learning.stats`, and levels move up or down. Finishing all missions pays the bonus once a day. Day streak bonus. Quest-map stop banners.
- **Bank by year level:** `yearLevel` 0 to 1 uses the younger activities and 2+ the older ones. `subjects` filters every activity, mission and shelf.
- `learn/stories-data.js` + `learn/stories.js`: **Story time**. 4 stories per bank, NZ flavour (kiwi at night, beach with Nana, the lost jandal, the pōhutukawa; Waitomo glowworms, hāngī day, the wētā in the gumboot, a Wellington kite). Each sentence has its own 🔊, the whole story reads aloud on arrival, then 2 questions. Terry's answers are pictures. The best score is in `learning.best["story-<id>"]`.
- `learn/tracing.js`: **Letter tracing** (younger bank). A big grey letter on a canvas. Trace with a finger, then tap Done. Checking is generous: on a 30x30 grid, at least 50% of the letter must be covered and at least 60% of the ink near it. After 3 tries the letter counts anyway, with no penalty. 4 letters per round, starting with s a t p i n and carrying on from where the child got to.
- `learn/ui.js` (`PTUI`): the shared result screen (stars, coins, banners, a fact and a joke, all with 🔊), confetti, timers that stop when the screen changes, and `PTWorld.progress` calls (guarded).
- `arcade/arcade.js` (`PTArcade`): the **Arcade** hub tile (order 50), a list in three shelves, and the game host. **Daily coin cap** through `save.daily.arcadeCoins` and `SETTINGS.arcadeDailyCap`, with a banner when it is reached. When `PT.family.lockGamesUntilMissions` is on, the arcade waits until today's missions are done and shows a "Go to missions" button.
- `arcade/action.js`: the 5 canvas games, ported (Meteor maths, Sky gates, Catch it, Pet dash, Bop it). The pet is drawn from the active pet's species `art.base` when it exists, otherwise the child's face emoji.
- `arcade/puzzles.js`: the puzzle room, ported (Memory/Maths match, Bubble pop, Feed Munch, Mini sudoku, Copy cat, Maze, Rocket race, Art pad).
- `arcade/match.js`: **Fruit Smash**, in the style of Destructo Match. Tap a group of 2 or more touching fruit to clear it; tiles fall and empty columns slide left; a group scores n×(n−1), plus 50 for clearing the board. There is nothing to lose.
- `arcade/snap.js`: **Snap**. Flip one card at a time and tap SNAP on a match. Jackson's deck matches times facts with their answers (3 × 4 = 12). No timer and no penalty for a wrong or missed snap.
- `parent/parent.js`: the **Grown-ups** tile (order 95). The adult check is a press-and-hold for 3 seconds or a grown-up sum (e.g. 17 × 6 + 23); it lasts 10 minutes. Per child: rounds, streak, minutes today against the limit, missions today, coins, stars, perfect rounds, activities at level 3, and a per-subject table (right first time %, answered, rounds). Settings: daily time limit (no limit / 15 to 120 min), year level −/+, subjects (all 7), sound, games wait for missions. Changes go to `PT.family` + `PT.persist()`, then `PTPlatform.saveFamily()` when online.
- `parent/pin.js`: when `PTPlatform` exists **and is online**, the check asks for the grown-up PIN (`checkPin`). If `checkPin` returns `null`, or the platform is offline, the simple check is used. Adds "New pictures for Terry/Jackson" (a 3-picture chooser using `PTPlatform.state.pictures` → `resetPictures`) and "Change PIN" (`changePin`).
- `parent/timelimit.js`: `PT.hooks.tick` adds a minute to `save.daily.minutesPlayed` while a child is playing (not while the page is hidden, and not on the players, break or grown-ups screens). At the limit the child gets a gentle "Time for a break!" screen: everything is saved, a round or game in progress is allowed to finish and its result still shows, and the other child can still play.
- `learn/learn.css`: styles for the new screens.

## Tests

- `test/learn.test.js` (53): the question generator tests ported from `game.test.js` (all levels, arithmetic, sudoku, maze), bank and subject filtering, missions (3 different, stable per day, bonus paid once, reset next day), round rewards and levels, streaks across month and leap-year edges, the **arcade coin cap** (reaches the cap exactly, then nothing, resets the next day), best scores, games lock, **time-limit counting** (per child, 0 = no limit, daily reset), the tracing score, Fruit Smash rules, Snap decks, story data.
- `test/learn-shell.test.js` (6): every learn script loaded on the real shell in a VM. Checks the tile orders, that every game is registered for both banks, that the tick sends a child to the break screen only between activities, that new subjects are switched on for old settings, and the PIN fallback.
- `test/game.test.js` keeps its pet, shop and art tests, still run against the old files.
- `npm test`: 136 pass, 0 fail (after merging main).

Played in headless Chromium at 820x1180 and 390x844: hub, Missions, a full round to the result, tracing (a rough stroke is gently refused), a story and its question, the arcade, Fruit Smash, Snap, Meteor maths, Memory match, the adult check (hold), Grown-ups, and the break screen. No horizontal overflow and no page errors. The only console error is the 404 from the platform's `/api/health` check on the local server.

## Not built / open

- Backup listing and restore on the Grown-ups screen: `PTPlatform` has no helper for it yet (the API has the endpoints). Platform: please add `PTPlatform.backups()` / `restore(id)` and I'll add the buttons.
- Per-child read-aloud toggle on Grown-ups: not added. `PT.update` only changes the playing child's save.
- The old badges, stickers, Trophy hall, bank and lucky wheel (old `world.js`) are not ported. They are not mine; the `bank` quest goal should be called by whoever ports the bank.
- Stories are in a JS data file (`learn/stories-data.js`), because the shell only loads a fixed list of content files. They could move to `content/stories.json`.
- Rocket race and Bop it keep their gentle on-screen timers (score only, nothing lost). Remove them if that is still too much for Terry.
- Old saves: the shell's upgrade already carries learning levels and stats into `save.learning`, so earlier progress shows up.

## Needs from others / contract changes wanted

- **Shell (orchestrator):**
  - Add `"stories", "writing"` to both children's `subjects` in `defaultFamily()`. Until then `parent.js` switches them on once at sign-in when the list is exactly the old five-subject default. Side effect: if a grown-up turns off exactly those two, they come back.
  - Add a `PT.hooks.beforeGo` (or similar). `timelimit.js` wraps `PT.go` to redirect to the break screen; a hook would be cleaner.
  - Add a shared `PT.rollDay(save)` for `save.daily`. I zero `arcadeCoins` and `minutesPlayed` when `daily.day` changes (`PTLearn.rollDaily`). If another workstream moves `daily.day` on first without zeroing them, yesterday's arcade coins would carry over.
- **World:** progress calls use `PTWorld.progress(goal, amount, target)`: `school-round`, `subject-round` (target = subject, including `stories` and `writing`), `perfect-round`, `arcade-play` (target = game id) and `arcade-score` (amount = score, target = game id). New arcade game ids for quests: `x-smash`, `x-snap`.
- **Pets:** arcade games draw `art/<species.art.base>` for the active pet. If you want a different picture (e.g. the `happy` mood), say so.
- No contract changes needed. Learning uses only existing fields: `learning.*`, `daily.arcadeCoins`, `daily.minutesPlayed`, `learning.best` for story and game scores, and `learning.count.arcade/games/bonus/perfect`.

## Art, 13 Dec: new pet, snake (for the pets workstream)
- One of the boys asked for a snake. Base and paint mask are at public/art/pets/snake/base.png and mask.png (641 x 900), awaiting S.
- It needs a species entry in content/species.json. It has no arms or legs, but every outfit slot (head, eyes, neck, back) still fits.
- Suggested anchors, measured from the picture: head x 0.57 y 0.03 w 0.65; eyes x 0.57 y 0.20 w 0.5; neck x 0.55 y 0.38 w 0.3; back x 0.6 y 0.7 w 0.8.
- Its mask was made by hand, not with tools/art/make-mask.py: the tool picks the yellow belly as the main colour. The mask covers green hues only.
- Mood faces (hungry, excited) do not exist yet; the game falls back to the base.

## Art, 13 Dec: pet line-up change (for the pets workstream)
- S decided the five pets are now cat, dog, bunny, snake and lion. Fox and bear are dropped (one boy asked for a snake, the other for a lion).
- Please add snake and lion to content/species.json and take fox and bear out of what children can adopt. Their art stays under public/art/pets/fox and bear for now.
- Lion art is not made yet (S is making the base in Gemini); until it exists the game needs its placeholder.
- Lion base and mask now exist: public/art/pets/lion/base.png and mask.png (720 x 900), awaiting S. Mask made by hand (golden fur only; make-mask.py paints the mane and tummy too).
- Suggested lion anchors, measured from the picture: head x 0.5 y 0.03 w 0.55; eyes x 0.5 y 0.32 w 0.45; neck x 0.5 y 0.59 w 0.35; back x 0.5 y 0.65 w 0.7.
- 13 Dec: pet art style is changing to soft 3D (S's decision). The lion base is now the 3D one, 639 x 900; updated anchors: head x 0.5 y 0.02 w 0.5; eyes x 0.52 y 0.25 w 0.4; neck x 0.5 y 0.5 w 0.35; back x 0.5 y 0.6 w 0.7. Other pets' bases (and so their anchors) will be replaced as S makes them.
- 13 Dec: snake base is now the 3D one, 592 x 900; updated anchors: head x 0.47 y 0.02 w 0.6; eyes x 0.5 y 0.19 w 0.55; neck x 0.5 y 0.42 w 0.25; back x 0.5 y 0.75 w 0.9.
- 14 Dec: all five pets are now soft 3D bases: cat 581x900, dog 566x900, bunny 436x900, snake 592x900, lion 639x900. All except the snake stand hands-on-hips. Please re-measure the anchors in content/species.json (including "size") for cat, dog and bunny against the new pictures. The old cartoon mood faces were removed; the game falls back to the base until new moods exist.
