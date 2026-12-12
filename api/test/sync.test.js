// The browser sync (public/js/sync.js) run in Node against the real Worker and a fake D1.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { world, root, PICS, saveFor, iso, T0 } from "../dev/harness.js";
import { handle } from "../index.js";

const require = createRequire(import.meta.url);

/** A fresh shell + sync, with fetch wired to the Worker (or to nothing, for offline). */
function browser(w, { offline = false } = {}) {
  const mem = {};
  globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  globalThis.PawSave = require(path.join(root, "public/js/save-v2.js"));
  for (const f of ["public/js/shell.js", "public/js/sync.js"]) delete require.cache[path.join(root, f)];
  const PT = require(path.join(root, "public/js/shell.js"));
  globalThis.PT = PT;
  PT.now = () => new Date(w.now);
  PT.loadSaves();
  globalThis.fetch = async (url, opts = {}) => {
    if (offline) throw new TypeError("network down");
    if (String(url).startsWith("content/")) return new Response(JSON.stringify(w.pictures));
    return handle(new Request(`http://paw.test${url}`, { method: opts.method, headers: opts.headers, body: opts.body }), w.env, w.now);
  };
  const Sync = require(path.join(root, "public/js/sync.js"));
  Sync.state.now = () => w.now;
  return { PT, Sync, t: Sync._test, mem };
}
async function familyReady() {
  const w = world();
  w.pictures = { pictures: [{ id: "moon", emoji: "🌙" }] };
  await w.setup();
  return w;
}

test("pick: later updatedAt wins, and a blank save on a new device never beats a real one", () => {
  const { t } = browser(world(), { offline: true });
  const real = saveFor("a", iso(T0), 40), blank = globalThis.PawSave.blankSave("a", "Terry", "🦊", new Date(T0 + 1000));
  assert.equal(t.pick(real, saveFor("a", iso(T0 + 5)), true), "server");
  assert.equal(t.pick(saveFor("a", iso(T0 + 5)), real, true), "local");
  assert.equal(t.pick(real, real, true), "same");
  assert.equal(t.pick(blank, real, false), "server", "new device");
  assert.equal(t.pick(real, null, false), "local");
  assert.ok(t.isBlank(blank));
  assert.ok(!t.isBlank(real));
});

test("offline: no API means local play, and the shell's own player screen", async () => {
  const { PT, Sync, t } = browser(world(), { offline: true });
  assert.equal(await t.probe(), false);
  assert.equal(Sync.online(), false);
  assert.match(PT.screens.players.render({}), /data-play="a"/);
  assert.equal(await Sync.checkPin("2512"), null, "no PIN known on this device yet");
});

test("the local npm start server (404 on /api/health) also counts as offline", async () => {
  const w = world();
  const { t } = browser(w);
  globalThis.fetch = async () => new Response("not found", { status: 404 });
  assert.equal(await t.probe(), false);
});

test("sign in with pictures, pull the server copy onto a new device, then push changes", async () => {
  const w = await familyReady();
  const token = await w.signIn("a");
  await w.call("PUT", "/api/save", saveFor("a", iso(T0 - 60000), 77), token);   // played on another device
  w.tick(6000);
  const { PT, Sync, t } = browser(w);
  await t.init();
  assert.equal(Sync.online(), true);
  assert.match(PT.screens.players.render({}), /data-pp-child="a"/);
  assert.equal(await t.signInWithPictures("a", ["moon", "moon", "moon"]), "wrong");
  assert.equal(await t.signInWithPictures("a", PICS.a), "ok");
  assert.equal(await t.pull("a"), "server");
  assert.equal(PT.saves.a.coins, 77);
  PT.child = "a";
  w.tick(6000);
  PT.addCoins(5);                                   // fires PT.hooks.save -> queue
  assert.equal(Sync.state.pending.a, true);
  assert.equal(await t.flush("a"), "sent");
  assert.equal((await w.call("GET", "/api/save", undefined, token)).body.coins, 82);
});

test("a stale push takes the newer server copy instead", async () => {
  const w = await familyReady();
  const { PT, t } = browser(w);
  await t.probe();
  await t.signInWithPictures("a", PICS.a);
  PT.saves.a.coins = 3; PT.saves.a.updatedAt = iso(T0 - 1000);
  const other = await w.signIn("a");
  await w.call("PUT", "/api/save", saveFor("a", iso(T0), 500), other);
  w.tick(6000);
  t.queue("a");
  assert.equal(await t.flush("a"), "took-newer");
  assert.equal(PT.saves.a.coins, 500);
});

test("checkPin: right, wrong, then works offline from what this device remembers", async () => {
  const w = await familyReady();
  const { Sync, t } = browser(w);
  await t.probe();
  assert.equal(await Sync.checkPin("0000"), false);
  assert.equal(Sync.lastPinError, "wrong");
  assert.equal(await Sync.checkPin("2512"), true);
  Sync.state.online = false;
  assert.equal(await Sync.checkPin("2512"), true);
  assert.equal(await Sync.checkPin("1111"), false);
});

test("grown-up family settings save to the server with the parent token", async () => {
  const w = await familyReady();
  const { PT, Sync, t } = browser(w);
  await t.probe();
  assert.equal(await Sync.saveFamily(), false, "needs the PIN first");
  await Sync.checkPin("2512");
  PT.family.children.a.dailyMinutes = 30;
  assert.equal(await Sync.saveFamily(), true);
  const child = await w.signIn("a");
  assert.equal((await w.call("GET", "/api/family", undefined, child)).body.children.a.dailyMinutes, 30);
});
