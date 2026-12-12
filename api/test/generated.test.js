import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { buildGenerated } from "../dev/build.js";
import { check } from "../schema-check.js";
import { root, load } from "../dev/harness.js";
import { defaultFamily } from "../index.js";

test("api/generated.js matches the contracts, schema.sql and sign-in pictures (run node api/dev/build.js)", () => {
  assert.equal(readFileSync(path.join(root, "api/generated.js"), "utf8"), buildGenerated());
});

test("the Worker's schema checker gives the same answers as test/helpers/schema.js", () => {
  const ref = createRequire(import.meta.url)("../../test/helpers/schema.js").check;
  const saveS = load("contracts/save.schema.json"), famS = load("contracts/family.schema.json");
  const good = load("contracts/examples/save.v2.example.json");
  const cases = [good, { ...good, coins: -1 }, { ...good, child: "c", extra: 1 }, { ...good, pets: "x" }, {}, null, [],
    { ...good, updatedAt: "yesterday" }, { ...good, profile: { name: "", face: "x", readAloud: 1 } }];
  for (const c of cases) assert.deepEqual(check(saveS, c), ref(saveS, c));
  assert.deepEqual(check(famS, defaultFamily()), []);
  assert.deepEqual(check(famS, load("contracts/examples/family.example.json")), []);
});

test("sign-in pictures: 9 different ids, each with a picture", () => {
  const pics = load("content/signin-pictures.json").pictures;
  assert.equal(pics.length, 9);
  assert.equal(new Set(pics.map(p => p.id)).size, 9);
  for (const p of pics) assert.ok(/^[a-z]{2,12}$/.test(p.id) && p.emoji, p.id);
});
