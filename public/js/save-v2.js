"use strict";
/* Paw Town save format version 2 (contracts/save.schema.json).
   blankSave() makes a new child's save; upgradeSave() turns a save from the first version
   (Kiwi Quest / Kiwi World) into version 2 without losing coins, stars, levels or items. */
(function (root) {
  const SPECIES_FROM_V1 = { round: "cat", drop: "bunny", dino: "dog" };   // the first three drawn pets
  const clampCare = v => Math.max(10, Math.min(100, Math.round(Number.isFinite(v) ? v : 60)));
  const today = now => now.toISOString().slice(0, 10);
  const petId = (child, n) => `${child}-pet-${n}`;

  function blankSave(child, name, face, now = new Date()) {
    return {
      version: 2, child, profile: { name, face, readAloud: child === "a" },
      coins: 0, stars: 0, bank: 0, bankDay: "",
      pets: [], activePet: 0, petSlots: 1, inventory: {},
      learning: { levels: {}, best: {}, stats: {}, count: {}, rounds: 0, streak: 0, lastDay: "", missions: { day: "", done: {}, bonus: false } },
      daily: { day: "", spin: "", toysPlayed: {}, arcadeCoins: 0, minutesPlayed: 0 },
      quests: { day: "", active: [] }, events: {}, updatedAt: now.toISOString()
    };
  }

  function upgradeSave(v1, child, now = new Date()) {
    if (v1 && v1.version === 2) return v1;
    const p = v1 || {};
    const s = blankSave(child, (p.name || (child === "a" ? "Terry" : "Jackson")).slice(0, 12), p.face || "🐾", now);
    s.profile.readAloud = typeof p.read === "boolean" ? p.read : child === "a";
    s.coins = Math.max(0, Math.floor(p.coins || 0));
    s.stars = Math.max(0, Math.floor(p.stars || 0));
    s.bank = Math.max(0, Math.floor(p.bank || 0));
    s.bankDay = /^\d{4}-\d{2}-\d{2}$/.test(p.bankDay || "") ? p.bankDay : "";
    // inventory: owned wearables and furniture count 1 each; food keeps its count
    for (const k of Object.keys(p.own || {})) if (p.own[k] && /^[a-z]+:[a-z0-9-]+$/.test(k)) s.inventory[k] = 1;
    for (const [k, n] of Object.entries(p.inv || {})) if (n > 0) s.inventory[`food:${k}`] = (s.inventory[`food:${k}`] || 0) + Math.floor(n);
    // the pet
    const pet = p.pet || {};
    if (pet.name) {
      s.pets.push({
        id: petId(child, 1), name: String(pet.name).slice(0, 12),
        species: SPECIES_FROM_V1[pet.sp] || "cat", paint: pet.paint || "coral",
        outfit: { hat: pet.hat || "", eyes: pet.eyes || "", extra: pet.extra || "" },
        room: pet.room || "meadow", furniture: (pet.furn || []).slice(0, 8),
        care: { hunger: clampCare(pet.hunger), fun: clampCare(pet.joy), clean: 80, energy: 80, updatedAt: now.toISOString() },
        xp: Math.max(0, Math.floor(pet.xp || 0)), adopted: today(now)
      });
    }
    // learning
    const L = s.learning;
    for (const [k, v] of Object.entries(p.levels || {})) if (v >= 1 && v <= 3) L.levels[k] = v;
    for (const [k, v] of Object.entries(p.best || {})) if (Number.isFinite(v)) L.best[k] = v;
    for (const [k, v] of Object.entries(p.stats || {})) if (Array.isArray(v) && v.length === 2) L.stats[k] = v.map(n => Math.max(0, Math.floor(n)));
    for (const [k, v] of Object.entries(p.count || {})) if (Number.isFinite(v)) L.count[k] = Math.max(0, Math.floor(v));
    L.rounds = Math.max(0, Math.floor(p.rounds || 0));
    L.streak = Math.max(0, Math.floor(p.streak || 0));
    L.lastDay = /^\d{4}-\d{2}-\d{2}$/.test(p.last || "") ? p.last : "";
    L.missions = { day: /^\d{4}-\d{2}-\d{2}$/.test(p.day || "") ? p.day : "", done: { ...(p.done || {}) }, bonus: !!p.bonus };
    // daily
    s.daily.day = L.missions.day;
    s.daily.spin = /^\d{4}-\d{2}-\d{2}$/.test(p.spin || "") ? p.spin : "";
    for (const [k, v] of Object.entries(p.played || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(v)) s.daily.toysPlayed[k] = v;
    s.daily.arcadeCoins = p.arc && p.arc.day === s.daily.day ? Math.max(0, Math.floor(p.arc.coins || 0)) : 0;
    return s;
  }

  const api = { blankSave, upgradeSave, SPECIES_FROM_V1 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PawSave = api;
})(typeof window !== "undefined" ? window : globalThis);
