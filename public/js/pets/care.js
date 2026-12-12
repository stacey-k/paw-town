"use strict";
/* Pets and inventory: care actions (feed, play, bath, sleep, dress, paint) and slow care decay.
   Every change goes through PT.update. Each action returns { ok, line } where line is read aloud. */
(function (root) {
  const PT = root.PT, L = root.PetLogic, S = L.SETTINGS;
  let excitedUntil = 0;

  const pet = () => L.activePet(PT.me());
  const progress = goal => {
    try { if (root.PTWorld && typeof root.PTWorld.progress === "function") root.PTWorld.progress(goal, 1); } catch (e) { /* world not ready */ }
  };
  const cheer = () => { excitedUntil = PT.now().getTime() + S.excitedMs; };

  /** The pet's mood right now, including the short excited moment after a treat. */
  function moodNow(p) {
    if (!p) return { mood: "ok", need: null, icon: "" };
    if (PT.now().getTime() < excitedUntil) return { mood: "excited", need: null, icon: "" };
    return L.moodOf(p.care);
  }

  function feed(key) {
    const item = PT.item(key), p = pet();
    if (!p) return { ok: false, line: "Adopt a pet first!" };
    let ok = false;
    PT.update(s => { ok = L.feed(s, L.activePet(s), item); });
    if (!ok) return { ok: false, line: "You don't have any of that. Visit the shop!" };
    cheer(); progress("feed"); PT.sfx("ok");
    return { ok: true, line: `Yum! ${p.name} loves the ${item.name.toLowerCase()}!` };
  }

  function play(key) {
    const p = pet();
    if (!p) return { ok: false, line: "Adopt a pet first!" };
    if (!key) {                                   // a pat and a tickle: free, always there
      PT.update(s => { const q = L.activePet(s); q.care = L.applyCare(q.care, S.free.pat); q.xp += S.xp.play; });
      cheer(); progress("play"); PT.sfx("ok");
      return { ok: true, line: `Hee hee! ${p.name} loves a tickle!` };
    }
    const item = PT.item(key);
    if (!item || item.use !== "play" || !PT.has(key)) return { ok: false, line: "You don't have that toy yet." };
    let res = null;
    PT.update(s => { const q = L.activePet(s); res = L.playToy(s, q, item, PT.today()); q.xp += S.xp.play; });
    cheer(); PT.sfx("ok");
    const isBath = item.care && item.care.clean > 0;
    progress(isBath ? "bath" : "play");
    if (isBath) return { ok: true, line: `Bubbles! ${p.name} is squeaky clean!` };
    return { ok: true, line: res.share < 1 ? `${p.name} plays with the ${item.name.toLowerCase()} again!` : `Wheee! ${p.name} loves the ${item.name.toLowerCase()}!` };
  }

  function bath() {
    const p = pet();
    if (!p) return { ok: false, line: "Adopt a pet first!" };
    PT.update(s => { const q = L.activePet(s); q.care = L.applyCare(q.care, S.free.bath); q.xp += S.xp.bath; });
    cheer(); progress("bath"); PT.sfx("ok");
    return { ok: true, line: `Splish splash! ${p.name} is all clean.` };
  }

  function sleep() {
    const p = pet();
    if (!p) return { ok: false, line: "Adopt a pet first!" };
    PT.update(s => { const q = L.activePet(s); q.care = L.applyCare(q.care, S.free.sleep); q.xp += S.xp.sleep; });
    excitedUntil = 0; progress("sleep"); PT.sfx("ok");
    return { ok: true, line: `Zzz... ${p.name} had a lovely nap!` };
  }

  function wear(key) {
    const p = pet(), item = PT.item(key);
    if (!p || !item) return { ok: false, line: "Adopt a pet first!" };
    let res = false;
    PT.update(s => { res = L.toggleWear(s, L.activePet(s), key); });
    if (!res) return { ok: false, line: "You don't have that yet." };
    PT.sfx("tap");
    return { ok: true, line: res === "on" ? `${p.name} looks great in the ${item.name.toLowerCase()}!` : `${p.name} took off the ${item.name.toLowerCase()}.` };
  }

  function paint(key) {
    const p = pet(), item = PT.item(key);
    if (!p || !item) return { ok: false, line: "Adopt a pet first!" };
    let ok = false;
    PT.update(s => { ok = L.paintPet(s, L.activePet(s), key); });
    if (!ok) return { ok: false, line: "You don't have that paint brush yet." };
    cheer(); PT.sfx("win");
    return { ok: true, line: `Swish! ${p.name} is ${item.name.toLowerCase()} now!` };
  }

  /** Route an item to what it does. Returns an action result. */
  function use(key) {
    const item = PT.item(key);
    if (!item) return { ok: false, line: "Hmm, that can't be used." };
    if (item.use === "eat") return feed(key);
    if (item.use === "play") return play(key);
    if (item.use === "wear") return wear(key);
    if (item.use === "paint") return paint(key);
    return { ok: false, line: `${item.name} can't be used on a pet.` };
  }

  /** Slow decay: only stored once a value has dropped by S.saveEvery, so saves aren't written every minute. */
  function decayAll(force) {
    const s = PT.me();
    if (!s || !s.pets.length) return false;
    const now = PT.now();
    const due = s.pets.some(p => L.decayCare(p.care, now).drop >= S.saveEvery);
    if (!due && !force) return false;
    PT.update(x => { x.pets.forEach(p => { p.care = L.decayCare(p.care, now).care; }); });
    return true;
  }

  PT.hooks.tick.push(() => {
    decayAll(false);
    if (PT.current && PT.current.name === "pets" && root.PetView) root.PetView.refresh();
  });
  PT.hooks.signIn.push(() => decayAll(true));

  root.PetCare = { feed, play, bath, sleep, wear, paint, use, moodNow, decayAll };
  /** For other workstreams: isWorn(key) is true while one of the playing child's pets wears (or is painted with) it. */
  root.PTPets = { isWorn: key => L.isWorn(PT.me(), key), activePet: () => L.activePet(PT.me()), use };
})(typeof window !== "undefined" ? window : globalThis);
