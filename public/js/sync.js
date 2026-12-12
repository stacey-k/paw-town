"use strict";
/* Paw Town platform (workstream P): picture-password sign-in and background save sync with the
   save API (contracts/api.md). Offline-first: if the API cannot be reached (a local `npm start`,
   no wifi), the shell's own "Who is playing?" screen and the saves in this browser carry on as before.
   Exposes window.PTPlatform for the grown-ups screen (checkPin, saveFamily, resetPictures, changePin). */
(function (root) {
  const PT = root.PT;
  const SYNC = { everyMs: 5000, probeMs: 3000, callMs: 8000 };
  const AUTH_KEY = "paw-town-auth";            // tokens and a PIN check for offline use; never the pictures
  const P = {
    online: false, setup: false, setupCode: false, pictures: [],
    lastPut: {}, pending: {}, timers: {}, parentToken: null, lastPinError: "",
    now: () => Date.now()
  };
  const localPlayers = PT.screens.players;      // the shell's screen, kept for offline play

  /* ---------- talking to the API ---------- */
  async function api(method, path, body, token) {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctl && setTimeout(() => ctl.abort(), path === "/api/health" ? SYNC.probeMs : SYNC.callMs);
    try {
      const headers = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const r = await root.fetch(path, { method, headers, cache: "no-store", signal: ctl && ctl.signal,
        body: body === undefined ? undefined : JSON.stringify(body) });
      let data = null;
      try { data = await r.json(); } catch (e) { /* empty or not JSON */ }
      return { status: r.status, body: data };
    } catch (e) { return { status: 0, body: null }; }
    finally { if (timer) clearTimeout(timer); }
  }

  /** Is the real save API here? (The local server answers /api/health with 404, so it counts as offline.) */
  async function probe() {
    const r = await api("GET", "/api/health");
    if (r.status !== 200 || !r.body || r.body.app !== "paw-town") return (P.online = false);
    try { const pics = await root.fetch("content/signin-pictures.json"); P.pictures = (await pics.json()).pictures; }
    catch (e) { return (P.online = false); }
    P.setup = !!r.body.setup; P.setupCode = !!r.body.setupCode;
    return (P.online = true);
  }

  /* ---------- what this browser remembers ---------- */
  const auth = () => PT.store.get(AUTH_KEY) || {};
  const keepAuth = fn => { const a = auth(); fn(a); PT.store.set(AUTH_KEY, a); };
  function token(child) {
    const t = auth()[child];
    return t && t.token && Date.parse(t.expires) > P.now() ? t.token : null;
  }
  const dropToken = child => keepAuth(a => { if (a[child]) a[child].token = null; });

  /* ---------- sync: later updatedAt wins ---------- */
  /** A save with nothing earned yet (a new device makes one with today's time; it must not win). */
  const isBlank = s => !s || (!s.pets.length && !s.coins && !s.stars && !s.bank && !s.learning.rounds && !Object.keys(s.inventory).length);
  /** Which copy to keep: "server", "local" or "same". `synced` = this browser has synced this child before. */
  function pick(local, server, synced) {
    if (!server) return "local";
    if (!local) return "server";
    const l = Date.parse(local.updatedAt), s = Date.parse(server.updatedAt);
    if (l === s) return "same";
    if (!synced && isBlank(local)) return "server";
    return s > l ? "server" : "local";
  }
  function useServerCopy(child, save) {
    PT.saves[child] = root.PawSave.upgradeSave(save, child);
    PT.persist();
    keepAuth(a => { a[child] = Object.assign(a[child] || {}, { synced: true }); });
    if (PT.child === child && PT.current && PT.current.name === "hub") PT.go("hub");
  }

  /** On sign-in: fetch the child's save and keep whichever copy is newer. */
  async function pull(child) {
    const tok = token(child);
    if (!tok) return "no-token";
    const r = await api("GET", "/api/save", undefined, tok);
    if (r.status === 401) { dropToken(child); return "signed-out"; }
    if (r.status !== 200 && r.status !== 404) return "offline";
    const choice = pick(PT.saves[child], r.status === 200 ? r.body : null, !!(auth()[child] || {}).synced);
    if (choice === "server") useServerCopy(child, r.body);
    else if (choice === "local") { P.pending[child] = true; await flush(child); }
    else keepAuth(a => { a[child].synced = true; });
    loadFamily(tok);
    return choice;
  }

  /** Called after every save (PT.hooks.save): send it, at most once every 5 seconds. */
  function queue(child) {
    P.pending[child] = true;
    if (P.timers[child] || !P.online || !token(child)) return;
    const wait = Math.max(0, (P.lastPut[child] || 0) + SYNC.everyMs - P.now());
    P.timers[child] = setTimeout(() => { P.timers[child] = null; flush(child); }, wait);
    if (P.timers[child].unref) P.timers[child].unref();
  }

  async function flush(child) {
    const tok = token(child);
    if (!P.pending[child] || !P.online || !tok) return "skip";
    P.pending[child] = false;
    P.lastPut[child] = P.now();
    const r = await api("PUT", "/api/save", PT.saves[child], tok);
    if (r.status === 200) { keepAuth(a => { a[child].synced = true; }); return "sent"; }
    if (r.status === 409 && r.body && r.body.save) { useServerCopy(child, r.body.save); return "took-newer"; }
    if (r.status === 401) { dropToken(child); return "signed-out"; }
    if (r.status === 400) { root.console && console.warn("Paw Town: the server refused this save", r.body); return "refused"; }
    P.pending[child] = true;                                   // offline or too soon: try again later
    if (r.status === 429) queue(child);
    return "later";
  }

  async function loadFamily(tok) {
    const r = await api("GET", "/api/family", undefined, tok);
    if (r.status === 200 && r.body) { PT.family = Object.assign(PT.family || {}, r.body); PT.persist(); }
  }

  /* ---------- signing in ---------- */
  /** Check a child's pictures. Returns "ok", "wrong", "locked", "not-set-up" or "offline". */
  async function signInWithPictures(child, pictures) {
    const r = await api("POST", "/api/signin", { child, pictures });
    if (r.status === 200) { keepAuth(a => { a[child] = Object.assign(a[child] || {}, { token: r.body.token, expires: r.body.expires }); }); return "ok"; }
    return { 401: "wrong", 429: "locked", 409: "not-set-up" }[r.status] || "offline";
  }

  /* ---------- grown-ups ---------- */
  async function pinCheckHash(pin, salt) {
    const sub = root.crypto && root.crypto.subtle;
    if (!sub) return null;                                    // only on https or localhost
    const enc = new TextEncoder(), key = await sub.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
    const bits = await sub.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 10000 }, key, 256);
    return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, "0")).join("");
  }
  async function rememberPin(pin) {
    const salt = Math.random().toString(36).slice(2) + P.now();
    const hash = await pinCheckHash(pin, salt);
    if (hash) keepAuth(a => { a.pin = { salt, hash }; });
  }
  /** true = right PIN, false = wrong (or locked: see lastPinError), null = can't check here (offline, never set). */
  async function checkPin(pin) {
    P.lastPinError = "";
    if (P.online) {
      const r = await api("POST", "/api/parent", { pin: String(pin) });
      if (r.status === 200) { P.parentToken = r.body.parentToken; await rememberPin(String(pin)); return true; }
      if (r.status === 401) { P.lastPinError = "wrong"; return false; }
      if (r.status === 429) { P.lastPinError = "locked"; return false; }
    }
    const saved = auth().pin;
    if (!saved) return null;
    const ok = (await pinCheckHash(String(pin), saved.salt)) === saved.hash;
    if (!ok) P.lastPinError = "wrong";
    return ok;
  }
  const asParent = async (method, path, body) => P.parentToken ? (await api(method, path, body, P.parentToken)).status === 200 : false;

  /* ---------- screens ---------- */
  const pic = id => P.pictures.find(p => p.id === id) || { id, emoji: "❓", bg: "#eee" };
  const slots = chosen => `<div class="pp-slots" aria-label="${chosen.length} of 3">${[0, 1, 2].map(i =>
    `<span class="pp-slot${chosen[i] ? " on" : ""}">${chosen[i] ? pic(chosen[i]).emoji : ""}</span>`).join("")}</div>`;
  const grid = () => `<div class="pp-grid">${P.pictures.map(p =>
    `<button class="pp-pic" data-pp-pic="${p.id}" style="background:${p.bg}" aria-label="${PT.esc(p.label)}">${p.emoji}</button>`).join("")}</div>`;
  const undoBtn = chosen => chosen.length ? `<button class="btn small" data-pp-undo>↩ Undo</button>` : "";
  const msg = (text, cls = "") => `<p class="pp-msg ${cls}" role="status">${text ? PT.esc(text) + " " + PT.speakBtn(text) : ""}</p>`;
  function wirePictures(el, chosen, done) {
    el.querySelectorAll("[data-pp-pic]").forEach(b => b.addEventListener("click", () => {
      if (chosen.length >= 3) return;
      PT.sfx("tap"); chosen.push(b.dataset.ppPic); done();
    }));
    const u = el.querySelector("[data-pp-undo]");
    if (u) u.addEventListener("click", () => { chosen.pop(); done(); });
  }

  PT.screen("players", args => {
    if (!P.online) return localPlayers.render(args);
    if (!P.setup) return `<header class="hero"><h1>Paw Town</h1><p>Welcome! A grown-up needs to set up Paw Town first.</p></header>
      <div class="card pp-box"><button class="btn big go" data-go="pp-setup">Grown-up: set up</button></div>`;
    const card = k => { const s = PT.saves[k];
      return `<button class="card player" data-pp-child="${k}"><span class="face">${PT.esc(s.profile.face)}</span><h2>${PT.esc(s.profile.name)}</h2></button>`; };
    return `<header class="hero"><h1>Paw Town</h1><p>Who is playing? ${PT.speakBtn("Who is playing? Tap your face.")}</p></header>
      <div class="players">${card("a")}${card("b")}</div>`;
  }, (el, args) => {
    if (!P.online) return localPlayers.after && localPlayers.after(el, args);
    el.querySelectorAll("[data-pp-child]").forEach(b => b.addEventListener("click", () => {
      PT.sfx("tap"); PT.go("pp-pics", { child: b.dataset.ppChild, chosen: [] });
    }));
    if (P.setup) PT.sayIfOn("Who is playing? Tap your face.");
  });

  PT.screen("pp-pics", ({ child, chosen = [], note = "", locked = false }) => {
    const s = PT.saves[child];
    return `<div class="top">${PT.backBtn("players", "← Back")}</div>
      <header class="pp-who"><span class="face">${PT.esc(s.profile.face)}</span><h2>${PT.esc(s.profile.name)}</h2></header>
      <div class="card pp-box">${locked ? "" : `<p class="pp-ask">Tap your 3 secret pictures ${PT.speakBtn("Tap your 3 secret pictures.")}</p>
      ${slots(chosen)}${grid()}`}${msg(note, locked ? "rest" : "")}<div class="row">${locked ? "" : undoBtn(chosen)}</div></div>`;
  }, (el, args) => {
    const { child, chosen = [] } = args;
    if (!args.note) PT.sayIfOn("Tap your 3 secret pictures.");
    else PT.say(args.note);
    wirePictures(el, chosen, async () => {
      if (chosen.length < 3) return PT.go("pp-pics", { child, chosen });
      PT.go("pp-pics", { child, chosen, note: "Let me check…" });
      const result = await signInWithPictures(child, chosen);
      if (result === "ok") { PT.sfx("ok"); await pull(child); return PT.signIn(child); }
      if (result === "wrong") { PT.sfx("no"); return PT.go("pp-pics", { child, chosen: [], note: "Not quite, try again." }); }
      if (result === "locked") return PT.go("pp-pics", { child, chosen: [], locked: true, note: "Time for a little rest. Try again soon, or ask a grown-up." });
      if (result === "not-set-up") { P.setup = false; return PT.go("players"); }
      P.online = false; PT.signIn(child);                        // the internet went away: play on this device
    });
  });

  /* first run: a grown-up sets the PIN, then each child picks and repeats 3 pictures */
  let setup = null;
  const freshSetup = () => ({ step: P.setupCode ? "code" : "pin", code: "", pin: "", pics: { a: [], b: [] }, again: [], note: "" });
  const setupStep = st => {
    if (st.step === "code") return `<h2>Setup code</h2><p>Type the setup code you saved in Cloudflare.</p>
      <input class="pp-input" id="pp-code" autocomplete="off" value="${PT.esc(st.code)}"><button class="btn big go" data-pp-next>Next</button>`;
    if (st.step === "pin") return `<h2>Grown-up PIN</h2><p>Choose a 4-digit PIN. It opens the grown-ups page. Children don't need it.</p>
      <input class="pp-input" id="pp-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN">
      <input class="pp-input" id="pp-pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN again">
      <button class="btn big go" data-pp-next>Next</button>`;
    if (st.step === "done") return `<h2>All set!</h2><p>Paw Town is ready. Each child taps their face, then their 3 pictures.</p>
      <button class="btn big go" data-go="players">Start playing</button>`;
    const kid = PT.saves[st.step], first = st.pics[st.step].length < 3, chosen = first ? st.pics[st.step] : st.again;
    const say = first ? `${kid.profile.name}, choose 3 secret pictures.` : `${kid.profile.name}, tap the same 3 pictures again.`;
    return `<header class="pp-who"><span class="face">${PT.esc(kid.profile.face)}</span><h2>${PT.esc(say)}</h2>${PT.speakBtn(say)}</header>
      ${slots(chosen)}${grid()}<div class="row">${undoBtn(chosen)}</div>`;
  };
  PT.screen("pp-setup", () => {
    setup = setup || freshSetup();
    return `<div class="top">${PT.backBtn("players", "← Back")}</div><div class="card pp-box pp-setup">${setupStep(setup)}${msg(setup.note, "warn")}</div>`;
  }, el => {
    const st = setup, again = note => { st.note = note || ""; PT.go("pp-setup"); };
    const next = el.querySelector("[data-pp-next]");
    if (next) next.addEventListener("click", () => {
      if (st.step === "code") { st.code = el.querySelector("#pp-code").value.trim(); st.step = "pin"; return again(); }
      const p1 = el.querySelector("#pp-pin").value, p2 = el.querySelector("#pp-pin2").value;
      if (!/^\d{4}$/.test(p1)) return again("The PIN needs exactly 4 numbers.");
      if (p1 !== p2) return again("The two PINs are different. Try again.");
      st.pin = p1; st.step = "a"; again();
    });
    if (st.step !== "a" && st.step !== "b") return;
    const kid = st.step, first = st.pics[kid].length < 3, chosen = first ? st.pics[kid] : st.again;
    wirePictures(el, chosen, async () => {
      if (chosen.length < 3 || first) return again();
      if (st.again.join() !== st.pics[kid].join()) { st.pics[kid] = []; st.again = []; return again("Those didn't match. Let's choose again."); }
      st.again = [];
      if (kid === "a") { st.step = "b"; return again(); }
      const r = await api("POST", "/api/setup", { code: st.code, pin: st.pin, pictures: st.pics });
      if (r.status === 200) { P.parentToken = r.body.parentToken; P.setup = true; await rememberPin(st.pin); st.step = "done"; return again(); }
      if (r.status === 409) { P.setup = true; setup = null; return PT.go("players"); }
      if (r.status === 403) { setup = freshSetup(); return again("That setup code isn't right."); }
      st.pics = { a: [], b: [] }; st.step = "a";
      again(r.status === 0 ? "Can't reach the internet. Try again." : "Something went wrong. Try again.");
    });
  });

  /* ---------- styles (all prefixed pp-) ---------- */
  const CSS = `.pp-box{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}
.pp-who{display:flex;align-items:center;gap:12px;justify-content:center;flex-wrap:wrap}.pp-who .face{font-size:3rem}
.pp-ask{font-family:var(--display);font-size:1.5rem;font-weight:800;margin:0}
.pp-slots{display:flex;gap:12px}.pp-slot{width:64px;height:64px;border:3px dashed var(--ink);border-radius:18px;display:grid;place-items:center;font-size:2.2rem;background:#fff}
.pp-slot.on{border-style:solid;background:var(--sun)}
.pp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;width:min(100%,460px)}
.pp-pic{aspect-ratio:1;min-height:72px;border:3px solid var(--ink);border-radius:22px;box-shadow:0 5px 0 var(--ink);font-size:clamp(2.6rem,11vw,4.2rem);cursor:pointer;line-height:1}
.pp-pic:active{transform:translateY(4px);box-shadow:0 1px 0 var(--ink)}
.pp-msg{min-height:1.6em;margin:0;font-size:1.3rem;font-weight:700}.pp-msg.rest{font-size:1.5rem}.pp-msg.warn{color:#b3261e}
.pp-input{font-size:1.6rem;padding:10px 14px;border:3px solid var(--ink);border-radius:14px;width:min(100%,260px);text-align:center}
.pp-setup h2{margin-top:4px}`;
  function addStyles() {
    if (!root.document || root.document.getElementById("pp-css")) return;
    const st = root.document.createElement("style");
    st.id = "pp-css"; st.textContent = CSS;
    root.document.head.appendChild(st);
  }

  /* ---------- start ---------- */
  async function init() {
    addStyles();
    PT.hooks.save.push(s => queue(s.child));
    PT.hooks.tick.push(() => ["a", "b"].forEach(c => { if (P.pending[c]) queue(c); }));
    if (await probe() && PT.current && PT.current.name === "players") PT.go("players");
  }

  const PTPlatform = {
    state: P, online: () => P.online, checkPin,
    get lastPinError() { return P.lastPinError; },
    saveFamily: () => asParent("PUT", "/api/family", Object.assign({ version: 1 }, PT.family)),
    resetPictures: (child, pictures) => asParent("POST", "/api/parent/pictures", { child, pictures }),
    changePin: async pin => (await asParent("POST", "/api/parent/pin", { pin: String(pin) })) && (await rememberPin(String(pin)), true),
    openSetup: () => { setup = null; PT.go("pp-setup"); },
    _test: { api, probe, pick, isBlank, pull, queue, flush, signInWithPictures, init }
  };
  root.PTPlatform = PTPlatform;
  if (typeof module !== "undefined" && module.exports) module.exports = PTPlatform;
  else init();
})(typeof window !== "undefined" ? window : globalThis);
