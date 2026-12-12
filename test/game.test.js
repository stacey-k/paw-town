// Checks every question generator, the puzzle generators and the pet drawing.  Run with: npm test
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");

const js = f => fs.readFileSync(path.join(__dirname, "..", "public", "js", f), "utf8").replace('"use strict";', "");
const ctx = vm.createContext({ console, window: {}, localStorage: {}, location: { protocol: "file:" }, setTimeout, Date, Math, JSON, Set, Array, String, Number, Object });
vm.runInContext(js("questions.js") + js("core.js") + js("art.js") + js("world.js") + `;globalThis.T={ACTS,SHOP,RARE,BADGES,ARCADE,STOPS,sudokuGrid,sudokuBad,makeMaze,petSVG,rareToday,norm};`, ctx);
const T = ctx.T;

for (const age of ["a", "b"]) for (const act of T.ACTS[age]) {
  test(`${act.id} makes valid questions at every level`, () => {
    for (const L of [1, 2, 3]) for (let i = 0; i < 300; i++) {
      const q = act.gen(L, { used: new Set() }), s = JSON.stringify(q);
      assert.ok(!/undefined|NaN/.test(s), s);
      if (q.type === "build") { assert.match(q.word, /^[a-z]+$/); continue; }
      assert.strictEqual(q.opts.filter(o => o.ok).length, 1, "exactly one right answer: " + s);
      assert.strictEqual(new Set(q.opts.map(o => o.h)).size, q.opts.length, "no duplicate answers: " + s);
      assert.ok(q.opts.length >= 2);
    }
  });
}
test("arithmetic answers are correct", () => {
  const find = id => [...T.ACTS.a, ...T.ACTS.b].find(a => a.id === id);
  for (const id of ["a-add", "b-pm", "b-times"]) for (let i = 0; i < 2000; i++) {
    const q = find(id).gen(1 + i % 3, {}), m = q.q.match(/^(\d+) ([+−×÷]) (\d+)/), a = +m[1], b = +m[3];
    const v = { "+": a + b, "−": a - b, "×": a * b, "÷": a / b }[m[2]];
    assert.strictEqual(q.opts.find(o => o.ok).h, String(v), q.q);
  }
});
test("sudoku grids are valid and mazes are fully connected", () => {
  for (let i = 0; i < 200; i++) {
    assert.strictEqual(T.sudokuBad(T.sudokuGrid().flat()).size, 0);
    const m = T.makeMaze(8, 8), seen = new Set([0]), st = [0];
    while (st.length) { const c = st.pop(); for (const [d, b] of [[-8, 1], [1, 2], [8, 4], [-1, 8]]) if (m[c] & b && !seen.has(c + d)) { seen.add(c + d); st.push(c + d); } }
    assert.strictEqual(seen.size, 64);
  }
});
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
  vm.runInContext(js("questions.js") + js("core.js") + js("art.js") + js("world.js") + `;globalThis.A={petLayers,petSVG,SPECIES,artIcon,itemIcon};`, c);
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
