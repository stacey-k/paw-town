"use strict";
/* Twelve days of Christmas (workstream X): the hub tile, the advent calendar of presents,
   unwrapping a present, and the "coming soon" countdown before the event starts.
   Logic lives in engine.js (window.PTEvents); this file is screens only. */
(function () {
  const E = window.PTEvents;
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const UNWRAP_MS = 900;

  /* ---------- words (every line a child sees is also spoken) ---------- */
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  function prizeWords(prize) {
    const bits = (prize.items || []).map(k => `a ${E.itemName(k)}`);
    if (prize.coins > 0) bits.push(plural(prize.coins, "coin", "coins"));
    if (!bits.length) return "a big hug";
    return bits.length === 1 ? bits[0] : `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}`;
  }
  function calendarLine(ev) {
    const ready = E.presents(ev).filter(p => p.state === "ready").length;
    const n = E.dayNumber();
    const day = n ? `Day ${n} of Christmas! ` : "";
    if (!ready) return `${day}All done for today. Come back tomorrow for another present!`;
    return `${day}${ready === 1 ? "A present is" : `${ready} presents are`} waiting. Tap a wiggly present to open it!`;
  }
  const sleepsLine = n => `${plural(n, "sleep", "sleeps")} until the Christmas presents start!`;

  /* ---------- drawing: a wrapped box made of shapes, no characters ---------- */
  const COLOURS = ["#ff5e5b", "#2fcf85", "#4f9bff", "#ffb627", "#b184ff", "#ff9ecb"];
  function box(n, extra = "") {
    const c = COLOURS[(n - 1) % COLOURS.length], r = COLOURS[(n + 2) % COLOURS.length];
    return `<span class="xm-box ${extra}" style="--wrap:${c};--ribbon:${r}" aria-hidden="true">
      <span class="xm-lid"><span class="xm-bow"></span></span><span class="xm-body"><b class="xm-num">${n}</b></span></span>`;
  }
  function prizePics(prize) {
    const pics = (prize.items || []).map(k => `<span class="xm-pic">${E.itemEmoji(k)}</span>`);
    if (prize.coins > 0) pics.push(`<span class="xm-pic">🪙<small>${prize.coins}</small></span>`);
    return pics.join("");
  }

  function presentTile(p) {
    if (p.state === "opened") {
      return `<button class="xm-present opened" data-say="Present ${p.n}. You got ${PT.esc(prizeWords(p.prize))}."
        aria-label="Present ${p.n}, opened"><span class="xm-open-pics">${prizePics(p.prize)}</span><span class="xm-day">${p.n}</span></button>`;
    }
    if (p.state === "wait") {
      return `<button class="xm-present wait" data-say="Present ${p.n} opens on day ${p.n}. Not yet!"
        aria-label="Present ${p.n}, not yet">${box(p.n)}<span class="xm-lock">💤</span></button>`;
    }
    return `<button class="xm-present ready${p.isToday ? " today" : ""}" data-xm-open="${p.day}"
      aria-label="Present ${p.n}, ready to open">${box(p.n, reduceMotion() ? "" : "wiggle")}</button>`;
  }

  /* ---------- hub tiles ---------- */
  PT.tile({ id: "christmas", label: "Christmas", icon: "🎁", screen: "christmas", order: 5,
    show: () => !!E.forTile() });
  PT.tile({ id: "christmas-soon", label: "Christmas soon", icon: "🎄", screen: "christmas-soon", order: 5,
    show: () => !E.forTile() && !!E.soon() });

  /* ---------- the calendar ---------- */
  PT.screen("christmas", () => {
    const ev = E.forTile();
    if (!ev) return PT.screens.hub.render();
    const line = calendarLine(ev);
    return `<div class="top">${PT.backBtn()}<div>${PT.coinsBar()}</div></div>
      <header class="hero xm-hero"><h1>${PT.esc(ev.name)}</h1>
        <div class="row xm-line"><p>${PT.esc(line)}</p>${PT.speakBtn(line)}</div></header>
      <div class="xm-grid">${E.presents(ev).map(presentTile).join("")}</div>`;
  }, el => {
    const ev = E.forTile();
    if (!ev) return;
    PT.sayIfOn(calendarLine(ev));
    el.querySelectorAll("[data-xm-open]").forEach(b => b.addEventListener("click", () => {
      PT.sfx("tap"); PT.go("christmas-open", { day: b.dataset.xmOpen });
    }));
  });

  /* ---------- opening one present ---------- */
  PT.screen("christmas-open", args => {
    const ev = E.forTile();
    const p = ev && E.presents(ev).find(x => x.day === args.day);
    if (!p) return PT.screens.hub.render();
    const ask = p.state === "ready" ? "Tap the present to unwrap it!" : `You already opened present ${p.n}.`;
    return `<div class="top">${PT.backBtn("christmas", "← Presents")}<div class="xm-coins">${PT.coinsBar()}</div></div>
      <div class="card xm-stage">
        <div class="row xm-line"><h2 class="xm-ask">${PT.esc(ask)}</h2>${PT.speakBtn(ask)}</div>
        <button class="xm-big" data-xm-unwrap aria-label="Present ${p.n}"${p.state === "ready" ? "" : " disabled"}>
          ${box(p.n, reduceMotion() ? "big" : "big wiggle")}</button>
        <div class="xm-reveal" hidden></div>
      </div>`;
  }, (el, args) => {
    const ev = E.forTile();
    const btn = el.querySelector("[data-xm-unwrap]");
    if (!ev || !btn) return;
    if (!btn.disabled) PT.sayIfOn("Tap the present to unwrap it!");
    btn.addEventListener("click", () => unwrap(el, ev, args.day, btn), { once: true });
  });

  function unwrap(el, ev, day, btn) {
    const prize = E.open(ev, day);
    if (!prize) { PT.go("christmas"); return; }
    btn.disabled = true;
    btn.querySelector(".xm-box").classList.remove("wiggle");
    btn.querySelector(".xm-box").classList.add("unwrapping");
    PT.sfx("win");
    const coins = el.querySelector(".xm-coins");
    if (coins) coins.innerHTML = PT.coinsBar();
    setTimeout(() => showPrize(el, ev, prize), reduceMotion() ? 0 : UNWRAP_MS);
  }

  function showPrize(el, ev, prize) {
    const line = `You got ${prizeWords(prize)}!`;
    const more = E.presents(ev).some(p => p.state === "ready");
    el.querySelector(".xm-big").hidden = true;
    el.querySelector(".xm-ask").textContent = "Hooray!";
    const old = el.querySelector(".xm-stage .speak");
    if (old) old.dataset.say = line;
    const r = el.querySelector(".xm-reveal");
    r.hidden = false;
    r.innerHTML = `<div class="xm-prize${reduceMotion() ? "" : " pop"}">${prizePics(prize)}</div>
      <div class="row xm-line"><p class="xm-got">${PT.esc(line)}</p>${PT.speakBtn(line)}</div>
      <div class="row xm-next">
        ${more ? `<button class="btn big go" data-go="christmas">🎁 More presents</button>` : ""}
        <button class="btn big" data-go="hub">🏠 Home</button></div>`;
    PT.say(line);
  }

  /* ---------- countdown before the event ---------- */
  PT.screen("christmas-soon", () => {
    const soon = E.soon();
    if (!soon) return PT.screens.hub.render();
    const line = sleepsLine(soon.daysLeft);
    const dots = Array.from({ length: soon.daysLeft }, () => `<span class="xm-sleep">🌙</span>`).join("");
    return `<div class="top">${PT.backBtn()}<div>${PT.coinsBar()}</div></div>
      <div class="card xm-stage xm-soon">
        <div class="xm-count" aria-hidden="true">${soon.daysLeft}</div>
        <div class="row xm-line"><h2>${PT.esc(line)}</h2>${PT.speakBtn(line)}</div>
        <div class="xm-sleeps" aria-hidden="true">${dots}</div>
        <div class="xm-peek">${[1, 2, 3].map(n => box(n)).join("")}</div>
      </div>`;
  }, () => { const soon = E.soon(); if (soon) PT.sayIfOn(sleepsLine(soon.daysLeft)); });

  E.words = { prizeWords, calendarLine, sleepsLine };
})();
