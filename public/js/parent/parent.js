"use strict";
/* Grown-ups: an adult check (hold a button for 3 seconds, or answer a grown-up sum; the platform workstream adds
   a real PIN later), then a progress report per child and the settings: daily time limit, year level, subjects,
   sound and "games wait for missions". Settings change PT.family, then PT.persist(). */
(function (root) {
  const B = root.PTBank, L = root.PTLearn, UI = root.PTUI, S = L.SETTINGS;
  const ALL_SUBJECTS = [["maths", "Maths"], ["spell", "Reading and spelling"], ["puzzle", "Puzzles"], ["science", "Science"], ["reo", "Te reo Māori"], ["stories", "Story time"], ["writing", "Letter tracing (Year 0 to 1)"]];
  const MINUTES = [0, 15, 20, 30, 45, 60, 90, 120];
  let adultUntil = 0, sum = null;

  PT.tile({ id: "grownups", label: "Grown-ups", icon: "🔒", screen: "parent-check", order: 95 });
  const adultOk = () => Date.now() < adultUntil;
  const pass = () => { adultUntil = Date.now() + S.adultPassMinutes * 60000; PT.sfx("ok"); PT.go("parent"); };

  /** Older saves started with only five subjects: switch on the two new ones once, while the list is untouched. */
  const OLD_DEFAULT = "maths,spell,puzzle,science,reo";
  function addNewSubjects() {
    if (!PT.family || !PT.family.children) return;
    let changed = false;
    for (const k of ["a", "b"]) {
      const c = PT.family.children[k];
      if (c && Array.isArray(c.subjects) && c.subjects.join(",") === OLD_DEFAULT) { c.subjects = [...c.subjects, "stories", "writing"]; changed = true; }
    }
    if (changed) PT.persist();
  }
  PT.hooks.signIn.push(addNewSubjects);

  /* ---------- adult check ---------- */
  PT.screen("parent-check", () => {
    if (adultOk()) return `<div></div>`;
    const a = B.R(12, 19), b = B.R(3, 9), c = B.R(11, 29);
    sum = { text: `${a} × ${b} + ${c}`, ans: a * b + c };
    return `${UI.top("hub")}<div class="card center adult-check" id="adult">
      <div class="row" style="justify-content:center"><h2>This part is for grown-ups</h2>${PT.speakBtn("This part is for grown-ups. Please ask a grown-up to help.")}</div>
      ${root.PTPin && root.PTPin.usePin() ? root.PTPin.box() + `<p class="fb" id="fb" aria-live="polite"></p></div>` : `
      <p>Press and hold the button for ${S.adultHoldSeconds} seconds.</p>
      <button class="btn big hold-btn" id="hold" aria-label="Press and hold for ${S.adultHoldSeconds} seconds"><span class="hold-fill" id="holdfill"></span><span class="hold-label">🔒 Hold me</span></button>
      <p>Or answer this: <b>${sum.text} = ?</b></p>
      <div class="row" style="justify-content:center"><input class="adult-input" id="adultans" type="number" inputmode="numeric" aria-label="Answer">
        <button class="btn go" data-adult="1">OK</button></div><p class="fb" id="fb" aria-live="polite"></p></div>`}`;
  }, () => {
    if (adultOk()) return PT.go("parent");
    PT.sayIfOn("This part is for grown-ups.");
    if (root.PTPin && root.PTPin.usePin()) return root.PTPin.wire(UI.$("adult"), pass, () => PT.go("parent-check"));
    const hold = UI.$("hold"), fill = UI.$("holdfill"), box = UI.$("adult");
    let timer = null;
    const stop = () => { clearTimeout(timer); timer = null; fill.style.transition = "width .15s"; fill.style.width = "0"; };
    hold.addEventListener("pointerdown", e => {
      e.preventDefault();
      fill.style.transition = `width ${S.adultHoldSeconds}s linear`; fill.style.width = "100%";
      timer = setTimeout(pass, S.adultHoldSeconds * 1000);
    });
    for (const ev of ["pointerup", "pointerleave", "pointercancel"]) hold.addEventListener(ev, () => { if (timer) stop(); });
    hold.addEventListener("contextmenu", e => e.preventDefault());
    const check = () => {
      const v = Number(UI.$("adultans").value);
      if (v === sum.ans) return pass();
      PT.sfx("no"); UI.$("fb").textContent = "Not quite. Ask a grown-up!";
    };
    UI.on(box, "adult", check);
    UI.$("adultans").addEventListener("keydown", e => { if (e.key === "Enter") check(); });
  });

  /* ---------- report and settings ---------- */
  const pct = a => (a && a[1] ? Math.round((100 * a[0]) / a[1]) + "%" : "–");
  const onOff = v => (v ? "on" : "off");

  function childCard(k) {
    const s = PT.saves[k], c = PT.family.children[k], Ln = s.learning, today = PT.today();
    const mins = Math.round(L.minutesToday(s, today)), doneToday = Ln.missions.day === today ? Object.keys(Ln.missions.done).length : 0;
    const rows = ALL_SUBJECTS.map(([sub, label]) => `<tr><th>${label.replace(/ \(.*/, "")}</th><td>${pct(Ln.stats[sub])}</td><td>${(Ln.stats[sub] || [0, 0])[1]}</td><td>${Ln.count[sub] || 0}</td></tr>`).join("");
    const chips = ALL_SUBJECTS.map(([sub, label]) => `<button class="chip" data-sub="${k}:${sub}" aria-pressed="${c.subjects.includes(sub)}">${c.subjects.includes(sub) ? "✓ " : ""}${label}</button>`).join("");
    const atTop = Object.values(Ln.levels).filter(v => v >= 3).length;
    return `<section class="card parent-child"><h2>${PT.esc(s.profile.name)} <span class="tag">${PT.esc(s.profile.face)} Year ${c.yearLevel}</span></h2>
      <div class="stat-grid">
        <div><b>${Ln.rounds}</b><span>rounds</span></div><div><b>${Ln.streak}</b><span>day streak</span></div>
        <div><b>${mins}${c.dailyMinutes ? " / " + c.dailyMinutes : ""}</b><span>minutes today</span></div><div><b>${doneToday}</b><span>missions today</span></div>
        <div><b>${s.coins}</b><span>coins</span></div><div><b>${s.stars}</b><span>stars</span></div>
        <div><b>${Ln.count.perfect || 0}</b><span>perfect rounds</span></div><div><b>${atTop}</b><span>at level 3</span></div></div>
      <div class="scroll"><table class="stats"><tr><th></th><th>Right first time</th><th>Answered</th><th>Rounds</th></tr>${rows}</table></div>
      <h3>Daily time limit</h3><div class="row">${MINUTES.map(m => `<button class="chip" data-mins="${k}:${m}" aria-pressed="${c.dailyMinutes === m}">${m ? m + " min" : "No limit"}</button>`).join("")}</div>
      <h3>Year level</h3><div class="row"><button class="btn small" data-year="${k}:-1" aria-label="Year down">−</button><b class="bignum-sm">Year ${c.yearLevel}</b>
        <button class="btn small" data-year="${k}:1" aria-label="Year up">+</button><span class="hint">${c.yearLevel <= 1 ? "Uses the Year 0 to 1 activities" : "Uses the Years 2 to 4 activities"}</span></div>
      <h3>Subjects</h3><div class="row">${chips}</div></section>`;
  }

  PT.screen("parent", () => {
    if (!adultOk()) return `<div></div>`;
    const f = PT.family;
    return `<div class="parent-screen" id="parent-root">${UI.top("hub", "← Done")}<h1>Grown-ups</h1>
      <section class="card"><h3>Family settings</h3><div class="row" style="margin-top:8px">
        <button class="btn small" data-fam="sound">Sound: ${onOff(f.sound)}</button>
        <button class="btn small" data-fam="lock">Games wait until missions are done: ${onOff(f.lockGamesUntilMissions)}</button></div></section>
      ${childCard("a")}${childCard("b")}${root.PTPin ? root.PTPin.section() : ""}
      <details class="card"><summary>How Paw Town teaches</summary><ul>
        <li><b>Year 0 to 1:</b> counting to 20, adding and taking away within 10, making 10, doubles, letter sounds, rhyme, reading and spelling short words, sight words, patterns, shapes, story listening and letter tracing.</li>
        <li><b>Years 2 to 4:</b> addition and subtraction to 100, the 2, 5, 10 and 3 times tables, place value to 1,000, time, NZ money, halves and quarters, tricky words, word endings, homophones and reading comprehension.</li>
        <li>Most activities have three levels. ${S.levelUpAt} or more right first time moves a child up; a hard round moves them back down.</li>
        <li>Right answers earn coins (${S.coinsPerRight} each, plus ${S.perfectBonus} for a perfect round). Finishing all ${S.missionsPerDay} missions pays ${S.missionBonusCoins} coins and ${S.missionBonusStars} stars. The arcade pays at most ${S.arcadeDailyCap} coins a day.</li>
        <li>"Right first time" counts answers got right on the first try. When the time limit is reached the child sees a friendly break screen; nothing is lost.</li></ul></details></div>`;
  }, () => {
    if (!adultOk()) return PT.go("parent-check");
    const host = UI.$("parent-root");
    host.addEventListener("click", onClick);
    if (root.PTPin) root.PTPin.wireSection(host, () => PT.go("parent"));
  });

  function onClick(e) {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset, f = PT.family;
    if (d.fam === "sound") f.sound = !f.sound;
    else if (d.fam === "lock") f.lockGamesUntilMissions = !f.lockGamesUntilMissions;
    else if (d.mins) { const [k, m] = d.mins.split(":"); f.children[k].dailyMinutes = Number(m); }
    else if (d.year) { const [k, n] = d.year.split(":"); const c = f.children[k]; c.yearLevel = Math.max(0, Math.min(8, c.yearLevel + Number(n))); }
    else if (d.sub) {
      const [k, sub] = d.sub.split(":"), c = f.children[k], on = c.subjects.includes(sub);
      if (on && c.subjects.length === 1) return;                       // keep at least one subject
      c.subjects = on ? c.subjects.filter(x => x !== sub) : ALL_SUBJECTS.map(x => x[0]).filter(x => x === sub || c.subjects.includes(x));
    } else return;
    PT.persist(); PT.sfx("tap");
    if (root.PTPin) root.PTPin.saveFamily();
    const y = root.scrollY; PT.go("parent"); root.scrollTo && root.scrollTo(0, y);
  }
  root.PTParent = { addNewSubjects, adultOk };
})(window);
