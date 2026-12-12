"use strict";
/* Story time: pick a story, hear it read aloud, answer a question or two. Scores go in learning.best["story-<id>"]. */
(function (root) {
  const B = root.PTBank, L = root.PTLearn, UI = root.PTUI;
  const storyAct = () => L.EXTRAS.find(x => x.id === "story");
  const list = () => root.PT_STORIES[UI.bank()] || [];
  const findStory = id => [...root.PT_STORIES.a, ...root.PT_STORIES.b].find(s => s.id === id);

  /* ---------- pick a story ---------- */
  PT.screen("story", () => {
    const best = PT.me().learning.best;
    const card = s => { const b = best["story-" + s.id];
      return `<button class="act sub-stories story-pick" data-go="story-read" data-args='{"id":"${s.id}"}'>
        <span class="ico">${s.pic}</span><span class="nm">${PT.esc(s.title)}</span>
        <span class="bl">${b != null ? `✓ ${b} of ${s.qs.length} right` : "New story"}</span></button>`; };
    return `${UI.top("learn")}<div class="row"><h1>Story time</h1>${PT.speakBtn("Story time! Pick a story.")}</div>
      <div class="acts">${list().map(card).join("")}</div>`;
  }, () => PT.sayIfOn("Story time! Pick a story."));

  /* ---------- read and answer ---------- */
  let st = null;
  PT.screen("story-read", a => (findStory(a.id) ? `<div id="story-root"></div>` : `${UI.top("story")}<div class="card">That story is not here.</div>`), (el, a) => {
    const story = findStory(a.id), host = UI.$("story-root");
    if (!story || !host) return;
    st = { story, host, qi: -1, right: 0, miss: false, order: [] };
    host.addEventListener("click", onClick);
    showText();
  });

  const whole = s => `${s.title}. ${s.text.join(" ")}`;
  function showText() {
    const s = st.story;
    st.host.innerHTML = `${UI.top("story")}
      <div class="card qcard sub-stories story"><div class="qrow"><h2>${PT.esc(s.title)}</h2>${PT.speakBtn(whole(s))}</div>
        <div class="pic story-pic">${s.pic}</div>
        ${s.text.map(p => `<p class="story-line"><span>${PT.esc(p)}</span> ${PT.speakBtn(p)}</p>`).join("")}
        <button class="btn big go" data-ready="1">I'm ready for the questions!</button></div>`;
    PT.sayIfOn(whole(s));
  }

  function showQ() {
    const s = st.story, q = s.qs[st.qi], pics = UI.bank() === "a" || Array.isArray(q[1]);
    st.order = B.shuffle(q.slice(1).map((o, i) => ({ o, ok: i === 0 })));
    const label = o => (Array.isArray(o) ? `${o[0]}<small>${PT.esc(o[1])}</small>` : PT.esc(o));
    const sayAll = `${q[0]} ${st.order.map(x => (Array.isArray(x.o) ? x.o[1] : x.o)).join(", or ")}?`;
    const dots = s.qs.map((_, i) => `<i class="${i < st.qi ? "done" : i === st.qi ? "now" : ""}"></i>`).join("");
    st.host.innerHTML = `<div class="top">${PT.backBtn("story")}<div class="dots">${dots}</div></div>
      <div class="card qcard sub-stories" id="qc"><div class="qrow"><h2 class="q">${PT.esc(q[0])}</h2>${PT.speakBtn(sayAll)}</div>
        <div class="opts n${st.order.length} ${pics ? "" : "long"}">${st.order.map((x, i) => `<button class="opt" data-ans="${i}">${label(x.o)}</button>`).join("")}</div>
        <button class="btn small" data-again="1">Hear the story again</button>
        <p class="fb" id="fb" aria-live="polite"></p></div>`;
    PT.sayIfOn(sayAll);
  }

  function onClick(e) {
    const t = e.target.closest("button");
    if (!t || !st) return;
    const d = t.dataset;
    if (d.ready) { st.qi = 0; st.miss = false; PT.sfx("tap"); return showQ(); }
    if (d.again) { PT.say(whole(st.story)); return; }
    if (d.ans == null || UI.$("qc").classList.contains("locked")) return;
    const pickd = st.order[+d.ans];
    if (!pickd.ok) {
      st.miss = true; PT.sfx("no"); t.classList.add("no");
      UI.$("fb").textContent = "Not quite. Have another go!"; PT.sayIfOn("Not quite. Have another go!");
      return;
    }
    t.classList.add("yes"); UI.$("qc").classList.add("locked"); PT.sfx("ok");
    if (!st.miss) st.right++;
    PT.update(s => L.recordAnswer(s, "stories", !st.miss));
    const praise = B.pick(B.PRAISE);
    UI.$("fb").textContent = praise; PT.sayIfOn(praise);
    UI.later(() => {
      st.qi++; st.miss = false;
      if (st.qi < st.story.qs.length) return showQ();
      finish();
    }, 1100);
  }

  function finish() {
    const { story, right } = st, n = story.qs.length;
    st = null;
    PT.update(s => { const k = "story-" + story.id; if (s.learning.best[k] == null || right > s.learning.best[k]) s.learning.best[k] = right; });
    const reward = { coins: L.SETTINGS.storyBase + right * L.SETTINGS.storyCoinsPerRight, stars: right === n ? 3 : right > 0 ? 2 : 1, perfect: right === n };
    UI.finishLearning(storyAct(), right, n, reward, `${right} out of ${n} right first time.`, { screen: "story", args: {} });
  }
})(window);
