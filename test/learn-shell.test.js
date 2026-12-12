// The learning, arcade and grown-ups scripts loaded on the real shell (no browser): hub tiles, the time-limit
// tick and break screen, and new subjects switched on for older family settings.  Run with: npm test
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const PUB = path.join(__dirname, "..", "public");
const SCRIPTS = ["js/save-v2.js", "js/shell.js", "js/learn/questions.js", "js/learn/logic.js", "js/learn/ui.js", "js/learn/rounds.js",
  "js/learn/stories-data.js", "js/learn/stories.js", "js/learn/tracing.js", "js/arcade/arcade.js", "js/arcade/action.js", "js/arcade/puzzles.js",
  "js/arcade/match.js", "js/arcade/snap.js", "js/parent/timelimit.js", "js/parent/pin.js", "js/parent/parent.js"];

function game(now = "2026-12-25T09:00:00") {
  const mem = {};
  const ctx = vm.createContext({ console, setTimeout, clearTimeout, setInterval, Date, Math, JSON,
    localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } } });
  vm.runInContext("var window = globalThis;", ctx);
  for (const f of SCRIPTS) vm.runInContext(fs.readFileSync(path.join(PUB, f), "utf8"), ctx, { filename: f });
  const PT = ctx.PT;
  PT.now = () => new Date(now);
  PT.loadSaves();
  return { PT, ctx, mem };
}

test("index.html loads every learning script, and no longer the old game", () => {
  const html = fs.readFileSync(path.join(PUB, "index.html"), "utf8");
  for (const f of SCRIPTS.slice(2)) assert.ok(html.includes(`src="${f}"`), f);
  for (const old of ["js/questions.js", "js/core.js", "js/world.js", "js/arcade.js"]) assert.ok(!html.includes(`src="${old}"`), old);
  assert.ok(!fs.readFileSync(path.join(PUB, "js/boot.js"), "utf8").includes("PT.tile("), "the temporary classic tile is gone");
});

test("hub tiles: Missions 40, Arcade 50, Grown-ups 95", () => {
  const { PT } = game();
  const order = Object.fromEntries(PT.tiles.map(t => [t.id, t.order]));
  assert.deepStrictEqual(order, { missions: 40, arcade: 50, grownups: 95 });
  for (const t of PT.tiles) assert.ok(PT.screens[t.screen], t.screen);
  for (const s of ["round", "learn-result", "story", "story-read", "trace", "arcade-game", "break", "parent"]) assert.ok(PT.screens[s], s);
});

test("every arcade game is registered for each age bank", () => {
  const { ctx } = game();
  const A = ctx.PTArcade;
  for (const bank of ["a", "b"]) {
    const ids = A.list(bank).map(g => g.id);
    for (const id of ["x-meteor", "x-gates", "x-catch", "x-hop", "x-whack", "x-smash", "x-snap", `${bank}-mem`, `${bank}-maze`, `${bank}-rocket`]) assert.ok(ids.includes(id), bank + " " + id);
    assert.ok(A.list(bank).every(g => typeof A.makers[g.id] === "function"));
  }
});

test("the tick counts minutes for the playing child and sends them to a break at the limit", () => {
  const { PT, ctx, mem } = game();
  PT.family.children.a.dailyMinutes = 2;
  PT.signIn("a");
  assert.strictEqual(PT.current.name, "hub");
  ctx.PTTime.tick(PT.now());
  assert.strictEqual(PT.me().daily.minutesPlayed, 1);
  assert.strictEqual(PT.current.name, "hub");
  PT.go("round", { id: "a-count" });
  ctx.PTTime.tick(PT.now());
  assert.strictEqual(PT.me().daily.minutesPlayed, 2);
  assert.strictEqual(PT.current.name, "round", "a round in progress is allowed to finish");
  PT.go("learn-result", { title: "Great", line: "" });
  assert.strictEqual(PT.current.name, "learn-result", "the result still shows");
  PT.go("arcade");
  assert.strictEqual(PT.current.name, "break");
  PT.go("players");
  assert.strictEqual(PT.current.name, "players", "the other child can still play");
  ctx.PTTime.tick(PT.now());
  assert.strictEqual(JSON.parse(mem["paw-town-v2"]).saves.a.daily.minutesPlayed, 2, "no counting on the players screen");
  PT.signIn("b");
  assert.strictEqual(PT.current.name, "hub", "Jackson has no limit");
  PT.signIn("a");
  assert.strictEqual(PT.current.name, "break", "Terry is still on a break");
  PT.family.children.a.dailyMinutes = 30;
  PT.go("hub");
  assert.strictEqual(PT.current.name, "hub", "a grown-up gave more time");
});

test("story time and tracing are switched on once for settings from before they existed", () => {
  const { PT } = game();
  PT.family.children.b.subjects = ["maths", "spell"];
  PT.signIn("a");
  assert.ok(PT.family.children.a.subjects.includes("stories") && PT.family.children.a.subjects.includes("writing"));
  assert.deepStrictEqual(PT.family.children.b.subjects, ["maths", "spell"], "a list a grown-up changed is left alone");
});

test("the grown-up PIN is used when the platform is loaded, with the simple check as a fallback", () => {
  const { PT, ctx } = game();
  assert.strictEqual(ctx.PTPin.usePin(), false, "no platform: simple check");
  let online = false;
  ctx.PTPlatform = { online: () => online, checkPin: async () => null, state: { pictures: [] } };
  assert.strictEqual(ctx.PTPin.usePin(), false, "offline: simple check");
  online = true;
  assert.strictEqual(ctx.PTPin.usePin(), true);
  assert.match(ctx.PTPin.section(), /Change PIN/);
  ctx.PTPin.useSimple();
  assert.strictEqual(ctx.PTPin.usePin(), false);
  PT.signIn("a");
  PT.go("parent");
  assert.strictEqual(PT.current.name, "parent", "the screen renders even before the check (it then asks for the check)");
});
