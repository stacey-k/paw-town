"use strict";
/* Pets and inventory: the rules, with no screen code, so they can be tested in Node.
   Every number the pets use (decay, care amounts, limits) lives in SETTINGS below. */
(function (root) {
  const SETTINGS = {
    floor: 10,                 // care never drops below this: a neglected pet is sad and sleepy, never sick or gone
    max: 100,
    low: 30,                   // below this a pet looks and says how it feels
    decayPerHour: { hunger: 4, fun: 3, clean: 2, energy: 2.5 },
    saveEvery: 1,              // only store decay once a care value has dropped by at least this much
    maxPets: 3,                // the save allows 3; petSlots (1 at start) is the real limit
    startPaint: "coral",
    free: {                    // care that needs no item
      bath: { clean: 40, fun: 5 },
      sleep: { energy: 50 },
      pat: { fun: 10 }
    },
    toyRepeatShare: 0.3,       // the same toy again on the same day gives this share of its fun
    usedUpToys: ["toy:bubble-bath"],
    xp: { feed: 2, play: 2, bath: 1, sleep: 1 },
    excitedMs: 5000,           // how long the excited face shows after a treat
    nameMax: 12,
    names: ["Sparkle", "Biscuit", "Pickle", "Kiwi", "Rocket", "Muffin", "Pebble", "Tui"],
    speciesEmoji: { cat: "🐱", dog: "🐶", bunny: "🐰", fox: "🦊", bear: "🐻" },
    categories: [
      ["food", "Snacks", "🍎"], ["toy", "Toys", "⚽"], ["paint", "Paint brushes", "🎨"], ["hat", "Hats", "🎩"],
      ["eyes", "Glasses", "🕶️"], ["extra", "Extras", "🧣"], ["furn", "Furniture", "🛋️"], ["room", "Rooms", "🏡"],
      ["petpet", "Petpets", "🐞"], ["book", "Books", "📚"], ["card", "Cards", "🃏"]
    ],
    careBars: [
      ["hunger", "Tummy", "🍎", "#ff7a66"], ["fun", "Fun", "⚽", "#ffc21f"],
      ["clean", "Clean", "🛁", "#5aa4ff"], ["energy", "Energy", "⚡", "#3fd08a"]
    ]
  };
  const CARE_KEYS = ["hunger", "fun", "clean", "energy"];

  const clamp = (v, S = SETTINGS) => Math.max(S.floor, Math.min(S.max, Number.isFinite(v) ? v : S.floor));

  /** Care after real time has passed. Returns { care, drop } where drop is the biggest fall. */
  function decayCare(care, now, S = SETTINGS) {
    const then = Date.parse(care.updatedAt);
    const nowMs = now instanceof Date ? now.getTime() : now;
    const hours = Number.isFinite(then) ? Math.max(0, (nowMs - then) / 3.6e6) : 0;
    const out = { updatedAt: new Date(nowMs).toISOString() };
    let drop = 0;
    for (const k of CARE_KEYS) {
      const before = clamp(care[k], S);
      out[k] = clamp(before - (S.decayPerHour[k] || 0) * hours, S);
      out[k] = Math.round(out[k] * 100) / 100;
      drop = Math.max(drop, before - out[k]);
    }
    return { care: out, drop };
  }

  /** Care after using something: adds each effect and keeps every value between floor and max. */
  function applyCare(care, effects, share = 1, S = SETTINGS) {
    const out = Object.assign({}, care);
    for (const k of CARE_KEYS) {
      const d = (effects && effects[k]) || 0;
      out[k] = clamp((Number.isFinite(care[k]) ? care[k] : S.floor) + (d > 0 ? Math.round(d * share) : d), S);
    }
    return out;
  }

  const MOOD_OF_NEED = { energy: "sleepy", hunger: "hungry", fun: "sad", clean: "grubby" };
  const NEED_ICON = { energy: "💤", hunger: "🍎", fun: "⚽", clean: "🛁" };

  /** How the pet feels: the lowest care value under S.low decides. */
  function moodOf(care, S = SETTINGS) {
    let need = null;
    for (const k of CARE_KEYS) if (care[k] < S.low && (!need || care[k] < care[need])) need = k;
    if (!need) return { mood: CARE_KEYS.every(k => care[k] >= 70) ? "happy" : "ok", need: null, icon: "" };
    return { mood: MOOD_OF_NEED[need], need, icon: NEED_ICON[need] };
  }

  /** What the pet says (read aloud), under 120 characters. */
  function moodLine(mood, name) {
    const n = name || "Your pet";
    return {
      happy: `${n} is so happy! Thank you for looking after me.`,
      ok: `${n} is having a nice day.`,
      hungry: `My tummy is rumbling. Can I have a snack, please?`,
      sad: `I'm a bit bored. Can we play?`,
      grubby: `I'm all muddy! Can I have a bath?`,
      sleepy: `I'm so sleepy. Can I have a nap?`,
      excited: `Yay! ${n} loves you!`
    }[mood] || `${n} is here.`;
  }

  /** Which picture to use for a mood (species.json art.moods); falls back to the base picture. */
  const moodArt = mood => (mood === "hungry" ? "hungry" : mood === "excited" ? "excited" : "happy");

  /* ---------- adopting ---------- */
  const petLimit = (save, S = SETTINGS) => Math.min(save.petSlots || 1, S.maxPets);
  const canAdopt = (save, S = SETTINGS) => (save.pets || []).length < petLimit(save, S);

  /** A typed name made safe to keep: no control characters or angle brackets, trimmed, at most 12 letters. */
  function cleanName(text, S = SETTINGS) {
    return String(text == null ? "" : text).replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, S.nameMax).trim();
  }

  /** A new pet for this save, or null if the name is empty or the species unknown. Does not change the save. */
  function makePet(save, species, name, now = new Date(), S = SETTINGS) {
    const nm = cleanName(name, S);
    if (!nm || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(species || "")) return null;
    const used = new Set((save.pets || []).map(p => p.id));
    let n = (save.pets || []).length + 1;
    while (used.has(`${save.child}-pet-${n}`)) n++;
    const z = v => String(v).padStart(2, "0");
    return {
      id: `${save.child}-pet-${n}`, name: nm, species, paint: S.startPaint,
      outfit: { hat: "", eyes: "", extra: "" }, room: "meadow", furniture: [],
      care: { hunger: 80, fun: 80, clean: 80, energy: 80, updatedAt: now.toISOString() },
      xp: 0, adopted: `${now.getFullYear()}-${z(now.getMonth() + 1)}-${z(now.getDate())}`
    };
  }

  /** Add a pet to the save in place (inside PT.update). Returns the pet, or null if there's no room. */
  function adoptInto(save, species, name, now = new Date(), S = SETTINGS) {
    if (!canAdopt(save, S)) return null;
    const pet = makePet(save, species, name, now, S);
    if (!pet) return null;
    save.pets.push(pet);
    save.activePet = save.pets.length - 1;
    const pk = `paint:${S.startPaint}`;
    if (!(save.inventory[pk] > 0)) save.inventory[pk] = 1;
    return pet;
  }

  /* ---------- items ---------- */
  const catOf = key => String(key).split(":")[0];
  const idOf = key => String(key).split(":").slice(1).join(":");
  /** Outfit slots store the item id ("santa"); accept a full key too. */
  const outfitKey = (slot, value) => (!value ? "" : String(value).includes(":") ? value : `${slot}:${value}`);
  const activePet = save => (save && save.pets.length ? save.pets[Math.min(save.activePet || 0, save.pets.length - 1)] : null);

  /** Use a toy on a pet (in place). Returns { share, usedUp }. */
  function playToy(save, pet, item, today, S = SETTINGS) {
    const again = save.daily.toysPlayed[item.key] === today;
    const share = again ? S.toyRepeatShare : 1;
    pet.care = applyCare(pet.care, item.care, share, S);
    save.daily.toysPlayed[item.key] = today;
    const usedUp = S.usedUpToys.includes(item.key);
    if (usedUp) { save.inventory[item.key] = (save.inventory[item.key] || 0) - 1; if (save.inventory[item.key] <= 0) delete save.inventory[item.key]; }
    return { share, usedUp };
  }

  /** Eat a food item (in place). Returns false if the child has none. */
  function feed(save, pet, item, S = SETTINGS) {
    if (!item || item.use !== "eat" || !(save.inventory[item.key] > 0)) return false;
    pet.care = applyCare(pet.care, item.care, 1, S);
    save.inventory[item.key] -= 1;
    if (save.inventory[item.key] <= 0) delete save.inventory[item.key];
    pet.xp = (pet.xp || 0) + S.xp.feed;
    return true;
  }

  /** Put on or take off a wearable (in place). Returns "on", "off" or false. */
  function toggleWear(save, pet, key) {
    const slot = catOf(key);
    if (!["hat", "eyes", "extra"].includes(slot) || !(save.inventory[key] > 0)) return false;
    if (outfitKey(slot, pet.outfit[slot]) === key) { pet.outfit[slot] = ""; return "off"; }
    pet.outfit[slot] = idOf(key);
    return "on";
  }

  /** True if any of this child's pets is wearing the item, or is painted with it. Worn items stay in
      the inventory (counts don't change), so other features use this to keep them off sale. */
  function isWorn(save, key) {
    const cat = catOf(key);
    return !!(save && save.pets || []).some(p => (cat === "paint" ? `paint:${p.paint}` === key
      : ["hat", "eyes", "extra"].includes(cat) && outfitKey(cat, p.outfit && p.outfit[cat]) === key));
  }

  /** Paint a pet (in place). Paint brushes are kept, so a child can always change back. */
  function paintPet(save, pet, key) {
    if (catOf(key) !== "paint" || !(save.inventory[key] > 0)) return false;
    pet.paint = idOf(key);
    return true;
  }

  /* ---------- paint colour maths ---------- */
  const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  /** Mask strength 0..1 for pixel i: white and opaque in the mask = full paint. */
  const maskAt = (mask, i) => (mask[i * 4] / 255) * (mask[i * 4 + 3] / 255);

  /** Median luminance of the pixels the mask paints (using a 256-bin histogram). */
  function medianLum(px, mask) {
    const hist = new Uint32Array(256);
    let n = 0;
    for (let i = 0; i < px.length / 4; i++) {
      if (maskAt(mask, i) < 0.5 || px[i * 4 + 3] === 0) continue;
      hist[Math.round(lum(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]))]++; n++;
    }
    if (!n) return 0;
    let seen = 0;
    for (let v = 0; v < 256; v++) { seen += hist[v]; if (seen * 2 >= n) return Math.max(1, v); }
    return 255;
  }

  /** Recolour RGBA pixels in place where the mask is white, keeping shading. Returns how many pixels changed. */
  function recolour(px, mask, rgb) {
    const mid = medianLum(px, mask);
    if (!mid || !rgb) return 0;
    let changed = 0;
    for (let i = 0; i < px.length / 4; i++) {
      const w = maskAt(mask, i), o = i * 4;
      if (w <= 0 || px[o + 3] === 0) continue;
      const f = lum(px[o], px[o + 1], px[o + 2]) / mid;
      for (let c = 0; c < 3; c++) {
        const target = f <= 1 ? rgb[c] * f : rgb[c] + (255 - rgb[c]) * Math.min(1, f - 1);
        px[o + c] = Math.round(px[o + c] * (1 - w) + Math.min(255, target) * w);
      }
      changed++;
    }
    return changed;
  }

  const api = { SETTINGS, CARE_KEYS, clamp, decayCare, applyCare, moodOf, moodLine, moodArt, petLimit, canAdopt, cleanName,
    makePet, adoptInto, catOf, idOf, outfitKey, activePet, playToy, feed, toggleWear, isWorn, paintPet, lum, hexToRgb, medianLum, recolour };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PetLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
