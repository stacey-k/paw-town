"use strict";
/* World workstream: pure logic with no screens (daily quests, shop buying rules, My shop sales).
   Everything here works in Node for tests and in the browser as window.PTWorldLogic. */
(function (root) {
  /** Every number for the world in one place. Prices and rewards themselves live in content/. */
  const SETTINGS = {
    myShop: {
      maxLines: 20,            // save.schema.json allows 20 stock lines
      minPrice: 1, maxPrice: 9999,
      priceSteps: [-5, -1, 1, 5],
      stepMinutes: 5,          // a customer may come by every 5 minutes
      arriveChance: 0.6,       // chance a customer comes in at each step
      maxCatchUpHours: 12,     // sales while away stop counting after this long
      prizeBasePrice: 20,      // base price for prize items that shops never sell (price 0)
      sellEventItems: false,   // keep Christmas presents safe from a quick sale
      // [price / base price up to, chance the customer buys]; above the last one: overChance
      priceChance: [[0.8, 0.95], [1, 0.8], [1.25, 0.5], [1.5, 0.25], [2, 0.1]],
      overChance: 0.02
    }
  };

  /* ---------- seeded random numbers ---------- */
  function hashString(text) {
    let h = 2166136261;
    for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  /** mulberry32: a small, repeatable random number maker. Returns numbers in [0, 1). */
  function seededRandom(seed) {
    let a = (typeof seed === "number" ? seed : hashString(seed)) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- daily quests ---------- */
  /** The quest ids for one child on one day: the same every time for that day and child. */
  function pickQuests(questContent, child, day) {
    const all = (questContent && questContent.quests) || [];
    const perDay = Math.min(5, Math.max(1, (questContent && questContent.perDay) || 3));
    const pool = all.filter(q => (q.ages || []).includes(child)).map(q => q.id).sort();
    const rand = seededRandom(`${day}|${child}|quests`);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, perDay);
  }

  /** save.quests for today: kept if it is already today's, otherwise a fresh pick. */
  function questsForDay(current, questContent, child, day) {
    if (current && current.day === day && Array.isArray(current.active)) return current;
    return { day, active: pickQuests(questContent, child, day).map(id => ({ id, progress: 0, claimed: false })) };
  }

  const findQuest = (questContent, id) => ((questContent && questContent.quests) || []).find(q => q.id === id) || null;

  /** Move today's quests on. Changes `quests` in place and returns ids of quests that just got finished.
      arcade-score keeps the best score; every other goal adds up. A quest with a target only counts that target. */
  function applyProgress(quests, questContent, goal, amount = 1, target) {
    const finished = [];
    for (const a of quests.active || []) {
      const q = findQuest(questContent, a.id);
      if (!q || q.goal !== goal || a.claimed || a.progress >= q.count) continue;
      if (q.target && q.target !== target) continue;
      const n = Math.max(0, Math.floor(Number(amount) || 0));
      a.progress = Math.min(q.count, goal === "arcade-score" ? Math.max(a.progress, n) : a.progress + n);
      if (a.progress >= q.count) finished.push(a.id);
    }
    return finished;
  }

  /** The reward for a finished, unclaimed quest, or null. Marks it claimed. */
  function claimQuest(quests, questContent, id) {
    const a = (quests.active || []).find(x => x.id === id);
    const q = findQuest(questContent, id);
    if (!a || !q || a.claimed || a.progress < q.count) return null;
    a.claimed = true;
    return { coins: q.reward.coins || 0, items: (q.reward.items || []).slice(), xp: q.reward.xp || 0 };
  }

  /** The quest's ask with {count} filled in. */
  const askText = q => String(q.ask || "").replace(/\{count\}/g, q.count);

  /* ---------- NPC shops ---------- */
  function activeEvent(events, day) {
    return (events || []).find(e => e.start <= day && day <= e.end) || null;
  }
  /** Which shopkeeper sells an item: its own `shop`, or for event items the one with a tab for its kind. */
  function shopFor(item, npcs) {
    if (item.shop) return item.shop;
    const cat = item.key.split(":")[0];
    const keeper = (npcs || []).find(n => n.shop && n.shop.tabs.includes(cat));
    return keeper ? keeper.id : "";
  }
  /** Items an NPC sells today. Price 0 means "prizes only", so those never show. */
  function shopStock(npc, items, npcs, event) {
    if (!npc || !npc.shop) return [];
    const eventKeys = (event && event.shopItems) || [];
    return (items || []).filter(it => it.price > 0 &&
      (it.shop === npc.id || (eventKeys.includes(it.key) && shopFor(it, npcs) === npc.id)));
  }
  /** The tab an item sits under in a shop. */
  function tabOf(item, npc) {
    const cat = item.key.split(":")[0];
    if (item.rarity === "rare" && npc.shop.tabs.includes("rare")) return "rare";
    return cat;
  }

  /* ---------- My shop ---------- */
  function basePrice(item, set = SETTINGS.myShop) {
    return item && item.price > 0 ? item.price : set.prizeBasePrice;
  }
  /** Chance a customer buys at this price, from the price table. */
  function buyChance(price, base, set = SETTINGS.myShop) {
    const ratio = price / Math.max(1, base);
    for (const [upTo, chance] of set.priceChance) if (ratio <= upTo) return chance;
    return set.overChance;
  }
  const clampPrice = (p, set = SETTINGS.myShop) => Math.max(set.minPrice, Math.min(set.maxPrice, Math.round(p)));

  /** How many customer steps fit in `ms` milliseconds, capped by maxCatchUpHours. */
  function stepsIn(ms, set = SETTINGS.myShop) {
    const stepMs = set.stepMinutes * 60000;
    const cap = Math.floor(set.maxCatchUpHours * 60 / set.stepMinutes);
    return Math.max(0, Math.min(cap, Math.floor(ms / stepMs)));
  }

  /** Run `steps` customer visits on a shop. Changes `shop` in place (stock and till) and returns what sold.
      itemLookup(key) gives the content item; rand() gives numbers in [0, 1). */
  function runSales(shop, steps, itemLookup, rand, set = SETTINGS.myShop) {
    const sold = [];
    if (!shop || !shop.open) return sold;
    for (let i = 0; i < steps && shop.stock.length; i++) {
      if (rand() >= set.arriveChance) continue;
      const line = shop.stock[Math.floor(rand() * shop.stock.length)];
      const chance = buyChance(line.price, basePrice(itemLookup(line.item), set), set);
      if (rand() >= chance) continue;
      shop.till += line.price;
      line.count -= 1;
      sold.push({ item: line.item, price: line.price });
      if (line.count <= 0) shop.stock.splice(shop.stock.indexOf(line), 1);
    }
    return sold;
  }

  /** Can this item go into My shop? Returns "" if yes, or a reason. */
  function stockProblem(shop, item, owned, set = SETTINGS.myShop) {
    if (!item) return "unknown";
    if (!owned || owned < 1) return "none";
    if (item.rarity === "event" && !set.sellEventItems) return "keep";
    const line = shop.stock.find(l => l.item === item.key);
    if (!line && shop.stock.length >= set.maxLines) return "full";
    return "";
  }

  const api = { SETTINGS, hashString, seededRandom, pickQuests, questsForDay, applyProgress, claimQuest, askText,
    activeEvent, shopFor, shopStock, tabOf, basePrice, buyChance, clampPrice, stepsIn, runSales, stockProblem };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PTWorldLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
