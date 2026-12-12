"use strict";
/* Pets and inventory: the "My bag" screen. Everything the child owns, grouped by category, with
   counts and Use buttons that feed, play, dress or paint the active pet. */
(function (root) {
  const PT = root.PT, L = root.PetLogic, S = L.SETTINGS;

  /** The child's things grouped by category, in SETTINGS.categories order. Unknown categories go last. */
  function groups(inventory, findItem) {
    const out = [];
    const known = S.categories.map(c => c[0]);
    const keys = Object.keys(inventory || {}).filter(k => inventory[k] > 0).sort();
    for (const [cat, label, icon] of S.categories) {
      const list = keys.filter(k => L.catOf(k) === cat).map(k => ({ key: k, n: inventory[k], item: findItem(k) }));
      if (list.length) out.push({ cat, label, icon, list });
    }
    const other = keys.filter(k => !known.includes(L.catOf(k))).map(k => ({ key: k, n: inventory[k], item: findItem(k) }));
    if (other.length) out.push({ cat: "other", label: "Other things", icon: "🎁", list: other });
    return out;
  }

  const USE_LABEL = { eat: "Feed", play: "Play", wear: "Wear", paint: "Paint" };
  const prettyKey = k => L.idOf(k).replace(/-/g, " ").replace(/^./, c => c.toUpperCase());

  PT.screen("inventory", () => {
    const s = PT.me();
    if (!s) return PT.screens.players.render();
    const pet = L.activePet(s);
    const gs = groups(s.inventory, PT.item);
    const body = gs.length ? gs.map(g => `
      <section class="card pp-panel">
        <div class="pp-head"><h2><span aria-hidden="true">${g.icon}</span> ${PT.esc(g.label)}</h2>${PT.speakBtn(g.label)}</div>
        <div class="pp-items">${g.list.map(({ key, n, item }) => {
          const name = item ? item.name : prettyKey(key);
          const verb = item && USE_LABEL[item.use];
          const wearing = pet && item && item.use === "wear" && L.outfitKey(L.catOf(key), pet.outfit[L.catOf(key)]) === key;
          const painted = pet && item && item.use === "paint" && L.idOf(key) === pet.paint;
          const label = wearing ? "Take off" : painted ? "On now" : verb;
          return `<div class="pp-item pp-inv${wearing || painted ? " on" : ""}">
            <button class="pp-inv-pic" data-say="${PT.esc(name)}" aria-label="${PT.esc(name)}">${root.PetDraw.itemIcon(item, key)}</button>
            <b>${PT.esc(name)}</b>${n > 1 ? `<i class="pp-count">${n}</i>` : ""}
            ${verb && pet ? `<button class="btn small pp-use" data-use="${PT.esc(key)}" ${painted ? "disabled" : ""}>${label}</button>` : ""}
          </div>`; }).join("")}</div>
      </section>`).join("")
      : `<section class="card pp-panel"><p class="pp-big">🎒</p><p class="pp-empty">Your bag is empty. Earn coins and visit the shops!</p></section>`;
    return `<div class="top">${PT.backBtn("pets")}<div>${PT.coinsBar()}</div></div>
      <header class="hero pp-head"><h1>My bag</h1>${PT.speakBtn(gs.length ? "My bag. Tap a picture to hear its name." : "Your bag is empty. Earn coins and visit the shops!")}</header>
      <p class="pp-line" id="pp-inv-line" hidden></p>
      ${body}`;
  }, el => {
    root.PetDraw.fixItemArt(el);
    PT.sayIfOn(Object.keys(PT.me().inventory).length ? "My bag" : "Your bag is empty. Earn coins and visit the shops!");
    el.querySelectorAll("[data-use]").forEach(b => b.addEventListener("click", () => {
      const res = root.PetCare.use(b.dataset.use);
      if (!res.ok) { PT.sfx("no"); PT.say(res.line); const p = el.querySelector("#pp-inv-line"); p.textContent = res.line; p.hidden = false; return; }
      PT.go("pets", { line: res.line });
    }));
  });

  root.PetInventory = { groups };
})(typeof window !== "undefined" ? window : globalThis);
