// Pets and inventory rules (public/js/pets/logic.js): care decay and catch-up, feeding, paint maths, adopt limits.
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const L = require("../public/js/pets/logic.js");
const { blankSave } = require("../public/js/save-v2.js");
const { check } = require("./helpers/schema.js");
const root = path.join(__dirname, "..");
const load = p => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const items = load("content/items.json").items;
const item = key => items.find(i => i.key === key);
const T0 = new Date("2026-12-25T08:00:00.000Z");
const hours = h => new Date(T0.getTime() + h * 3.6e6);
const care = (v = 80) => ({ hunger: v, fun: v, clean: v, energy: v, updatedAt: T0.toISOString() });
const withPet = () => { const s = blankSave("a", "Terry", "🦊", T0); L.adoptInto(s, "cat", "Sparkle", T0); return s; };

test("care drifts down slowly with real time at the settings' rates", () => {
  const { care: c, drop } = L.decayCare(care(80), hours(2));
  assert.equal(c.hunger, 80 - 2 * L.SETTINGS.decayPerHour.hunger);
  assert.equal(c.clean, 80 - 2 * L.SETTINGS.decayPerHour.clean);
  assert.equal(drop, 2 * Math.max(...Object.values(L.SETTINGS.decayPerHour)));
  assert.equal(c.updatedAt, hours(2).toISOString());
});

test("catch-up after days away never goes below the floor", () => {
  const { care: c } = L.decayCare(care(90), hours(24 * 9));
  for (const k of L.CARE_KEYS) assert.equal(c[k], L.SETTINGS.floor);
  const again = L.decayCare(c, hours(24 * 20)).care;
  for (const k of L.CARE_KEYS) assert.equal(again[k], L.SETTINGS.floor);
});

test("catch-up in two steps equals one step, and clock going backwards changes nothing", () => {
  const one = L.decayCare(care(80), hours(6)).care;
  const two = L.decayCare(L.decayCare(care(80), hours(2)).care, hours(6)).care;
  for (const k of L.CARE_KEYS) assert.ok(Math.abs(one[k] - two[k]) < 0.02, k);
  const back = L.decayCare(care(80), hours(-5)).care;
  assert.equal(back.hunger, 80);
  const bad = L.decayCare({ ...care(50), updatedAt: "" }, hours(5)).care;
  assert.equal(bad.hunger, 50);
});

test("a low pet is sad or sleepy, never sick", () => {
  assert.equal(L.moodOf(care(90)).mood, "happy");
  assert.equal(L.moodOf({ ...care(80), energy: 12 }).mood, "sleepy");
  assert.equal(L.moodOf({ ...care(80), hunger: 20, fun: 25 }).mood, "hungry");
  assert.equal(L.moodOf({ ...care(80), fun: 15 }).mood, "sad");
  for (const m of ["happy", "ok", "hungry", "sad", "grubby", "sleepy", "excited"]) {
    const line = L.moodLine(m, "Sparkle");
    assert.ok(line.length < 120 && !/sick|ill|die|dead|gone/i.test(line), line);
  }
});

test("feeding applies the food's care effects, uses one up and caps at 100", () => {
  const s = withPet(), pet = s.pets[0];
  pet.care = care(50);
  s.inventory["food:apple"] = 2;
  assert.equal(L.feed(s, pet, item("food:apple")), true);
  assert.equal(pet.care.hunger, 75);
  assert.equal(pet.care.fun, 55);
  assert.equal(s.inventory["food:apple"], 1);
  pet.care.hunger = 95;
  L.feed(s, pet, item("food:apple"));
  assert.equal(pet.care.hunger, 100);
  assert.equal("food:apple" in s.inventory, false, "empty stacks are removed");
  assert.equal(L.feed(s, pet, item("food:apple")), false, "can't eat what you don't have");
  assert.equal(L.feed(s, pet, item("toy:ball")), false, "toys aren't food");
});

test("toys are kept, give less the second time in a day, and never push care below the floor", () => {
  const s = withPet(), pet = s.pets[0];
  pet.care = { ...care(40), energy: 12 };
  s.inventory["toy:ball"] = 1;
  L.playToy(s, pet, item("toy:ball"), "2026-12-25");
  assert.equal(pet.care.fun, 65);
  assert.equal(pet.care.energy, L.SETTINGS.floor);
  assert.equal(s.inventory["toy:ball"], 1);
  const r = L.playToy(s, pet, item("toy:ball"), "2026-12-25");
  assert.equal(r.share, L.SETTINGS.toyRepeatShare);
  assert.equal(pet.care.fun, 65 + Math.round(25 * L.SETTINGS.toyRepeatShare));
  s.inventory["toy:bubble-bath"] = 1;
  assert.equal(L.playToy(s, pet, item("toy:bubble-bath"), "2026-12-25").usedUp, true);
  assert.equal("toy:bubble-bath" in s.inventory, false);
});

