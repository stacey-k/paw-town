"use strict";
/* Missions hub tile, the school screen (today's missions and every activity) and the question round.
   Ported from core.js (rounds) and world.js (school). Coins go through PT.addCoins, progress through PT.update. */
(function (root) {
  const B = root.PTBank, L = root.PTLearn, UI = root.PTUI;
  const SHELVES = [...B.SUBJECTS, ["stories", "Stories"], ["writing", "Writing"]];

  PT.tile({ id: "missions", label: "Missions", icon: "📚", screen: "learn", order: 40 });

  /** Open an activity: question rounds use the round screen, others their own. */
  const goArgs = a => (a.screen ? `data-go="${a.screen}"` : `data-go="round" data-args='{"id":"${a.id}"}'`);

  /* ---------- school screen ---------- */
  PT.screen("learn", () => {
    const s = PT.me(), today = PT.today(), ms = UI.missions(), acts = UI.acts();
    const done = s.learning.missions.day === today ? s.learning.missions.done : {};
    const left = ms.filter(m => !done[m.id]).length;
    const talk = left ? `Finish all ${ms.length} missions for ${L.SETTINGS.missionBonusStars} bonus stars and ${L.SETTINGS.missionBonusCoins} coins. ${left} to go.` : "All done today. You earned the bonus!";
    const pips = a => a.levels === false ? "" : `<span class="pips" aria-label="Level ${UI.level(a.id)} of 3">${[1, 2, 3].map(i => `<i class="${i <= UI.level(a.id) ? "on" : ""}"></i>`).join("")}</span>`;
    const card = a => `<button class="act sub-${a.sub}" ${goArgs(a)}><span class="ico">${a.ico}</span><span class="nm">${a.name}</span><span class="bl">${a.bl}</span>${pips(a)}</button>`;
    return `${UI.top("hub")}
      <div class="row"><h1>Missions</h1>${s.learning.streak > 1 ? `<span class="pill">🔥 ${s.learning.streak} days</span>` : ""}</div>
      <section class="card"><div class="qrow"><h3>Today's missions</h3>${PT.speakBtn(talk)}</div><p style="margin:4px 0 12px">${talk}</p>
        <div class="missions">${ms.map(m => `<button class="mission sub-${m.sub} ${done[m.id] ? "done" : ""}" ${goArgs(m)}><span class="ico">${m.ico}</span><span class="nm">${m.name}</span><span class="tick">${done[m.id] ? "✓" : ""}</span></button>`).join("")}</div></section>
      ${SHELVES.map(([sub, label]) => { const list = acts.filter(a => a.sub === sub); return list.length ? `<section class="sub-${sub}"><span class="shelf-title">${label}</span><div class="acts">${list.map(card).join("")}</div></section>` : ""; }).join("")}`;
  }, () => {
    const s = PT.me(), today = PT.today();
    if (s.learning.missions.day !== today || s.daily.day !== today) PT.update(x => { L.rollMissions(x, today); L.rollDaily(x, today); });
    PT.sayIfOn("Missions! Pick one to play.");
  });

  /* ---------- the question round ---------- */
  let round = null;
  const keyOf = q => (q.type === "build" ? q.word : q.q + "|" + (q.vis || "") + "|" + q.opts.find(o => o.ok).h);
  const sayText = q => (q.type === "build" && !round.covered ? "Look at the word. " + q.word : q.say || q.q);

  PT.screen("round", a => {
    const act = UI.find(a.id);
    if (!act || !act.gen) return `${UI.top()}<div class="card">That activity is not here any more.</div>`;
    return `<div id="round-root"></div>`;
  }, (el, a) => {
    const act = UI.find(a.id), host = UI.$("round-root");
    if (!act || !act.gen || !host) return;
    round = { act, i: 0, first: 0, n: L.SETTINGS.roundLength, combo: 0, seen: new Set(), used: new Set(), host };
    host.addEventListener("click", onClick);
    nextQ();
  });

  function nextQ() {
    if (round.i >= round.n) return finishRound();
    let q, g = 0;
    do { q = round.act.gen(UI.level(round.act.id), round); } while (round.seen.has(keyOf(q)) && g++ < 40);
    round.seen.add(keyOf(q));
    Object.assign(round, { q, miss: false, pos: 0, covered: !!(q.keep || q.scramble), tiles: null });
    render();
    PT.sayIfOn(sayText(q));
  }

  function topBar() {
    const dots = Array.from({ length: round.n }, (_, i) => `<i class="${i < round.i ? "done" : i === round.i ? "now" : ""}"></i>`).join("");
    return `<div class="top">${PT.backBtn("learn")}<div class="dots" aria-label="Question ${round.i + 1} of ${round.n}">${dots}</div></div>`;
  }
  function optsHTML(q) {
    const long = q.opts.some(o => !o.h.startsWith("<") && !/<small>/.test(o.h) && o.h.length > 5);
    return `<div class="opts n${q.opts.length} ${long ? "long" : ""}">${q.opts.map((o, i) => `<button class="opt" data-opt="${i}">${o.h}</button>`).join("")}</div>`;
  }
  function buildHTML(q) {
    if (!round.covered) {
      return `<div class="qrow"><h2 class="q">Look at the word</h2>${PT.speakBtn(sayText(q))}</div>
        <div class="center">${q.pic ? `<div class="pic">${q.pic}</div>` : ""}<div class="model">${q.word}</div>
        <button class="btn big go" data-cover="1">Cover it. I'm ready!</button></div>`;
    }
    if (!round.tiles) {
      let t;
      do { t = B.shuffle([...q.word, ...B.sample("abcdefghijklmnopqrstuvwxyz".split("").filter(c => !q.word.includes(c)), q.extra)]); } while (q.scramble && t.join("") === q.word);
      round.tiles = t;
    }
    const title = q.scramble ? "Unscramble the word" : q.keep ? "Copy the word" : "Now spell it";
    return `<div class="qrow"><h2 class="q">${title}</h2>${PT.speakBtn(q.say || title + ". " + q.word)}</div>
      <div class="center">${q.pic ? `<div class="pic">${q.pic}</div>` : ""}${q.scramble ? "" : q.keep ? `<div class="model">${q.word}</div>` : `<div class="model hidden" id="model">${"•".repeat(q.word.length)}</div>`}
      <div class="slots">${[...q.word].map((c, i) => `<span id="slot${i}"></span>`).join("")}</div>
      <div class="tiles">${round.tiles.map((c, i) => `<button class="tile" data-tile="${i}">${c}</button>`).join("")}</div>
      ${q.keep || q.scramble ? "" : `<button class="btn small" data-peek="1">Peek</button>`}<p class="fb" id="fb" aria-live="polite"></p></div>`;
  }
  function render() {
    const q = round.q, sub = round.act.sub;
    const body = q.type === "build" ? buildHTML(q)
      : `<div class="qrow"><h2 class="q ${q.eq ? "eq" : ""}">${q.q}</h2>${PT.speakBtn(sayText(q))}</div>
        ${q.hint ? `<p class="hint">${q.hint}</p>` : ""}<div class="vis">${q.vis || ""}</div>${optsHTML(q)}<p class="fb" id="fb" aria-live="polite"></p>`;
    round.host.innerHTML = `${topBar()}<div class="card qcard sub-${sub}" id="qc">${body}</div>`;
  }

  function onClick(e) {
    const t = e.target.closest("button");
    if (!t || !round) return;
    const d = t.dataset, q = round.q;
    if (d.cover) { round.covered = true; PT.sfx("tap"); render(); PT.sayIfOn(q.say || "Now spell it"); return; }
    if (d.peek) {
      round.miss = true; const m = UI.$("model"); if (!m) return;
      m.textContent = q.word; m.classList.remove("hidden");
      UI.later(() => { m.textContent = "•".repeat(q.word.length); m.classList.add("hidden"); }, 1500);
      return;
    }
    if (d.tile != null) {
      if (t.classList.contains("used")) return;
      const ch = round.tiles[+d.tile];
      if (ch === q.word[round.pos]) {
        UI.$("slot" + round.pos).textContent = ch; t.classList.add("used"); round.pos++; PT.sfx("tap");
        if (round.pos === q.word.length) correct();
      } else { round.miss = true; PT.sfx("no"); UI.shake(t); }
      return;
    }
    if (d.opt != null) {
      const o = q.opts[+d.opt];
      if (UI.$("qc").classList.contains("locked")) return;
      if (o.ok) { t.classList.add("yes"); return correct(); }
      round.miss = true; PT.sfx("no"); t.classList.add("no");
      UI.$("fb").textContent = "Not that one. Try again!"; PT.sayIfOn("Not that one. Try again!");
    }
  }

  function correct() {
    const first = !round.miss;
    PT.update(s => L.recordAnswer(s, round.act.sub, first));
    if (first) { round.first++; round.combo++; } else round.combo = 0;
    PT.sfx("ok");
    UI.$("qc").classList.add("locked");
    const praise = B.pick(B.PRAISE);
    UI.$("fb").innerHTML = round.combo >= 3 ? `<span class="combo">🔥 ${round.combo} in a row!</span>` : praise;
    PT.sayIfOn(round.combo >= 3 ? `${round.combo} in a row!` : praise);
    round.i++;
    UI.later(nextQ, 1100);
  }

  function finishRound() {
    const { act, first, n } = round;
    round = null;
    finishLearning(act, first, n, L.roundReward(first, n), `${first} out of ${n} right first time.`, { screen: "round", args: { id: act.id } });
  }

  /** Shared by rounds, stories and tracing: update the save, pay coins, tell quests, show the result. */
  function finishLearning(act, first, n, reward, line, again) {
    let r;
    PT.update(s => { r = L.finishActivity(s, { act, first, n, reward, today: PT.today(), missions: UI.missions() }); });
    if (r.coins) PT.addCoins(r.coins, "learning");
    UI.progress("school-round", 1);
    UI.progress("subject-round", 1, act.sub);
    if (r.perfect) UI.progress("perfect-round", 1);
    UI.result({ stars: reward.stars, coins: r.coins, line, again, back: "learn", banners: r.banners,
      title: reward.stars >= 3 ? "Amazing!" : reward.stars === 2 ? "Great work!" : "Good try!" });
  }
  UI.finishLearning = finishLearning;
})(window);
