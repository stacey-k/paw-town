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