test("wearing and painting need the item and can be undone", () => {
  const s = withPet(), pet = s.pets[0];
  assert.equal(L.toggleWear(s, pet, "hat:crown"), false);
  s.inventory["hat:crown"] = 1;
  assert.equal(L.toggleWear(s, pet, "hat:crown"), "on");
  assert.equal(pet.outfit.hat, "crown");
  assert.equal(L.toggleWear(s, pet, "hat:crown"), "off");
  assert.equal(pet.outfit.hat, "");
  assert.equal(L.paintPet(s, pet, "paint:gold"), false);
  s.inventory["paint:sky"] = 1;
  assert.equal(L.paintPet(s, pet, "paint:sky"), true);
  assert.equal(pet.paint, "sky");
  assert.equal(L.paintPet(s, pet, "paint:coral"), true, "the starting brush is kept");
});

test("isWorn knows what pets are wearing or painted with, across all pets", () => {
  const s = withPet(); s.petSlots = 2; L.adoptInto(s, "dog", "Rex", T0);
  s.inventory["hat:crown"] = 1; s.inventory["paint:sky"] = 1;
  assert.equal(L.isWorn(s, "hat:crown"), false);
  L.toggleWear(s, s.pets[0], "hat:crown");
  assert.equal(L.isWorn(s, "hat:crown"), true);
  assert.equal(s.inventory["hat:crown"], 1, "worn items stay in the inventory");
  assert.equal(L.isWorn(s, "paint:coral"), true);
  L.paintPet(s, s.pets[0], "paint:sky"); L.paintPet(s, s.pets[1], "paint:sky");
  assert.equal(L.isWorn(s, "paint:coral"), false);
  assert.equal(L.isWorn(s, "food:apple"), false);
  assert.equal(L.isWorn(null, "hat:crown"), false);
});

test("adopting respects petSlots, cleans the name and fits the save contract", () => {
  const s = blankSave("b", "Jackson", "🦖", T0);
  assert.equal(L.canAdopt(s), true);
  assert.equal(L.adoptInto(s, "fox", "   ", T0), null, "a name is needed");
  const pet = L.adoptInto(s, "fox", "  <Rusty>\n the Great Fox  ", T0);
  assert.equal(pet.name, "Rusty the Gr");
  assert.equal(pet.paint, "coral");
  assert.equal(s.inventory["paint:coral"], 1);
  assert.equal(L.canAdopt(s), false, "one slot at the start");
  assert.equal(L.adoptInto(s, "cat", "Tom", T0), null);
  s.petSlots = 3;
  L.adoptInto(s, "cat", "Tom", T0); L.adoptInto(s, "bear", "Bo", T0);
  assert.equal(s.pets.length, 3);
  assert.equal(new Set(s.pets.map(p => p.id)).size, 3);
  assert.equal(s.activePet, 2);
  assert.equal(L.adoptInto(s, "dog", "Rex", T0), null, "never more than 3");
  assert.deepStrictEqual(check(load("contracts/save.schema.json"), s), []);
});

test("paint maths keeps shading: the median shade becomes the paint colour", () => {
  // four pixels: dark, mid, mid, light fur (all masked), plus one unmasked eye pixel
  const px = new Uint8ClampedArray([
    50, 50, 50, 255, 100, 100, 100, 255, 100, 100, 100, 255, 150, 150, 150, 255, 10, 20, 30, 255]);
  const mask = new Uint8ClampedArray([
    255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255]);
  assert.equal(L.medianLum(px, mask), 100);
  const rgb = L.hexToRgb("#ff7a66");
  assert.deepStrictEqual(rgb, [255, 122, 102]);
  assert.equal(L.recolour(px, mask, rgb), 4);
  assert.deepStrictEqual([...px.slice(4, 7)], rgb, "median shade is exactly the paint");
  assert.deepStrictEqual([...px.slice(0, 3)], [128, 61, 51], "darker fur is a darker paint");
  assert.ok(px[12] >= 255 && px[13] > 122 && px[14] > 102, "lighter fur is lighter paint");
  assert.deepStrictEqual([...px.slice(16, 20)], [10, 20, 30, 255], "unmasked pixels are untouched");
});

test("a half-grey mask blends and an empty mask changes nothing", () => {
  const px = new Uint8ClampedArray([100, 100, 100, 255, 100, 100, 100, 255]);
  const mask = new Uint8ClampedArray([255, 255, 255, 255, 128, 128, 128, 255]);
  L.recolour(px, mask, [0, 0, 200]);
  assert.deepStrictEqual([...px.slice(0, 3)], [0, 0, 200]);
  assert.ok(px[4] > 40 && px[4] < 60 && px[6] > 140 && px[6] < 160, "half paint");
  const px2 = new Uint8ClampedArray([1, 2, 3, 255]);
  assert.equal(L.recolour(px2, new Uint8ClampedArray([0, 0, 0, 255]), [9, 9, 9]), 0);
  assert.deepStrictEqual([...px2], [1, 2, 3, 255]);
});

test("every paint brush has a colour and every eat or play item has care effects", () => {
  for (const i of items) {
    if (i.use === "paint") assert.ok(L.hexToRgb(i.colour), i.key);
    if (i.use === "eat" || i.use === "play") assert.ok(i.care && Object.keys(i.care).length, i.key);
  }
});
