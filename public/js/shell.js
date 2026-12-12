"use strict";
/* Paw Town shell: the small shared core every workstream builds on (contract: contracts/shell.md).
   Owns: content loading, the two children's saves (through save-v2.js), screens and the hub,
   read-aloud, and tiny UI helpers. Features live in their own folders and register with PT. */
(function (root) {
  const SAVE_KEY = "paw-town-v2";
  const OLD_KEY = "kiwi-quest-v1";
  const CONTENT = ["species", "items", "npcs", "quests"];
  const EVENTS = ["christmas-2026"];

  const PT = {
    content: { species: [], items: [], npcs: [], quests: { perDay: 3, quests: [] }, events: [] },
    family: null,          // grown-up settings (contracts/family.schema.json)
    saves: {},             // { a: save, b: save } (contracts/save.schema.json)
    child: null,           // "a" | "b" while a child is playing
    screens: {},
    tiles: [],
    hooks: { tick: [], signIn: [], save: [], firstScreen: [], beforeGo: [], newDay: [] },
    now: () => new Date()
  };

  /* ---------- time ---------- */
  PT.today = (d = PT.now()) => {
    const z = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };

  /* ---------- storage ---------- */
  const store = {
    get(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  PT.store = store;

  function defaultFamily() {
    return {
      version: 1, sound: true, lockGamesUntilMissions: false,
      children: {
        a: { dailyMinutes: 0, subjects: ["maths", "spell", "puzzle", "science", "reo", "stories", "writing"], yearLevel: 1 },
        b: { dailyMinutes: 0, subjects: ["maths", "spell", "puzzle", "science", "reo", "stories"], yearLevel: 3 }
      },
      gifts: { maxCoinsPerDay: 100, approveOver: 50 }
    };
  }

  PT.loadSaves = function () {
    const Save = root.PawSave;
    const data = store.get(SAVE_KEY);
    if (data && data.saves) {
      PT.family = Object.assign(defaultFamily(), data.family || {});
      PT.saves = { a: Save.upgradeSave(data.saves.a, "a"), b: Save.upgradeSave(data.saves.b, "b") };
      return "v2";
    }
    const old = store.get(OLD_KEY);
    PT.family = defaultFamily();
    if (old && old.profiles) {
      PT.family.sound = old.sound !== false;
      PT.family.lockGamesUntilMissions = !!old.lock;
      PT.saves = { a: Save.upgradeSave(old.profiles.a, "a"), b: Save.upgradeSave(old.profiles.b, "b") };
      PT.persist();
      return "upgraded";
    }
    PT.saves = { a: Save.blankSave("a", "Terry", "🦊"), b: Save.blankSave("b", "Jackson", "🦖") };
    return "new";
  };

  PT.persist = function () {
    store.set(SAVE_KEY, { family: PT.family, saves: PT.saves });
  };

  /** The playing child's save. */
  PT.me = () => (PT.child ? PT.saves[PT.child] : null);

  /** Change the playing child's save, then store it. fn gets the save and may change it in place. */
  PT.update = function (fn) {
    const s = PT.me();
    if (!s) return;
    fn(s);
    s.updatedAt = PT.now().toISOString();
    PT.persist();
    PT.hooks.save.forEach(h => h(s));
  };

  /* ---------- economy helpers (every coin change goes through here) ---------- */
  PT.addCoins = function (n, why) {
    PT.update(s => { s.coins = Math.max(0, s.coins + Math.round(n)); });
    if (n > 0) PT.sfx("coin");
    return PT.me().coins;
  };
  PT.spend = function (n) {
    const s = PT.me();
    if (!s || s.coins < n) return false;
    PT.update(x => { x.coins -= n; });
    return true;
  };
  PT.give = function (key, n = 1) {
    PT.update(s => { s.inventory[key] = (s.inventory[key] || 0) + n; if (s.inventory[key] <= 0) delete s.inventory[key]; });
  };
  PT.has = key => !!(PT.me() && PT.me().inventory[key] > 0);
  PT.item = key => PT.content.items.find(i => i.key === key) || null;
  PT.npc = id => PT.content.npcs.find(n => n.id === id) || null;
  PT.species = id => PT.content.species.find(s => s.id === id) || null;

  /* ---------- content ---------- */
  PT.loadContent = async function (fetcher = root.fetch && root.fetch.bind(root)) {
    const get = async path => {
      try { const r = await fetcher(path); return r.ok ? r.json() : null; } catch (e) { return null; }
    };
    const results = await Promise.all(CONTENT.map(n => get(`content/${n}.json`)));
    CONTENT.forEach((n, i) => { const d = results[i]; if (d) PT.content[n] = n === "quests" ? d : (Array.isArray(d) ? d : d[n] || []); });
    PT.content.events = (await Promise.all(EVENTS.map(e => get(`content/events/${e}.json`)))).filter(Boolean);
    return PT.content;
  };

  /* ---------- read-aloud and sound ---------- */
  const canSpeak = typeof root.speechSynthesis !== "undefined";
  PT.say = function (text) {
    if (!text || !canSpeak) return;
    try {
      root.speechSynthesis.cancel();
      const u = new root.SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, ""));
      u.rate = 0.85; u.lang = "en-NZ";
      root.speechSynthesis.speak(u);
    } catch (e) { /* no voice */ }
  };
  /** Speak only if this child has read-aloud on. Use for anything shown on arrival. */
  PT.sayIfOn = text => { const s = PT.me(); if (!s || s.profile.readAloud) PT.say(text); };

  let audio = null;
  const TONES = { tap: [[520, 0.05]], ok: [[660, 0.1], [880, 0.16, 0.1]], no: [[196, 0.16, 0, "triangle"]],
    coin: [[988, 0.08], [1319, 0.2, 0.08]], win: [[523, 0.2], [659, 0.2, 0.12], [784, 0.2, 0.24], [1047, 0.2, 0.36]] };
  PT.sfx = function (name) {
    if (!PT.family || !PT.family.sound || !TONES[name]) return;
    try {
      audio = audio || new (root.AudioContext || root.webkitAudioContext)();
      TONES[name].forEach(([f, d, when = 0, type = "sine"]) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + when;
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + d);
      });
    } catch (e) { /* no audio */ }
  };

  /* ---------- screens ---------- */
  /** Register a screen. render(args) returns HTML; after(el, args) wires it up. */
  PT.screen = function (name, render, after) { PT.screens[name] = { render, after }; };
  /** Add a tile to the hub. { id, label, icon, screen, order, show?: () => bool } */
  PT.tile = function (t) { PT.tiles.push(t); PT.tiles.sort((x, y) => (x.order || 50) - (y.order || 50)); };

  PT.current = null;
  PT.go = function (name, args = {}) {
    // a feature may send the child elsewhere instead (e.g. the time limit's break screen)
    for (const h of PT.hooks.beforeGo) { const r = h(name, args); if (r) { name = r.screen || r; args = r.args || {}; break; } }
    const sc = PT.screens[name] || PT.screens.hub;
    const app = root.document && root.document.getElementById("app");
    PT.current = { name, args };
    if (!app) return;
    app.innerHTML = sc.render(args);
    root.scrollTo && root.scrollTo(0, 0);
    if (sc.after) sc.after(app, args);
  };

  /* ---------- tiny UI helpers ---------- */
  PT.esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /** A speaker button that reads `text` aloud. */
  PT.speakBtn = text => `<button class="speak" data-say="${PT.esc(text)}" aria-label="Read it to me">🔊</button>`;
  PT.backBtn = (to = "hub", label = "← Back") => `<button class="btn small" data-go="${to}">${label}</button>`;
  PT.coinsBar = () => { const s = PT.me(); return s ? `<span class="tag">🪙 ${s.coins}</span> <span class="tag">⭐ ${s.stars}</span>` : ""; };

  /** Clicks: [data-go] changes screen, [data-say] speaks. Features use their own data- attributes. */
  PT.onClick = function (e) {
    const go = e.target.closest("[data-go]");
    if (go) { PT.sfx("tap"); PT.go(go.dataset.go, go.dataset.args ? JSON.parse(go.dataset.args) : {}); return; }
    if (e.target.closest("[data-signout]")) { PT.sfx("tap"); PT.signOut(); return; }
    const sp = e.target.closest("[data-say]");
    if (sp) PT.say(sp.dataset.say);
  };

  /* ---------- built-in screens: who is playing, and the hub ---------- */
  PT.screen("players", () => {
    const card = k => { const s = PT.saves[k];
      return `<button class="card player" data-play="${k}"><span class="face">${PT.esc(s.profile.face)}</span>
        <h2>${PT.esc(s.profile.name)}</h2><span class="tag">🪙 ${s.coins}</span></button>`; };
    return `<header class="hero"><h1>Paw Town</h1><p>Who is playing?</p></header>
      <div class="players">${card("a")}${card("b")}</div>`;
  }, el => {
    el.querySelectorAll("[data-play]").forEach(b => b.addEventListener("click", () => PT.signIn(b.dataset.play)));
  });

  PT.signIn = function (child) {
    PT.child = child;
    PT.rollDay();
    PT.hooks.signIn.forEach(h => h(child));
    // a feature may claim the first screen after sign-in (e.g. Christmas morning); first one wins
    for (const h of PT.hooks.firstScreen) { const s = h(child); if (s) return PT.go(s.screen || s, s.args || {}); }
    PT.go("hub");
  };

  /** Start a new day for the playing child once: zero the daily counters, then run newDay hooks. */
  PT.rollDay = function () {
    const s = PT.me(), today = PT.today();
    if (!s || s.daily.day === today) return false;
    PT.update(x => {
      x.daily = Object.assign(x.daily, { day: today, arcadeCoins: 0, minutesPlayed: 0 });
      PT.hooks.newDay.forEach(h => h(x, today));
    });
    return true;
  };

  PT.signOut = function () { PT.child = null; PT.go("players"); };

  PT.screen("hub", () => {
    const s = PT.me();
    if (!s) return PT.screens.players.render();
    const tiles = PT.tiles.filter(t => !t.show || t.show());
    return `<div class="top"><button class="btn small" data-signout>← Players</button><div>${PT.coinsBar()}</div></div>
      <header class="hero"><h1>Hi ${PT.esc(s.profile.name)}!</h1>${PT.speakBtn(`Hi ${s.profile.name}! Where shall we go?`)}</header>
      <div class="hub-tiles">${tiles.map(t => `<button class="card hub-tile" data-go="${t.screen}"><span class="ico">${t.icon}</span><b>${PT.esc(t.label)}</b></button>`).join("")}</div>`;
  }, () => PT.sayIfOn(`Where shall we go?`));

  /* ---------- start ---------- */
  PT.start = async function () {
    PT.loadSaves();
    await PT.loadContent();
    root.document.addEventListener("click", PT.onClick);
    if (canSpeak) root.document.body.classList.add("can-speak");
    setInterval(() => { PT.rollDay(); PT.hooks.tick.forEach(h => h(PT.now())); }, 60000);
    PT.go("players");
  };

  if (typeof module !== "undefined" && module.exports) module.exports = PT;
  else root.PT = PT;
})(typeof window !== "undefined" ? window : globalThis);
