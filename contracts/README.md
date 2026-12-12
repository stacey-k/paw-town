# Contracts

The shared agreements every workstream builds against. They let agents work in parallel: as long as each side keeps to these, the pieces fit when merged.

| Contract | File | Starter content |
| --- | --- | --- |
| A child's save (version 2) | `save.schema.json` | `examples/save.v2.example.json` |
| Grown-up settings | `family.schema.json` | `examples/family.example.json` |
| Pet species, art and outfit anchors | `species.schema.json` | `../content/species.json` |
| Items (shop stock, prizes, things for pets and homes) | `items.schema.json` | `../content/items.json` |
| Characters (shopkeepers, quest giver) | `npcs.schema.json` | `../content/npcs.json` |
| Daily quests | `quests.schema.json` | `../content/quests.json` |
| Events such as Christmas | `events.schema.json` | `../content/events/christmas-2026.json` |
| Save API | `api.md` | (platform workstream) |

`npm test` checks every content file and example against its schema, and that references between them exist (a quest's reward item is a real item, an item's shop is a real NPC, and so on).

## Rules

- **Only the orchestrator changes a contract.** A workstream that needs a change asks for it; the change lands on `main` first, then every branch merges it in.
- **Add, don't break.** New optional fields are fine. Renaming or removing a field needs an upgrade step in `public/js/save-v2.js` (for saves) and a note here.
- **Content is data.** New items, quests, NPC lines and events are JSON edits, not code changes.
- **Provisional:** the shopkeeper and quest-giver names (Tilly, Bruno, Mabel, Pip the postie) are working names until S confirms them.

## Changes

- 2026-12-12: first version.
- 2026-12-12: save.shop.checkedAt (optional) for My shop sales; family settings carry version 1; shell firstScreen hook.
