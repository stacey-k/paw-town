"use strict";
/* Shared bits for the learning, arcade and grown-ups screens: the result screen, confetti, timers that stop
   when the screen changes, quest progress, and the playing child's bank and activities. Global: PTUI. */
(function (root) {
  const B = root.PTBank, L = root.PTLearn;
  const UI = {};
  if (root.document && "speechSynthesis" in root) root.document.body.classList.add("can-speak");   // shows PT.speakBtn buttons

  /** The playing child's settings from the grown-ups, with safe defaults. */
  UI.kid = () => (PT.family && PT.family.children && PT.family.children[PT.child]) || { dailyMinutes: 0, subjects: [], yearLevel: PT.child === "b" ? 3 : 1 };
  UI.bank = () => L.bankFor(UI.kid().yearLevel);
  UI.acts = () => L.activitiesFor(UI.bank(), UI.kid().subjects);
  UI.missions = () => L.missionsFor(PT.child, PT.today(), UI.acts());
  UI.missionsDone = () => { const s = PT.me(); return s.learning.missions.day === PT.today() && L.missionsDone(s, UI.missions()); };
  UI.level = id => L.levelOf(PT.me(), id);
  UI.find = id => UI.acts().find(a => a.id === id) || [...B.ACTS.a, ...B.ACTS.b, ...L.EXTRAS].find(a => a.id === id);

  /** Run fn after ms, but only if the child is still on the same screen. */
  UI.alive = () => { const me = PT.current; return () => PT.current === me; };
  UI.later = (fn, ms) => { const ok = UI.alive(); setTimeout(() => { if (ok()) fn(); }, ms); };
  UI.$ = id => root.document.getElementById(id);
  UI.shake = el => { el.classList.remove("no"); void el.offsetWidth; el.classList.add("no"); };

  /** Tell the quest workstream something happened (if it is loaded). */
  UI.progress = (goal, n = 1, target) => {
    try { if (root.PTWorld && typeof root.PTWorld.progress === "function") root.PTWorld.progress(goal, n, target); } catch (e) { /* quests are optional */ }
  };

  UI.party = function () {
    if (!root.matchMedia || root.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const c = root.document.createElement("div"); c.className = "confetti";
    for (let i = 0; i < 28; i++) {
      const p = root.document.createElement("i");
      p.style.left = B.R(0, 100) + "%"; p.style.background = B.pick(B.COLS); p.style.animationDelay = B.R(0, 500) + "ms";
      p.style.borderRadius = B.R(0, 1) ? "50%" : "3px"; c.appendChild(p);
    }
    root.document.body.appendChild(c);
    setTimeout(() => c.remove(), 2300);
  };

  /** Top bar used by learning screens: back button and coins. */
  UI.top = (back = "learn", label = "← Back", middle = "") =>
    `<div class="top">${PT.backBtn(back, label)}${middle}<div>${PT.coinsBar()}</div></div>`;

  /** Wire buttons inside root that carry data-<attr>. One listener per screen root. */
  UI.on = (el, attr, fn) => {
    el.addEventListener("click", e => {
      const b = e.target.closest(`[data-${attr}]`);
      if (b && el.contains(b)) fn(b.dataset[attr.replace(/-([a-z])/g, (m, c) => c.toUpperCase())], b, e);
    });
  };

  /* ---------- result screen ---------- */
  // args: { stars, max, coins, title, line, banners, again: {screen, args}, back }
  PT.screen("learn-result", a => {
    const j = B.pick(B.JOKES), fact = B.pick(B.FACTS), max = a.max || 3;
    const stars = a.stars ? `<div class="bigstars" aria-label="${a.stars} stars">${[1, 2, 3].slice(0, max).map(i => `<span class="${i <= a.stars ? "" : "off"}">⭐</span>`).join("")}</div>` : "";
    a._say = `${a.title} ${a.line} ${a.coins ? `You won ${a.coins} coins.` : ""} ${(a.banners || []).map(b => b.replace(/<[^>]+>/g, "")).join(" ")}`;
    return `${UI.top(a.back || "learn")}<div class="card result center">${stars}
      <div class="row" style="justify-content:center"><h1>${PT.esc(a.title)}</h1>${PT.speakBtn(a._say)}</div>
      <p style="font-size:1.25rem">${PT.esc(a.line)}</p>${a.coins ? `<span class="pill">+${a.coins} 🪙</span>` : ""}
      ${(a.banners || []).map(b => `<div class="banner">${b}</div>`).join("")}
      <div class="row" style="justify-content:center">
        ${a.again ? `<button class="btn big" data-go="${a.again.screen}" data-args='${PT.esc(JSON.stringify(a.again.args || {}))}'>Play again</button>` : ""}
        <button class="btn big go" data-go="${a.back || "learn"}">Done</button></div>
      <div class="fact"><b>Did you know?</b> ${fact} ${PT.speakBtn(fact)}</div>
      <div class="fact"><b>Joke time:</b> ${j[0]} <button class="btn small" data-joke="${PT.esc(j[1])}" data-q="${PT.esc(j[0])}">Tell me!</button></div></div>`;
  }, (el, a) => {
    if (a.stars) { PT.sfx("win"); UI.party(); }
    PT.sayIfOn(a._say);
    UI.on(el.querySelector(".result"), "joke", (ans, b) => { b.outerHTML = `<b>${PT.esc(ans)}</b>`; PT.say(ans); PT.sfx("ok"); });
  });

  /** Show the result screen. */
  UI.result = o => PT.go("learn-result", o);

  root.PTUI = UI;
})(window);
