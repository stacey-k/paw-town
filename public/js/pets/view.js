"use strict";
/* Pets and inventory: the "My pets" screen. The active pet large (painted and dressed), picture
   care bars, a speech line read aloud, big action buttons and a picker for food, toys, outfits and paint. */
(function (root) {
  const PT = root.PT, L = root.PetLogic, S = L.SETTINGS, C = () => root.PetCare, D = () => root.PetDraw;
  let lastLine = "";
  let backToNormal = null;

  PT.tile({ id: "pets", label: "My pets", icon: "🐾", screen: "pets", order: 10 });

  const ACTIONS = [
    ["feed", "Feed", "🍎"], ["play", "Play", "⚽"], ["bath", "Bath", "🛁"], ["sleep", "Sleep", "💤"],
    ["dress", "Dress up", "🎩"], ["paint", "Paint", "🎨"]
  ];

  function careBars(care) {
    return S.careBars.map(([k, label, icon, colour]) => {
      const v = Math.round(care[k]);
      const word = v >= 70 ? "full" : v >= S.low ? "half" : "low";
      return `<div class="pp-bar${v < S.low ? " low" : ""}" role="img" aria-label="${label}: ${word}">
        <span class="pp-bar-ico" aria-hidden="true">${icon}</span>
        <span class="pp-track"><span class="pp-fill" style="width:${v}%;background:${colour}"></span></span></div>`;
    }).join("");
  }

  function switcher(s) {
    if (s.pets.length < 2 && !L.canAdopt(s)) return "";
    const thumbs = s.pets.map((p, i) => `<button class="pp-thumb${i === Math.min(s.activePet, s.pets.length - 1) ? " on" : ""}" data-pet="${i}" aria-label="${PT.esc(p.name)}">
      <img alt="" data-thumb="${i}"><span class="pp-thumb-emoji" aria-hidden="true">${S.speciesEmoji[p.species] || "🐾"}</span><b>${PT.esc(p.name)}</b></button>`).join("");
    const add = L.canAdopt(s) ? `<button class="pp-thumb pp-add" data-go="adopt" aria-label="Adopt a pet"><span class="pp-plus">＋</span><b>Adopt</b></button>` : "";
    return `<div class="pp-switch">${thumbs}${add}</div>`;
  }

  PT.screen("pets", args => {
    const s = PT.me();
    if (!s) return PT.screens.players.render();
    if (!s.pets.length) return PT.screens.adopt.render(args);
    const p = L.activePet(s), m = C().moodNow(p);
    lastLine = args.line || L.moodLine(m.mood, p.name);
    const acts = ACTIONS.map(([id, label, icon]) => `<button class="pp-act" data-act="${id}"><span aria-hidden="true">${icon}</span><b>${label}</b></button>`).join("");
    return `<div class="top">${PT.backBtn()}<div>${PT.coinsBar()}</div></div>
      ${switcher(s)}
      <section class="card pp-stage mood-${m.mood}">
        <div class="pp-namebar"><h1>${PT.esc(p.name)}</h1><span class="tag">${PT.esc((PT.species(p.species) || {}).label || p.species)}</span></div>
        <div class="pp-pet"><canvas id="pp-canvas" aria-label="${PT.esc(p.name)}"></canvas>
          <span class="pp-need" ${m.icon ? "" : "hidden"} aria-hidden="true">${m.icon}</span></div>
        <div class="pp-say"><p id="pp-line">${PT.esc(lastLine)}</p>${PT.speakBtn(lastLine)}</div>
        <div class="pp-bars">${careBars(p.care)}</div>
      </section>
      <div class="pp-acts">${acts}<button class="pp-act" data-go="inventory"><span aria-hidden="true">🎒</span><b>My bag</b></button></div>
      <section class="card pp-panel pp-picker" hidden></section>`;
  }, (el, args) => {
    const s = PT.me();
    if (!s || !s.pets.length) return PT.screens.adopt.after(el, args);
    wire(el);
    draw(el);
    PT.sayIfOn(lastLine);
    if (args.picker) openPicker(el, args.picker);
  });

  function draw(el) {
    const p = L.activePet(PT.me());
    const canvas = el.querySelector("#pp-canvas");
    if (canvas) D().drawPet(canvas, p, C().moodNow(p).mood);
    el.querySelectorAll("img[data-thumb]").forEach(async img => {
      const q = PT.me().pets[+img.dataset.thumb];
      const url = q && await D().petPicture(q.species, q.paint);
      if (url) { img.src = url; img.parentElement.classList.add("has-pic"); }
    });
  }

  /** Redraw the stage after an action, without leaving the screen. */
  function show(el, res) {
    const p = L.activePet(PT.me());
    const m = C().moodNow(p);
    lastLine = res ? res.line : L.moodLine(m.mood, p.name);
    const stage = el.querySelector(".pp-stage");
    if (!stage) return;
    stage.className = `card pp-stage mood-${m.mood}`;
    el.querySelector("#pp-line").textContent = lastLine;
    const sp = stage.querySelector(".speak"); if (sp) sp.dataset.say = lastLine;
    const need = stage.querySelector(".pp-need"); need.textContent = m.icon; need.hidden = !m.icon;
    stage.querySelector(".pp-bars").innerHTML = careBars(p.care);
    draw(el);
    if (res) { PT.say(lastLine); if (!res.ok) PT.sfx("no"); }
    clearTimeout(backToNormal);
    if (m.mood === "excited") backToNormal = setTimeout(() => { if (PT.current && PT.current.name === "pets") show(el, null); }, S.excitedMs + 50);
  }

  /** The things a child owns that fit an action. */
  function owned(cats) {
    const inv = PT.me().inventory;
    return Object.keys(inv).filter(k => inv[k] > 0 && cats.includes(L.catOf(k))).map(k => ({ key: k, n: inv[k], item: PT.item(k) })).filter(x => x.item);
  }

  const PICKERS = {
    feed: { title: "Pick a snack", cats: ["food"], empty: "No snacks yet. Buy some at the shop!" },
    play: { title: "Pick a toy", cats: ["toy"], free: ["tickle", "Tickle", "🤗"] },
    dress: { title: "Dress up", cats: ["hat", "eyes", "extra"], empty: "No clothes yet. Visit the outfit shop!" },
    paint: { title: "Pick a paint brush", cats: ["paint"], empty: "No paint brushes yet." }
  };

  function openPicker(el, kind) {
    const P = PICKERS[kind], box = el.querySelector(".pp-picker");
    if (!P || !box) return;
    const p = L.activePet(PT.me());
    const wearing = k => ["hat", "eyes", "extra"].includes(L.catOf(k)) && L.outfitKey(L.catOf(k), p.outfit[L.catOf(k)]) === k;
    const items = owned(P.cats);
    const buttons = items.map(({ key, n, item }) => {
      const on = wearing(key) || (L.catOf(key) === "paint" && L.idOf(key) === p.paint);
      const count = ["food"].includes(L.catOf(key)) || (n > 1 && L.catOf(key) === "toy") ? `<i class="pp-count">${n}</i>` : "";
      return `<button class="pp-item${on ? " on" : ""}" data-use="${PT.esc(key)}" aria-pressed="${on}">${D().itemIcon(item)}<b>${PT.esc(item.name)}</b>${count}</button>`;
    }).join("");
    const free = P.free ? `<button class="pp-item" data-use=""><span class="pp-ico">${P.free[2]}</span><b>${P.free[1]}</b></button>` : "";
    const empty = !items.length && P.empty ? `<p class="pp-empty">${PT.esc(P.empty)}</p>` : "";
    box.innerHTML = `<div class="pp-head"><h2>${P.title}</h2>${PT.speakBtn(P.title + (empty ? ". " + P.empty : ""))}
      <button class="btn small" data-close aria-label="Close">✕</button></div>
      <div class="pp-items">${free}${buttons}</div>${empty}`;
    box.hidden = false;
    box.dataset.kind = kind;
    D().fixItemArt(box);
    PT.say(P.title + (empty ? ". " + P.empty : ""));
    box.scrollIntoView && box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    box.querySelector("[data-close]").addEventListener("click", () => { box.hidden = true; PT.sfx("tap"); });
    box.querySelectorAll("[data-use]").forEach(b => b.addEventListener("click", () => {
      const key = b.dataset.use;
      const res = kind === "play" ? C().play(key || null) : C().use(key);
      show(el, res);
      if (kind === "feed" || kind === "dress" || kind === "paint" || kind === "play") openPicker(el, kind);
    }));
  }

  function wire(el) {
    el.querySelectorAll("[data-pet]").forEach(b => b.addEventListener("click", () => {
      PT.update(s => { s.activePet = +b.dataset.pet; });
      PT.sfx("tap");
      PT.go("pets", {});
    }));
    el.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => {
      const act = b.dataset.act;
      PT.sfx("tap");
      if (act === "bath") return show(el, C().bath());
      if (act === "sleep") return show(el, C().sleep());
      openPicker(el, act);
    }));
  }

  /** Called every minute while this screen shows, so the bars drift down. */
  function refresh() {
    const el = root.document.getElementById("app");
    if (el && el.querySelector(".pp-stage")) show(el, null);
  }

  root.PetView = { refresh };
})(typeof window !== "undefined" ? window : globalThis);
