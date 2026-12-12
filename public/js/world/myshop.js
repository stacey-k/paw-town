"use strict";
/* World workstream: My shop, Neopets style. The child puts things from their bag on the shelf, sets
   a price with big buttons, and customers buy while the shop is open. Coins wait in the till.
   Sale numbers live in PTWorldLogic.SETTINGS.myShop. Uses save.shop (created on first open). */
(function (root) {
  const PT = root.PT, L = root.PTWorldLogic, W = root.PTWorld;
  const SET = L.SETTINGS.myShop;
  const lastCheck = {};        // child -> time (ms) sales were last worked out, kept in memory
  const recent = {};           // child -> latest sales this session, newest first

  const blankShop = () => ({ open: true, till: 0, stock: [] });

  /** Make sure the playing child has a shop. */
  W.ensureShop = function () {
    const s = PT.me();
    if (!s) return null;
    if (!s.shop) PT.update(x => { x.shop = blankShop(); });
    return PT.me().shop;
  };

  /** Work out sales since the last check. rand is replaceable for tests. Returns what sold. */
  W.catchUpSales = function (now = PT.now(), rand = Math.random) {
    const s = PT.me();
    if (!s || !s.shop) return [];
    const child = PT.child, t = now.getTime();
    if (!lastCheck[child]) lastCheck[child] = Date.parse(s.updatedAt) || t;
    const steps = L.stepsIn(t - lastCheck[child]);
    if (!steps) return [];
    // keep the leftover minutes for next time, but never carry more than the cap
    lastCheck[child] = Math.max(lastCheck[child] + steps * SET.stepMinutes * 60000, t - SET.stepMinutes * 60000);
    let sold = [];
    PT.update(x => { sold = L.runSales(x.shop, steps, PT.item, rand); });
    if (sold.length) recent[child] = sold.concat(recent[child] || []).slice(0, 6);
    return sold;
  };

  /** Move one of an item from the bag onto the shelf. Returns "" or a reason it can't. */
  W.stockItem = function (key) {
    const shop = W.ensureShop(), item = PT.item(key);
    const problem = L.stockProblem(shop, item, PT.me().inventory[key] || 0);
    if (problem) return problem;
    PT.give(key, -1);
    PT.update(s => {
      const line = s.shop.stock.find(l => l.item === key);
      if (line) line.count += 1;
      else s.shop.stock.push({ item: key, price: L.clampPrice(L.basePrice(item)), count: 1 });
    });
    return "";
  };

  /** Take one back off the shelf into the bag. */
  W.unstockItem = function (key) {
    const s = PT.me();
    if (!s || !s.shop || !s.shop.stock.some(l => l.item === key)) return false;
    PT.update(x => {
      const line = x.shop.stock.find(l => l.item === key);
      line.count -= 1;
      if (line.count <= 0) x.shop.stock.splice(x.shop.stock.indexOf(line), 1);
    });
    PT.give(key, 1);
    return true;
  };

  W.setPrice = function (key, change) {
    PT.update(s => { const line = s.shop && s.shop.stock.find(l => l.item === key); if (line) line.price = L.clampPrice(line.price + change); });
  };

  /** Empty the till into the child's coins. */
  W.collectTill = function () {
    const s = PT.me();
    const n = s && s.shop ? s.shop.till : 0;
    if (!n) return 0;
    PT.update(x => { x.shop.till = 0; });
    PT.addCoins(n, "shop");
    return n;
  };

  /* ---------- screen ---------- */
  function priceFace(line) {
    const chance = L.buyChance(line.price, L.basePrice(PT.item(line.item)));
    if (chance >= 0.8) return { face: "😀", words: "A bargain! It will sell fast." };
    if (chance >= 0.25) return { face: "🙂", words: "A fair price. It will sell soon." };
    return { face: "🤔", words: "That is a lot! It may take a long time to sell." };
  }

  function shelfLine(line) {
    const item = PT.item(line.item) || { key: line.item, name: line.item };
    const f = priceFace(line);
    const words = `${item.name}. You have ${line.count} on the shelf for ${line.price} coins each. ${f.words}`;
    return `<li class="card w-line">
      <div class="row w-line-head"><button class="w-item-look" data-say="${PT.esc(words)}" aria-label="${PT.esc(words)}">${W.itemIcon(item)}
        <b>${PT.esc(item.name)}</b><span class="w-owned">×${line.count}</span></button>
        <button class="btn small w-back" data-unstock="${PT.esc(line.item)}" aria-label="Take one back">↩️ Take back</button></div>
      <div class="w-price">${SET.priceSteps.filter(n => n < 0).map(n => `<button class="btn w-step" data-price="${n}" data-key="${PT.esc(line.item)}" aria-label="${n} coins">${n}</button>`).join("")}
        <span class="w-price-now" data-say="${PT.esc(f.words)}">🪙 ${line.price} <span aria-hidden="true">${f.face}</span></span>
        ${SET.priceSteps.filter(n => n > 0).map(n => `<button class="btn w-step" data-price="${n}" data-key="${PT.esc(line.item)}" aria-label="plus ${n} coins">+${n}</button>`).join("")}</div></li>`;
  }

  function bagCard(key, n) {
    const item = PT.item(key);
    if (!item) return "";
    const keep = item.rarity === "event" && !SET.sellEventItems;
    const words = keep ? `${item.name}. This is a special present, so keep it!` : `${item.name}. You have ${n}. Tap the shelf button to sell one.`;
    return `<div class="card w-item">
      <button class="w-item-look" data-say="${PT.esc(words)}" aria-label="${PT.esc(words)}">${W.itemIcon(item)}<b>${PT.esc(item.name)}</b><span class="w-owned">×${n}</span></button>
      ${keep ? `<span class="w-keep" data-say="${PT.esc(words)}">💝 Keep</span>` : `<button class="btn go w-buy" data-stock="${PT.esc(key)}">🧺 Sell</button>`}</div>`;
  }

  function myShopScreen(args) {
    const shop = W.ensureShop();
    const s = PT.me();
    const bag = Object.entries(s.inventory).filter(([k, n]) => n > 0 && PT.item(k));
    const sold = recent[PT.child] || [];
    const talk = args.say || (shop.stock.length ? "Customers are shopping! Come back later to empty the till."
      : "Your shelf is empty. Pick things from your bag to sell.");
    return `${W.top()}
      <section class="card w-till"><span class="w-till-ico" aria-hidden="true">🧺</span>
        <div class="w-till-main"><h2>My shop</h2>${W.bubble(talk, "shopsay")}</div></section>
      <section class="card w-till row spread">
        <button class="w-item-look" data-say="${PT.esc(`There are ${shop.till} coins in the till.`)}"><span class="w-ico"><span class="emo">💰</span></span><b>🪙 ${shop.till}</b></button>
        <button class="btn big go" data-collect ${shop.till ? "" : "disabled"}>Collect</button>
        <button class="btn big ${shop.open ? "" : "go"}" data-open aria-pressed="${shop.open}">${shop.open ? "🟢 Open" : "🔴 Closed"}</button></section>
      ${sold.length ? `<section class="card w-sold"><h3>Sold</h3><div class="row">${sold.map(x => `<span class="tag">${(PT.item(x.item) || {}).emoji || "🎁"} 🪙 ${x.price}</span>`).join("")}</div></section>` : ""}
      <h3 class="shelf-title w-shelf-title" style="--c:var(--puzzle)">🧺 On my shelf</h3>
      <ul class="w-lines">${shop.stock.map(shelfLine).join("") || `<li class="w-empty" data-say="Nothing on the shelf yet. Tap Sell on something in your bag.">Nothing on the shelf yet 🔊</li>`}</ul>
      <h3 class="shelf-title w-shelf-title" style="--c:var(--spell)">🎒 My bag</h3>
      <div class="w-items">${bag.map(([k, n]) => bagCard(k, n)).join("") || `<section class="card">${W.bubble("Your bag is empty. Buy things in town!")}</section>`}</div>`;
  }

  const REASON = { full: "Your shelf is full!", keep: "That one is a special present. Keep it!", none: "You don't have any of those." };

  PT.screen("my-shop", myShopScreen, (el, args) => {
    const again = say => PT.go("my-shop", { say });
    if (!args.say && !args.quiet) { PT.sayIfOn(el.querySelector("#shopsay").textContent); W.progress("visit-place", 1, "my-shop"); }
    const on = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.addEventListener("click", () => fn(b)));
    on("[data-stock]", b => {
      const why = W.stockItem(b.dataset.stock);
      PT.sfx(why ? "no" : "ok");
      again(why ? REASON[why] || "You can't sell that." : `On the shelf for ${PT.me().shop.stock.find(l => l.item === b.dataset.stock).price} coins.`);
    });
    on("[data-unstock]", b => { W.unstockItem(b.dataset.unstock); PT.sfx("tap"); again("Back in your bag."); });
    on("[data-price]", b => {
      W.setPrice(b.dataset.key, Number(b.dataset.price));
      PT.sfx("tap");
      const line = PT.me().shop.stock.find(l => l.item === b.dataset.key);
      again(`${line.price} coins. ${priceFace(line).words}`);
    });
    on("[data-collect]", () => { const n = W.collectTill(); again(n ? `You collected ${n} coins!` : "The till is empty."); });
    on("[data-open]", () => {
      PT.update(s => { s.shop.open = !s.shop.open; });
      PT.sfx("tap");
      again(PT.me().shop.open ? "Your shop is open. Customers can come in!" : "Your shop is closed. Nobody can buy now.");
    });
    if (args.say) PT.say(args.say);
  });

  function salesToast(sold) {
    if (!sold.length) return;
    const total = sold.reduce((n, x) => n + x.price, 0);
    W.toast(sold.length === 1 ? `Someone bought from your shop! ${total} coins are in the till.`
      : `You sold ${sold.length} things! ${total} coins are in the till.`, "🧺");
  }

  // Sales while away are worked out first thing at sign-in (before other hooks change updatedAt).
  PT.hooks.signIn.unshift(child => {
    delete lastCheck[child];
    salesToast(W.catchUpSales());
  });
  PT.hooks.tick.push(now => {
    const sold = W.catchUpSales(now);
    if (!sold.length) return;
    salesToast(sold);
    if (PT.current && PT.current.name === "my-shop") PT.go("my-shop", { quiet: true });
  });
})(typeof window !== "undefined" ? window : globalThis);
