// Checks every content file and save against its contract, and that cross-references line up.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const { check } = require("./helpers/schema.js");
const { blankSave, upgradeSave } = require("../public/js/save-v2.js");
const root = path.join(__dirname, "..");
const load = p => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const schema = n => load(`contracts/${n}.schema.json`);
const fits = (s, v, label) => { const e = check(s, v); assert.deepStrictEqual(e, [], `${label}:\n  ${e.slice(0, 8).join("\n  ")}`); };

test("content files fit their contracts", () => {
  fits(schema("species"), load("content/species.json"), "species.json");
  fits(schema("items"), load("content/items.json"), "items.json");
  fits(schema("npcs"), load("content/npcs.json"), "npcs.json");
  fits(schema("quests"), load("content/quests.json"), "quests.json");
  for (const f of fs.readdirSync(path.join(root, "content/events"))) fits(schema("events"), load(`content/events/${f}`), f);
  fits(schema("family"), load("contracts/examples/family.example.json"), "family example");
  fits(schema("save"), load("contracts/examples/save.v2.example.json"), "save example");
});

test("cross-references point at things that exist", () => {
  const items = new Set(load("content/items.json").items.map(i => i.key));
  const npcs = load("content/npcs.json").npcs, npcIds = new Set(npcs.map(n => n.id));
  for (const i of load("content/items.json").items) if (i.shop) assert.ok(npcIds.has(i.shop), `${i.key} sold by unknown NPC ${i.shop}`);
  for (const q of load("content/quests.json").quests) {
    assert.ok(npcIds.has(q.giver), `${q.id}: unknown giver ${q.giver}`);
    for (const it of q.reward.items || []) assert.ok(items.has(it), `${q.id}: unknown reward ${it}`);
  }
  for (const f of fs.readdirSync(path.join(root, "content/events"))) {
    const e = load(`content/events/${f}`);
    assert.ok(e.start <= e.end, `${e.id}: starts after it ends`);
    for (const d of e.days) {
      assert.ok(d.day >= e.start && d.day <= e.end, `${e.id}: ${d.day} outside the event`);
      for (const it of d.prize.items || []) assert.ok(items.has(it), `${e.id}: unknown prize ${it}`);
    }
    for (const it of e.shopItems || []) assert.ok(items.has(it), `${e.id}: unknown shop item ${it}`);
  }
  const ids = load("content/species.json").species.map(s => s.id);
  assert.strictEqual(new Set(ids).size, ids.length, "species ids are unique");
  assert.strictEqual(new Set(items).size, load("content/items.json").items.length, "item keys are unique");
});

test("every NPC line and quest can be read aloud in one breath", () => {
  for (const n of load("content/npcs.json").npcs) for (const lines of Object.values(n.lines)) for (const l of lines) assert.ok(l.length <= 120, l);
  for (const q of load("content/quests.json").quests) assert.ok(q.ask.length <= 120, q.ask);
});

test("a new save fits the contract", () => {
  fits(schema("save"), blankSave("a", "Terry", "🦊"), "blank save");
});

test("today's saves upgrade to version 2 without losing anything", () => {
  const v1 = { name: "Jackson", face: "🦖", stars: 42, coins: 130, levels: { "b-pm": 3 }, best: { "x-meteor": 9 }, day: "2026-12-10", done: { "b-pm": true }, bonus: false,
    rounds: 12, streak: 3, last: "2026-12-10", count: { maths: 5, perfect: 2 }, stats: { maths: [20, 25] }, own: { "hat:bow": true, "toy:yoyo": true, "furn:plant": true },
    fed: "2026-12-10", read: false, bank: 50, bankDay: "2026-12-09", spin: "2026-12-10", inv: { apple: 2, cake: 1 }, played: { yoyo: "2026-12-10" }, arc: { day: "2026-12-10", coins: 18 },
    pet: { name: "Zap", sp: "dino", paint: "sunshine", hat: "bow", eyes: "", extra: "", room: "meadow", hunger: 85, joy: 100, xp: 30, furn: ["plant"] } };
  const v2 = upgradeSave(v1, "b", new Date("2026-12-12T00:00:00Z"));
  fits(schema("save"), v2, "upgraded save");
  assert.strictEqual(v2.coins, 130); assert.strictEqual(v2.stars, 42); assert.strictEqual(v2.bank, 50);
  assert.strictEqual(v2.pets[0].name, "Zap"); assert.strictEqual(v2.pets[0].species, "dog"); assert.strictEqual(v2.pets[0].outfit.hat, "bow");
  assert.strictEqual(v2.inventory["food:apple"], 2); assert.strictEqual(v2.inventory["hat:bow"], 1);
  assert.strictEqual(v2.learning.levels["b-pm"], 3); assert.deepStrictEqual(v2.learning.stats.maths, [20, 25]);
  assert.strictEqual(v2.daily.arcadeCoins, 18);
  assert.strictEqual(upgradeSave(v2, "b"), v2, "a version 2 save is left alone");
  fits(schema("save"), upgradeSave({}, "a"), "upgrade of an empty save");
});
