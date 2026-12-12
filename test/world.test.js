"use strict";
// World workstream (ws/world): daily quests, NPC shop buying, My shop sales.
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const fs = require("node:fs");

const ROOT = path.join(__dirname, "..");
const L = require(path.join(ROOT, "public/js/world/logic.js"));
const readJSON = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const quests = readJSON("content/quests.json");

/** A fresh shell with content loaded and the world files on top, with child `child` signed in. */
function freshWorld(child = "a", today = "2026-12-12T10:00:00") {
  const mem = {};
  globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  globalThis.PawSave = require(path.join(ROOT, "public/js/save-v2.js"));
  const files = ["shell.js", "world/logic.js", "world/ui.js", "world/quests.js", "world/shops.js", "world/myshop.js", "world/map.js"]
    .map(f => path.join(ROOT, "public/js", f));
  files.forEach(f => delete require.cache[f]);
  delete globalThis.PTWorld; delete globalThis.PTWorldLogic;
  const PT = require(files[0]);
  globalThis.PT = PT;
  globalThis.PTWorldLogic = require(files[1]);
  files.slice(2).forEach(f => require(f));
  PT.now = () => new Date(today);
  PT.content.species = readJSON("content/species.json").species;
  PT.content.items = readJSON("content/items.json").items;
  PT.content.npcs = readJSON("content/npcs.json").npcs;
  PT.content.quests = quests;
  PT.content.events = [readJSON("content/events/christmas-2026.json")];
  PT.loadSaves();
  PT.family.sound = false;
  PT.child = child;
  PT.hooks.signIn.forEach(h => h(child));
  return { PT, W: globalThis.PTWorld };
}

/* ---------- quest picking ---------- */
test("quest picks are the same for the same day and child", () => {
  const one = L.pickQuests(quests, "a", "2026-12-25");
  assert.deepEqual(L.pickQuests(quests, "a", "2026-12-25"), one);
  assert.equal(one.length, quests.perDay);
  assert.equal(new Set(one).size, one.length, "no repeats");
});

test("quest picks change across days", () => {
  const days = ["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"];
  const sets = new Set(days.map(d => L.pickQuests(quests, "b", d).join(",")));
  assert.ok(sets.size > 1);
});

test("quest picks respect ages: Terry never gets Jackson-only quests, and back", () => {
  const forA = new Set(quests.quests.filter(q => q.ages.includes("a")).map(q => q.id));
  const forB = new Set(quests.quests.filter(q => q.ages.includes("b")).map(q => q.id));
  for (let d = 1; d <= 31; d++) {
    const day = `2026-12-${String(d).padStart(2, "0")}`;
    L.pickQuests(quests, "a", day).forEach(id => assert.ok(forA.has(id), `${id} is not for Terry`));
    L.pickQuests(quests, "b", day).forEach(id => assert.ok(forB.has(id), `${id} is not for Jackson`));
  }
});

test("questsForDay keeps today's quests and replaces yesterday's", () => {
  const today = L.questsForDay(null, quests, "a", "2026-12-12");
  today.active[0].progress = 1;
  assert.equal(L.questsForDay(today, quests, "a", "2026-12-12"), today);
  const next = L.questsForDay(today, quests, "a", "2026-12-13");
  assert.equal(next.day, "2026-12-13");
  assert.ok(next.active.every(a => a.progress === 0 && !a.claimed));
});

/* ---------- progress and claiming ---------- */
const mini = { version: 1, perDay: 3, quests: [
  { id: "maths-2", giver: "quest-giver", ask: "Do {count} maths rounds", goal: "subject-round", target: "maths", count: 2, reward: { coins: 15 }, ages: ["a"] },
  { id: "meteor-5", giver: "quest-giver", ask: "Score {count}", goal: "arcade-score", target: "x-meteor", count: 5, reward: { coins: 15, items: ["food:apple"] }, ages: ["a"] },
  { id: "feed-2", giver: "quest-giver", ask: "Feed {count}", goal: "feed", count: 2, reward: { coins: 10, xp: 5 }, ages: ["a"] }] };
const miniDay = () => ({ day: "2026-12-12", active: mini.quests.map(q => ({ id: q.id, progress: 0, claimed: false })) });

