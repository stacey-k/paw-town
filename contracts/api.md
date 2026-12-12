# Save API contract

The save API is a Cloudflare Worker at `/api/*` on the same address as the game. All bodies are JSON. The game keeps working from its copy in the browser and syncs in the background, so every call may fail and be retried.

## Sign in

`POST /api/signin`

```json
{ "child": "a", "pictures": ["moon", "apple", "boat"] }
```

- `child`: `a` (Terry) or `b` (Jackson), picked by tapping their pet on the sign-in screen.
- `pictures`: the three pictures tapped, in order, from the 9 shown. Picture ids are listed in `content/signin-pictures.json` (platform workstream).
- Success `200`: `{ "token": "<opaque>", "expires": "2027-01-11T00:00:00Z" }`. The token lasts 30 days and is stored in the browser.
- Wrong pictures `401`: `{ "error": "wrong-pictures" }`. After 5 wrong tries in 10 minutes, `429` for 10 minutes. The screen says "Not quite, try again" and never says which picture was wrong.
- Picture sequences are stored hashed, never in plain text.

## Load and save

All need `Authorization: Bearer <token>`.

- `GET /api/save` → `200` with the child's save (`contracts/save.schema.json`), or `404` when they have none yet.
- `PUT /api/save` with the whole save → `200 { "updatedAt": "..." }`.
  - The server rejects a save that fails the schema (`400` with the problems listed).
  - Conflicts: the save with the later `updatedAt` wins. The game sends its copy after every round, purchase or care action, and at most once every 5 seconds.
  - A dated backup of each save is kept once a day for 14 days.

## Grown-up settings

- `POST /api/parent` with `{ "pin": "1234" }` → `200 { "parentToken": "..." }`, valid 1 hour. Same lockout as sign-in.
- `GET /api/family` (child or parent token) → the family settings (`contracts/family.schema.json`). Children need it to apply the time limit and subjects.
- `PUT /api/family` (parent token only) → `200`.
- `POST /api/parent/pictures` (parent token) with `{ "child": "a", "pictures": [...] }` resets a child's picture password.
- `POST /api/parent/pin` (parent token) with `{ "pin": "...." }` changes the PIN.

## January additions

- `GET /api/visit/:child`: read-only view of the other child's pet home (pets, room, furniture).
- `POST /api/gift`: `{ "to": "b", "coins": 20, "item": "food:apple" }`, checked against the family gift rules; arrives in the other child's save as a present to open.

## Privacy

The database holds first names, picture-password hashes, the PIN hash, saves and family settings. No emails, photos, locations or tracking. Nothing is shared with third parties.
