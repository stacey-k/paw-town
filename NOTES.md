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