test("progress only counts the right goal and target, and caps at the count", () => {
  const qs = miniDay();
  assert.deepEqual(L.applyProgress(qs, mini, "subject-round", 1, "spell"), []);
  assert.equal(qs.active[0].progress, 0);
  assert.deepEqual(L.applyProgress(qs, mini, "subject-round", 1, "maths"), []);
  assert.deepEqual(L.applyProgress(qs, mini, "subject-round", 5, "maths"), ["maths-2"]);
  assert.equal(qs.active[0].progress, 2);
  assert.deepEqual(L.applyProgress(qs, mini, "subject-round", 1, "maths"), [], "a finished quest does not finish twice");
});

test("arcade-score keeps the best score instead of adding", () => {
  const qs = miniDay();
  L.applyProgress(qs, mini, "arcade-score", 3, "x-meteor");
  L.applyProgress(qs, mini, "arcade-score", 2, "x-meteor");
  assert.equal(qs.active[1].progress, 3);
  assert.deepEqual(L.applyProgress(qs, mini, "arcade-score", 7, "x-meteor"), ["meteor-5"]);
});

test("claiming gives the reward once, and only when finished", () => {
  const qs = miniDay();
  assert.equal(L.claimQuest(qs, mini, "feed-2"), null);
  L.applyProgress(qs, mini, "feed", 2);
  assert.deepEqual(L.claimQuest(qs, mini, "feed-2"), { coins: 10, items: [], xp: 5 });
  assert.equal(L.claimQuest(qs, mini, "feed-2"), null);
  assert.equal(L.askText(mini.quests[0]), "Do 2 maths rounds");
});

test("PTWorld.progress and claim change the child's save and pay out", () => {
  const { PT, W } = freshWorld("a");
  const s = PT.me();
  assert.equal(s.quests.day, "2026-12-12");
  assert.equal(s.quests.active.length, quests.perDay);
  const first = quests.quests.find(q => q.id === s.quests.active[0].id);
  const done = W.progress(first.goal, first.count, first.target);
  assert.ok(done.includes(first.id));
  assert.equal(W.questsToClaim(), 1);
  const coins = PT.me().coins;
  const r = W.claim(first.id);
  assert.equal(PT.me().coins, coins + first.reward.coins);
  (r.items || []).forEach(k => assert.ok(PT.has(k)));
  assert.equal(W.claim(first.id), null);
  assert.equal(W.questsToClaim(), 0);
});

/* ---------- NPC shops ---------- */
test("buying with too few coins fails cleanly and changes nothing", () => {
  const { PT, W } = freshWorld("b");
  PT.addCoins(4);
  const before = JSON.stringify(PT.me().inventory);
  const r = W.buy("general-store", "food:apple");   // costs 5
  assert.equal(r.ok, false);
  assert.equal(r.reason, "short");
  assert.equal(r.need, 1);
  assert.equal(PT.me().coins, 4);
  assert.equal(JSON.stringify(PT.me().inventory), before);
});

test("buying with enough coins takes the content price and gives the item", () => {
  const { PT, W } = freshWorld("b");
  PT.addCoins(20);
  assert.deepEqual(W.buy("general-store", "food:sandwich"), { ok: true });
  assert.equal(PT.me().coins, 12);
  assert.ok(PT.has("food:sandwich"));
  assert.equal(W.buy("home-shop", "food:sandwich").reason, "not-sold", "Mabel does not sell sandwiches");
  assert.equal(W.buy("general-store", "nope:x").reason, "unknown");
});

test("shops sell their own priced items; event items only during the event", () => {
  const items = readJSON("content/items.json").items, npcs = readJSON("content/npcs.json").npcs;
  const ev = readJSON("content/events/christmas-2026.json");
  const tilly = npcs.find(n => n.id === "general-store");
  const stock = L.shopStock(tilly, items, npcs, null);
  assert.ok(stock.length > 0 && stock.every(i => i.shop === "general-store" && i.price > 0));
  assert.equal(L.activeEvent([ev], "2026-12-12"), null);
  assert.equal(L.activeEvent([ev], "2026-12-25"), ev);
  const priced = items.map(i => i.key === "hat:santa" ? Object.assign({}, i, { price: 40 }) : i);
  const bruno = npcs.find(n => n.id === "outfit-shop");
  assert.ok(!L.shopStock(bruno, priced, npcs, null).some(i => i.key === "hat:santa"));
  assert.ok(L.shopStock(bruno, priced, npcs, ev).some(i => i.key === "hat:santa"));
});

