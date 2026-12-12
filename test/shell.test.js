"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");

function freshPT(stored = {}) {
  const mem = Object.assign({}, stored);
  globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  globalThis.PawSave = require(path.join(__dirname, "../public/js/save-v2.js"));
  const p = path.join(__dirname, "../public/js/shell.js");
  delete require.cache[p];
  return { PT: require(p), mem };
}

test("new players get blank v2 saves", () => {
  const { PT } = freshPT();
  assert.equal(PT.loadSaves(), "new");
  assert.equal(PT.saves.a.version, 2);
  assert.equal(PT.saves.b.profile.name, "Jackson");
});

test("an old Kiwi Quest save is upgraded and stored under the new key", () => {
  const old = { sound: false, lock: true, profiles: { a: { name: "Terry", coins: 40, stars: 9, pet: { sp: "dino", name: "Rex", paint: "sky" } }, b: { name: "Jackson", coins: 7 } } };
  const { PT, mem } = freshPT({ "kiwi-quest-v1": JSON.stringify(old) });
  assert.equal(PT.loadSaves(), "upgraded");
  assert.equal(PT.saves.a.coins, 40);
  assert.equal(PT.saves.a.pets[0].species, "dog");
  assert.equal(PT.family.sound, false);
  assert.ok(mem["paw-town-v2"]);
});

test("coins, spending and items go through the shell", () => {
  const { PT, mem } = freshPT();
  PT.loadSaves(); PT.child = "a";
  PT.addCoins(30);
  assert.equal(PT.spend(50), false);
  assert.equal(PT.spend(20), true);
  assert.equal(PT.me().coins, 10);
  PT.give("food:apple", 2); PT.give("food:apple", -2);
  assert.equal(PT.has("food:apple"), false);
  assert.equal(JSON.parse(mem["paw-town-v2"]).saves.a.coins, 10);
});

test("content loads from files and missing files are skipped", async () => {
  const { PT } = freshPT();
  const fs = require("node:fs");
  const fetcher = async p => { const f = path.join(__dirname, "..", p);
    return fs.existsSync(f) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(f, "utf8")) } : { ok: false }; };
  await PT.loadContent(fetcher);
  assert.equal(PT.content.species.length, 5);
  assert.ok(PT.item("hat:santa"));
  assert.equal(PT.content.events.length, 1);
});
