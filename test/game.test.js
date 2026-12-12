// Checks the old pet drawing, shop and picture art (still in core.js, world.js and art.js).  Run with: npm test
// The question and puzzle generator tests moved to test/learn.test.js with the code (public/js/learn/questions.js).
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");

const js = f => fs.readFileSync(path.join(__dirname, "..", "public", "js", f), "utf8").replace('"use strict";', "");
const OLD = () => js("learn/questions.js") + js("questions.js") + js("core.js") + js("art.js") + js("world.js");
const ctx = vm.createContext({ console, window: {}, localStorage: {}, location: { protocol: "file:" }, setTimeout, Date, Math, JSON, Set, Array, String, Number, Object });
vm.runInContext(OLD() + `;globalThis.T={SHOP,RARE,BADGES,STOPS,petSVG,rareToday,norm};`, ctx);
const T = ctx.T;

test("every wearable draws on every pet shape", () => {
  for (const sp of ["round", "drop", "dino"]) for (const cat of ["paint", "hat", "eyes", "extra"]) for (const id in T.SHOP[cat].items) {
    const s = T.petSVG({ sp, paint: "coral", hat: "", eyes: "", extra: "", [cat]: id }, 50);
    assert.ok(s.startsWith("<svg") && !/undefined|NaN/.test(s), cat + ":" + id);
  }
});
test("shop items have prices and the rare shelf picks three real items", () => {
  for (const cat in T.SHOP) for (const id in T.SHOP[cat].items) assert.ok(T.SHOP[cat].items[id].price >= 0, cat + ":" + id);
  const r = T.rareToday(); assert.strictEqual(r.length, 3); for (const k of r) assert.ok(T.RARE.includes(k));
});
test("old saves are upgraded with every new field", () => {
  const p = T.norm({ name: "Explorer", face: "🦊", stars: 5 }, "a");
  assert.strictEqual(p.name, "Terry"); assert.strictEqual(p.coins, 20); assert.strictEqual(p.pet.hunger, 60); assert.strictEqual(p.pet.furn.length, 0);
});

// ---- picture art: images replace drawn art only where they exist ----
function withArt(files, species) {
  const c = vm.createContext({ console, window: { KW_ART: { version: 3, files, species: species || {} } }, localStorage: {}, location: { protocol: "file:" }, setTimeout, Date, Math, JSON, Set, Array, String, Number, Object });
  vm.runInContext(OLD() + `;globalThis.A={petLayers,petSVG,SPECIES,artIcon,itemIcon};`, c);
  return c.A;
}
const pet = o => ({ sp: "round", paint: "coral", hat: "", eyes: "", extra: "", room: "meadow", ...o });
test("with no pictures, every pet is drawn in code", () => {
  const A = withArt([]);
  assert.strictEqual(A.petLayers(pet(), "happy"), null);
  assert.ok(!A.petSVG(pet(), 80).includes("<image"));
});
test("pet pictures stack in the right order and fall back when a piece is missing", () => {
  const A = withArt(["pets/round/body-coral.png", "pets/round/face-happy.png", "pets/round/face-hungry.png", "pets/round/hat-crown.png", "pets/round/extra-cape-back.png", "pets/round/extra-cape.png"]);
  assert.deepStrictEqual([...A.petLayers(pet({ hat: "crown", extra: "cape" }), "hungry")],
    ["pets/round/extra-cape-back.png", "pets/round/body-coral.png", "pets/round/face-hungry.png", "pets/round/extra-cape.png", "pets/round/hat-crown.png"]);
  assert.strictEqual(A.petLayers(pet({ hat: "crown" }), "yum")[1], "pets/round/face-happy.png", "missing mood uses happy face");
  assert.strictEqual(A.petLayers(pet({ paint: "sky" }), "happy"), null, "missing paint uses the drawn pet");
  assert.strictEqual(A.petLayers(pet({ hat: "wizard" }), "happy"), null, "missing hat uses the drawn pet so the outfit stays complete");
  assert.ok(A.petSVG(pet({ hat: "crown" }), 80).includes('href="art/pets/round/hat-crown.png?v=3"'));
});
test("a species that only exists as pictures joins the species list", () => {
  const A = withArt(["pets/pip/body-cocoa.png", "pets/pip/face-happy.png"], { pip: { name: "Pip" } });
  assert.strictEqual(A.SPECIES.pip, "Pip");
  assert.strictEqual(A.petLayers(pet({ sp: "pip", paint: "coral" }), "happy")[0], "pets/pip/body-cocoa.png", "uses a body it has");
  assert.strictEqual(withArt([], { pip: { name: "Pip" } }).SPECIES.pip, undefined, "no pictures, no species");
});
test("building and item pictures replace emoji only when present", () => {
  const A = withArt(["buildings/school.png", "items/food-apple.png"]);
  assert.match(A.artIcon("buildings/school.png", "🏫"), /<img/);
  assert.strictEqual(A.artIcon("buildings/bank.png", "🏦"), "🏦");
  assert.match(A.itemIcon("food", "apple"), /<img/);
  assert.strictEqual(A.itemIcon("food", "cake"), "🎂");
});
