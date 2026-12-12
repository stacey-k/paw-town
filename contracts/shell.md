# The shell (`public/js/shell.js`)

The one shared core. Every feature registers with the global `PT` instead of touching other files. Only the orchestrator changes this file; ask in `NOTES.md` if you need something added.

## Adding a feature

```js
// public/js/pets/pets.js  (add a <script> tag in index.html after shell.js, in your section)
PT.tile({ id: "pets", label: "My pets", icon: "🐾", screen: "pets", order: 10 });
PT.screen("pets", args => `<div class="top">${PT.backBtn()}${PT.coinsBar()}</div> ...`,
  (el, args) => { /* wire up your buttons */ });
```

Hub tile order: pets 10, town map 20, my shop 30, missions 40, arcade 50, Christmas 5 (shown only during the event), grown-ups 95.

## What PT gives you

| Need | Use |
| --- | --- |
| Show a screen | `PT.go(name, args)`, or a button with `data-go="name"` (and optional `data-args='{"id":1}'`) |
| Read text aloud | `PT.say(text)`; `PT.sayIfOn(text)` for text spoken on arrival; `PT.speakBtn(text)` for a 🔊 button |
| Sounds | `PT.sfx("tap" / "ok" / "no" / "coin" / "win")` |
| The playing child | `PT.child` ("a" or "b"), `PT.me()` (their save, read only) |
| Change the save | `PT.update(s => { ... })`: change `s` in place; it is stored and `updatedAt` set for you |
| Coins and items | `PT.addCoins(n)`, `PT.spend(n)` (false if they can't afford it), `PT.give("food:apple", 1)` (negative to remove), `PT.has(key)` |
| Content | `PT.content.species / items / npcs / quests / events`; `PT.item(key)`, `PT.npc(id)`, `PT.species(id)` |
| Grown-up settings | `PT.family` (contracts/family.schema.json); change it, then `PT.persist()` |
| Every minute | `PT.hooks.tick.push(now => ...)` (care decay, shop sales, time limits) |
| When a child signs in | `PT.hooks.signIn.push(child => ...)` (catch up care and sales since last visit) |
| Choose the first screen after sign-in | `PT.hooks.firstScreen.push(child => "screen-name" or { screen, args } or null)`; first non-null wins |
| After any save | `PT.hooks.save.push(save => ...)` (platform sync) |
| Dates | `PT.today()` gives "YYYY-MM-DD" in local time; `PT.now()` can be replaced in tests |
| Escaping | `PT.esc(text)` for anything a child typed (pet names, shop prices) |

## Rules

- Save shape changes only through the orchestrator (`contracts/save.schema.json` and `save-v2.js`).
- Never write to `localStorage` yourself; use `PT.update` / `PT.persist`.
- `body.can-speak` is set when the device can read aloud; 🔊 buttons can rely on it.
- Content files stay in `content/`; the dev server serves them at `/content/`, and the deploy copies them next to `public/`.
- Screens must work with no network: content is loaded once at start.
- The platform workstream replaces the "Who is playing?" screen with picture-password sign-in by re-registering `PT.screen("players", ...)` and calling `PT.signIn(child)` when the pictures match.

## Hooks added 12 Dec

- `PT.hooks.beforeGo.push((name, args) => "other-screen" or null)`: send the child somewhere else before a screen shows (the time limit uses it).
- `PT.rollDay()` runs on sign-in and every minute. Once a day it sets `save.daily.day` and zeroes `arcadeCoins` and `minutesPlayed`, then calls `PT.hooks.newDay` hooks with `(save, today)` inside the same update. Don't reset `daily` counters yourself.
