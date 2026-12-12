import test from "node:test";
import assert from "node:assert/strict";
import { world, PICS, MIN, DAY } from "../dev/harness.js";

test("health says whether the family is set up", async () => {
  const w = world();
  assert.deepEqual((await w.call("GET", "/api/health")).body, { app: "paw-town", api: 1, setup: false, setupCode: false });
  await w.setup();
  assert.equal((await w.call("GET", "/api/health")).body.setup, true);
});

test("setup happens once, and needs the setup code when one is configured", async () => {
  const w = world({ SETUP_CODE: "kiwi-77" });
  const body = { pin: "2512", pictures: PICS };
  assert.equal((await w.call("POST", "/api/setup", body)).status, 403);
  const ok = await w.call("POST", "/api/setup", { ...body, code: "kiwi-77" });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.parentToken);
  assert.equal((await w.call("POST", "/api/setup", { ...body, code: "kiwi-77" })).status, 409);
});

test("setup refuses a bad PIN or pictures that are not on the sign-in screen", async () => {
  const w = world();
  assert.equal((await w.call("POST", "/api/setup", { pin: "12", pictures: PICS })).status, 400);
  assert.equal((await w.call("POST", "/api/setup", { pin: "1234", pictures: { a: ["moon", "x", "boat"], b: PICS.b } })).status, 400);
});

test("picture passwords are stored hashed, never in plain text", async () => {
  const w = world();
  await w.setup();
  const rows = (await w.env.DB.prepare("SELECT * FROM pictures").all()).results;
  assert.equal(rows.length, 2);
  for (const r of rows) assert.ok(!/moon|apple|boat|star|cake/.test(JSON.stringify(r)));
  const fam = await w.env.DB.prepare("SELECT pin_hash FROM family").first();
  assert.notEqual(fam.pin_hash, "2512");
});

test("sign-in works with the right pictures in the right order", async () => {
  const w = world();
  await w.setup();
  const r = await w.call("POST", "/api/signin", { child: "a", pictures: PICS.a });
  assert.equal(r.status, 200);
  assert.ok(r.body.token.length > 30);
  assert.equal(Date.parse(r.body.expires), w.now + 30 * DAY);
});

test("sign-in fails with wrong pictures, wrong order, or the other child's pictures", async () => {
  const w = world();
  await w.setup();
  for (const pictures of [["moon", "apple", "cake"], ["boat", "apple", "moon"], PICS.b, ["moon", "apple"]]) {
    const r = await w.call("POST", "/api/signin", { child: "a", pictures });
    assert.equal(r.status, 401);
    assert.deepEqual(r.body, { error: "wrong-pictures" });
  }
});

test("5 wrong tries in 10 minutes locks sign-in for 10 minutes, even with the right pictures", async () => {
  const w = world();
  await w.setup();
  const wrong = { child: "a", pictures: ["cake", "cake", "cake"] };
  for (let i = 0; i < 5; i++) { assert.equal((await w.call("POST", "/api/signin", wrong)).status, 401); w.tick(MIN); }
  const locked = await w.call("POST", "/api/signin", { child: "a", pictures: PICS.a });
  assert.equal(locked.status, 429);
  assert.ok(locked.body.retryAfter > 0);
  assert.equal((await w.call("POST", "/api/signin", { child: "b", pictures: PICS.b })).status, 200, "the other child is not locked");
  w.tick(10 * MIN);
  assert.equal((await w.call("POST", "/api/signin", { child: "a", pictures: PICS.a })).status, 200);
});

test("wrong tries spread over more than 10 minutes do not lock", async () => {
  const w = world();
  await w.setup();
  for (let i = 0; i < 8; i++) { await w.call("POST", "/api/signin", { child: "a", pictures: ["cake", "cake", "cake"] }); w.tick(3 * MIN); }
  assert.equal((await w.call("POST", "/api/signin", { child: "a", pictures: PICS.a })).status, 200);
});

test("a child token stops working after 30 days", async () => {
  const w = world();
  await w.setup();
  const token = await w.signIn("a");
  w.tick(29 * DAY);
  assert.equal((await w.call("GET", "/api/save", undefined, token)).status, 404, "still valid: no save yet");
  w.tick(DAY + 1);
  assert.equal((await w.call("GET", "/api/save", undefined, token)).status, 401);
});

test("no token, a made-up token, or a parent token cannot read a child's save", async () => {
  const w = world();
  const parent = await w.setup();
  assert.equal((await w.call("GET", "/api/save")).status, 401);
  assert.equal((await w.call("GET", "/api/save", undefined, "made-up")).status, 401);
  assert.equal((await w.call("GET", "/api/save", undefined, parent)).status, 401);
});

test("parent PIN gives a 1-hour parent token; wrong PINs lock like pictures", async () => {
  const w = world();
  await w.setup();
  const ok = await w.call("POST", "/api/parent", { pin: "2512" });
  assert.equal(ok.status, 200);
  assert.equal((await w.call("GET", "/api/family", undefined, ok.body.parentToken)).status, 200);
  w.tick(61 * MIN);
  assert.equal((await w.call("GET", "/api/family", undefined, ok.body.parentToken)).status, 401, "expired after an hour");
  for (let i = 0; i < 5; i++) assert.equal((await w.call("POST", "/api/parent", { pin: "0000" })).status, 401);
  assert.equal((await w.call("POST", "/api/parent", { pin: "2512" })).status, 429);
});

test("parent can change the PIN and reset a child's pictures", async () => {
  const w = world();
  const parent = await w.setup();
  const oldToken = await w.signIn("b");
  assert.equal((await w.call("POST", "/api/parent/pin", { pin: "9999" }, parent)).status, 200);
  assert.equal((await w.call("POST", "/api/parent", { pin: "2512" })).status, 401);
  assert.equal((await w.call("POST", "/api/parent", { pin: "9999" })).status, 200);
  const fresh = ["tree", "car", "ball"];
  assert.equal((await w.call("POST", "/api/parent/pictures", { child: "b", pictures: fresh }, parent)).status, 200);
  assert.equal((await w.call("POST", "/api/signin", { child: "b", pictures: PICS.b })).status, 401);
  assert.equal((await w.call("POST", "/api/signin", { child: "b", pictures: fresh })).status, 200);
  assert.equal((await w.call("GET", "/api/family", undefined, oldToken)).status, 401, "old sign-ins end after a reset");
  const child = await w.signIn("a");
  assert.equal((await w.call("POST", "/api/parent/pin", { pin: "1111" }, child)).status, 401, "children cannot change the PIN");
});
