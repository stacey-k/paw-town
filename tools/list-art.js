// Lists every picture the game can use, in priority order, and which ones already exist.
// Run: node tools/list-art.js            (summary)
//      node tools/list-art.js --all      (every file name)
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..", "public");
const js = f => fs.readFileSync(path.join(root, "js", f), "utf8").replace('"use strict";', "");
const ctx = vm.createContext({ console, window: {}, localStorage: {}, location: { protocol: "file:" }, setTimeout, Date, Math, JSON, Set, Array, String, Number, Object });
vm.runInContext(js("questions.js") + js("core.js") + js("art.js") + js("world.js") + ";globalThis.X={SHOP,SPECIES};", ctx);
const { SHOP, SPECIES } = ctx.X;
const species = Object.keys(SPECIES), ids = c => Object.keys(SHOP[c].items);
const groups = [
  ["1. Pet bodies (one per species and paint)", species.flatMap(s => ids("paint").map(p => `pets/${s}/body-${p}.png`))],
  ["2. Pet faces (happy, hungry, yum)", species.flatMap(s => ["happy", "hungry", "yum"].map(m => `pets/${s}/face-${m}.png`))],
  ["3. Map and buildings", ["map.png", ...["school", "arcade", "shop", "bank", "pet", "wheel", "hall"].map(b => `buildings/${b}.png`)]],
  ["4. Hats", species.flatMap(s => ids("hat").map(h => `pets/${s}/hat-${h}.png`))],
  ["5. Glasses", species.flatMap(s => ids("eyes").map(h => `pets/${s}/eyes-${h}.png`))],
  ["6. Extras (front, plus back for capes, wings and jetpacks)", species.flatMap(s => ids("extra").flatMap(h => [`pets/${s}/extra-${h}.png`, ...(["cape", "wings", "jetpack"].includes(h) ? [`pets/${s}/extra-${h}-back.png`] : [])]))],
  ["7. Rooms", ids("room").map(r => `rooms/${r}.png`)],
  ["8. Shop items (food, toys, furniture)", ["food", "toy", "furn"].flatMap(c => ids(c).map(i => `items/${c}-${i}.png`))],
];
const all = process.argv.includes("--all");
let total = 0, have = 0;
for (const [title, files] of groups) {
  const got = files.filter(f => fs.existsSync(path.join(root, "art", f))).length;
  total += files.length; have += got;
  console.log(`${title}: ${got}/${files.length}`);
  if (all) for (const f of files) console.log(`   ${fs.existsSync(path.join(root, "art", f)) ? "✓" : " "} ${f}`);
}
console.log(`\nTotal: ${have}/${total} pictures. Anything missing is drawn in code.`);