/* ---------- My shop ---------- */
const lookup = key => ({ "food:apple": { key: "food:apple", price: 5 }, "hat:crown": { key: "hat:crown", price: 220 } }[key]);

test("cheaper prices sell more often", () => {
  assert.ok(L.buyChance(4, 5) > L.buyChance(5, 5));
  assert.ok(L.buyChance(5, 5) > L.buyChance(8, 5));
  assert.equal(L.buyChance(100, 5), L.SETTINGS.myShop.overChance);
  assert.equal(L.basePrice({ price: 0 }), L.SETTINGS.myShop.prizeBasePrice);
});

test("catch-up steps follow the clock and stop at the cap", () => {
  const set = L.SETTINGS.myShop;
  assert.equal(L.stepsIn(0), 0);
  assert.equal(L.stepsIn(set.stepMinutes * 60000 * 3 + 1000), 3);
  assert.equal(L.stepsIn(1000 * 3600 * 24 * 7), set.maxCatchUpHours * 60 / set.stepMinutes);
});

test("sale catch-up maths is repeatable with a fixed seed", () => {
  const make = () => ({ open: true, till: 0, stock: [{ item: "food:apple", price: 5, count: 10 }, { item: "hat:crown", price: 2000, count: 1 }] });
  const a = make(), b = make();
  const soldA = L.runSales(a, 24, lookup, L.seededRandom(42));
  const soldB = L.runSales(b, 24, lookup, L.seededRandom(42));
  assert.deepEqual(soldA, soldB);
  assert.ok(soldA.length > 0);
  const total = soldA.reduce((n, x) => n + x.price, 0);
  assert.equal(a.till, total, "every sale lands in the till");
  const left = (a.stock.find(l => l.item === "food:apple") || { count: 0 }).count;
  assert.equal(left, 10 - soldA.filter(x => x.item === "food:apple").length);
});

test("a closed shop or empty shelf sells nothing, and a sold-out line leaves the shelf", () => {
  const closed = { open: false, till: 0, stock: [{ item: "food:apple", price: 1, count: 3 }] };
  assert.deepEqual(L.runSales(closed, 100, lookup, L.seededRandom(1)), []);
  const one = { open: true, till: 0, stock: [{ item: "food:apple", price: 1, count: 1 }] };
  const sold = L.runSales(one, 100, lookup, L.seededRandom(1));
  assert.equal(sold.length, 1);
  assert.equal(one.stock.length, 0);
  assert.equal(one.till, 1);
});

test("My shop: stock, price, sell over time, collect the till", () => {
  const { PT, W } = freshWorld("b");
  PT.give("food:apple", 3);
  PT.give("hat:santa", 1);
  W.ensureShop();
  assert.equal(W.stockItem("food:apple"), "");
  assert.equal(W.stockItem("food:apple"), "");
  assert.equal(PT.me().inventory["food:apple"], 1);
  assert.deepEqual(PT.me().shop.stock, [{ item: "food:apple", price: 5, count: 2 }]);
  assert.equal(W.stockItem("hat:santa"), "keep", "Christmas presents stay safe");
  assert.equal(W.stockItem("toy:ball"), "none");
  W.setPrice("food:apple", -5);
  assert.equal(PT.me().shop.stock[0].price, 1, "never below 1");
  W.setPrice("food:apple", 3);
  assert.equal(PT.me().shop.stock[0].price, 4);
  assert.ok(W.unstockItem("food:apple"));
  assert.equal(PT.me().inventory["food:apple"], 2);
  // an hour later, with a random maker that always says yes
  const later = new Date(PT.now().getTime() + 3600 * 1000);
  const sold = W.catchUpSales(later, () => 0);
  assert.equal(sold.length, 1);
  assert.equal(PT.me().shop.till, 4);
  assert.equal(PT.me().shop.stock.length, 0);
  const coins = PT.me().coins;
  assert.equal(W.collectTill(), 4);
  assert.equal(PT.me().coins, coins + 4);
  assert.equal(PT.me().shop.till, 0);
});

test("world files stay under 400 lines", () => {
  const dir = path.join(ROOT, "public/js/world");
  for (const f of fs.readdirSync(dir)) {
    const n = fs.readFileSync(path.join(dir, f), "utf8").split("\n").length;
    assert.ok(n <= 400, `${f} has ${n} lines`);
  }
});
