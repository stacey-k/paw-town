import test from "node:test";
import assert from "node:assert/strict";
import { world, saveFor, iso, T0, DAY } from "../dev/harness.js";

test("a save goes up and comes back the same", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  const s = saveFor("a", iso(T0), 42);
  const put = await w.call("PUT", "/api/save", s, token);
  assert.equal(put.status, 200);
  assert.equal(put.body.updatedAt, s.updatedAt);
  const got = await w.call("GET", "/api/save", undefined, token);
  assert.equal(got.status, 200);
  assert.deepEqual(got.body, s);
});

test("each child only sees and writes their own save", async () => {
  const w = world();
  await w.setup();
  const a = await w.signIn("a"), b = await w.signIn("b");
  await w.call("PUT", "/api/save", saveFor("a", iso(T0), 5), a);
  assert.equal((await w.call("GET", "/api/save", undefined, b)).status, 404);
  assert.equal((await w.call("PUT", "/api/save", saveFor("a", iso(T0 + 1), 9), b)).body.error, "wrong-child");
});

test("an older save is rejected and the newer one is sent back", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  await w.call("PUT", "/api/save", saveFor("a", iso(T0), 50), token);
  w.tick(6000);
  const stale = await w.call("PUT", "/api/save", saveFor("a", iso(T0 - 60000), 3), token);
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error, "stale");
  assert.equal(stale.body.save.coins, 50);
  assert.equal((await w.call("GET", "/api/save", undefined, token)).body.coins, 50);
});

test("sending the same save twice is fine", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  const s = saveFor("a", iso(T0));
  await w.call("PUT", "/api/save", s, token);
  assert.equal((await w.call("PUT", "/api/save", s, token)).status, 200);
});

test("a save that breaks the contract is refused with the problems listed", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  const bad = saveFor("a", iso(T0));
  bad.coins = -5; bad.surprise = true;
  const r = await w.call("PUT", "/api/save", bad, token);
  assert.equal(r.status, 400);
  assert.equal(r.body.error, "bad-save");
  assert.ok(r.body.problems.some(p => p.includes("coins")));
  assert.ok(r.body.problems.some(p => p.includes("surprise")));
  assert.equal((await w.call("PUT", "/api/save", "not an object", token)).status, 400);
});

test("saves closer than 5 seconds apart are turned away (429), then accepted", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  await w.call("PUT", "/api/save", saveFor("a", iso(T0), 1), token);
  w.tick(2000);
  const soon = await w.call("PUT", "/api/save", saveFor("a", iso(w.now), 2), token);
  assert.equal(soon.status, 429);
  assert.equal(soon.body.retryAfter, 3);
  w.tick(3000);
  assert.equal((await w.call("PUT", "/api/save", saveFor("a", iso(w.now), 3), token)).status, 200);
});

test("a save from a device whose clock runs fast cannot win forever", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  const r = await w.call("PUT", "/api/save", saveFor("a", iso(T0 + 365 * DAY)), token);
  assert.equal(r.body.updatedAt, iso(T0));
});

test("one backup a day is kept for 14 days, older ones are removed", async () => {
  const w = world();
  const parent = await w.setup();
  for (let d = 0; d < 20; d++) {
    const token = await w.signIn("a");
    await w.call("PUT", "/api/save", saveFor("a", iso(w.now), d), token);
    w.tick(10000);
    await w.call("PUT", "/api/save", saveFor("a", iso(w.now), d + 100), token);   // second save that day: no new backup
    w.tick(DAY - 10000);
  }
  const list = await w.call("GET", "/api/parent/backups?child=a", undefined, parent);
  assert.equal(list.status, 401, "parent token from setup has expired after 20 days");
  const fresh = (await w.call("POST", "/api/parent", { pin: "2512" })).body.parentToken;
  const days = (await w.call("GET", "/api/parent/backups?child=a", undefined, fresh)).body.days;
  assert.equal(days.length, 14);
  assert.equal(days[0], "2027-01-08");
  assert.equal(days[13], "2026-12-26");
});

test("a grown-up can restore a backup, and it wins over the devices", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  await w.call("PUT", "/api/save", saveFor("a", iso(w.now), 80), token);           // day 1: backup holds 80
  w.tick(DAY);
  await w.call("PUT", "/api/save", saveFor("a", iso(w.now), 0), token);            // day 2: oops, coins lost
  const parent = (await w.call("POST", "/api/parent", { pin: "2512" })).body.parentToken;
  const day = iso(T0).slice(0, 10);
  w.tick(1000);
  const r = await w.call("POST", "/api/parent/restore", { child: "a", day }, parent);
  assert.equal(r.status, 200);
  assert.equal((await w.call("GET", "/api/save", undefined, token)).body.coins, 80);
  w.tick(6000);
  const device = await w.call("PUT", "/api/save", saveFor("a", iso(T0 + DAY), 0), token);
  assert.equal(device.status, 409, "the device's older copy loses to the restored save");
});

test("family settings: children can read, only a grown-up can change, and they must fit the contract", async () => {
  const w = world();
  const parent = await w.setup();
  const child = await w.signIn("b");
  const fam = (await w.call("GET", "/api/family", undefined, child)).body;
  assert.equal(fam.version, 1);
  fam.children.b.dailyMinutes = 45;
  assert.equal((await w.call("PUT", "/api/family", fam, child)).status, 401);
  assert.equal((await w.call("PUT", "/api/family", fam, parent)).status, 200);
  assert.equal((await w.call("GET", "/api/family", undefined, child)).body.children.b.dailyMinutes, 45);
  fam.children.b.dailyMinutes = 9999;
  assert.equal((await w.call("PUT", "/api/family", fam, parent)).status, 400);
});

test("unknown paths and wrong methods get clear errors", async () => {
  const w = world();
  assert.equal((await w.call("GET", "/api/nope")).status, 404);
  assert.equal((await w.call("DELETE", "/api/save")).status, 405);
});
