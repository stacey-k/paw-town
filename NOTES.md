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

- **Orchestrator / platform, `server.js`: content isn't served.** The shell fetches `content/*.json` but `server.js` only serves `public/`, so with `npm start` every content file 404s, the species and items lists are empty, and the pet screens (and anything using content) have nothing to show. For my browser checks I served `content/` through the test browser. Fix: serve `/content/` from the repo's `content/` folder (or copy/link it into `public/`), and make sure the Cloudflare deploy includes it.
- **Shell:** the `can-speak` body class that shows 🔊 buttons is only set in legacy `world.js`. When `world.js` is split up, the shell should set it.
- **World (W):** I call `PTWorld.progress(goal, 1)` with `feed`, `play`, `bath`, `sleep`. Nothing for `buy` (shops) from here.
- **Shops / economy:** shops should `PT.give()` items; the bag and pickers read the inventory directly. Selling paints that kids keep forever means paint prices are one-off.

## Contract changes wanted

None needed. Optional nice-to-have: an `anchor` field on wearable items (e.g. capes on `back`), since `extra` items currently always go on the `neck` anchor.
