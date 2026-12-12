"use strict";
/* World workstream: the shopkeepers' shops (content/npcs.json). Items come from content/items.json
   (their "shop"), plus the active event's shopItems. Prices come only from content. */
(function (root) {
  const PT = root.PT, L = root.PTWorldLogic, W = root.PTWorld;
  const state = { tab: {} };   // last tab open in each shop, for this visit only

  /** What a shopkeeper sells today. */
  W.stockOf = function (npcId) {
    return L.shopStock(PT.npc(npcId), PT.content.items, PT.content.npcs, W.activeEvent());
  };

  /** Buy one item from a shopkeeper. Returns { ok: true } or { ok: false, reason: "unknown" | "not-sold" | "short" }.
      Nothing changes unless the child can pay. */
  W.buy = function (npcId, key) {
    const item = PT.item(key);
    if (!item || !PT.me()) return { ok: false, reason: "unknown" };
    if (!W.stockOf(npcId).some(i => i.key === key)) return { ok: false, reason: "not-sold" };
    if (!PT.spend(item.price)) return { ok: false, reason: "short", need: item.price - PT.me().coins };
    PT.give(key, 1);
    W.progress("buy", 1, npcId);
    return { ok: true };
  };

  function tabsFor(npc, stock) {
    const used = new Set(stock.map(i => L.tabOf(i, npc)));
    return npc.shop.tabs.filter(t => used.has(t));
  }

  function itemCard(item, npcId) {
    const owned = (PT.me().inventory[item.key] || 0);
    const words = `${item.name}. ${item.price} coins.${owned ? ` You have ${owned}.` : ""}`;
    const short = PT.me().coins < item.price;
    return `<div class="card w-item ${short ? "short" : ""}">
      <button class="w-item-look" data-say="${PT.esc(words)}" aria-label="${PT.esc(words)}">${W.itemIcon(item)}
        <b>${PT.esc(item.name)}</b>${owned ? `<span class="w-owned">×${owned}</span>` : ""}</button>
      <button class="btn go w-buy" data-buy="${PT.esc(item.key)}" data-npc="${PT.esc(npcId)}">🪙 ${item.price}</button></div>`;
  }

  function shopScreen(args) {
    const npc = PT.npc(args.id);
    if (!npc || !npc.shop) return `${W.top()}<section class="card">${W.bubble("This shop is closed today.")}</section>`;
    const stock = W.stockOf(npc.id);
    const tabs = tabsFor(npc, stock);
    const tab = tabs.includes(state.tab[npc.id]) ? state.tab[npc.id] : tabs[0];
    const shown = stock.filter(i => L.tabOf(i, npc) === tab);
    const hello = args.say || W.line(npc.id, "hello");
    return `${W.top()}
      <section class="card w-npc">${W.portrait(npc.id, "big")}<div class="w-npc-talk"><h2>${PT.esc(npc.name)}</h2>${W.bubble(hello, "npcsay")}</div></section>
      ${tabs.length > 1 ? `<div class="w-tabs" role="tablist">${tabs.map(t => `<button class="btn ${t === tab ? "go" : ""}" role="tab"
        aria-selected="${t === tab}" data-tab="${t}" data-say="${W.TAB_NAME[t] || t}"><span class="emo">${W.TAB_ICON[t] || "🛍️"}</span> ${W.TAB_NAME[t] || t}</button>`).join("")}</div>` : ""}
      <div class="w-items">${shown.map(i => itemCard(i, npc.id)).join("") || `<section class="card">${W.bubble("Sold out! Come back soon.")}</section>`}</div>`;
  }

  PT.screen("npc-shop", shopScreen, (el, args) => {
    const npc = PT.npc(args.id);
    if (!npc) return;
    if (!args.say) { const b = el.querySelector("#npcsay"); if (b) PT.sayIfOn(b.textContent); W.progress("visit-place", 1, npc.id); }
    el.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => {
      state.tab[npc.id] = b.dataset.tab;
      PT.sfx("tap");
      PT.go("npc-shop", { id: npc.id, say: el.querySelector("#npcsay").textContent });
    }));
    el.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
      const item = PT.item(b.dataset.buy);
      const r = W.buy(npc.id, b.dataset.buy);
      if (r.ok) {
        PT.sfx("ok");
        PT.go("npc-shop", { id: npc.id, say: `${W.line(npc.id, "buy")} The ${item.name.toLowerCase()} is in your bag.` });
        PT.say(root.document.getElementById("npcsay").textContent);
      } else if (r.reason === "short") {
        PT.sfx("no");
        W.setBubble(el, "npcsay", `${W.line(npc.id, "short")} You need ${r.need} more.`);
      }
    }));
  });
})(typeof window !== "undefined" ? window : globalThis);
