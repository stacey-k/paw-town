"use strict";
/* World workstream: Pip the postie's daily quests (contracts/quests.schema.json).
   Other workstreams report what a child did with PTWorld.progress(goal, amount, target). */
(function (root) {
  const PT = root.PT, L = root.PTWorldLogic, W = root.PTWorld;
  const GIVER = "quest-giver";
  const GOAL_ICON = { "school-round": "🏫", "subject-round": "📚", "perfect-round": "💯", "arcade-score": "🕹️", "arcade-play": "🎮",
    feed: "🍎", play: "🧸", bath: "🛁", sleep: "😴", buy: "🛍️", bank: "🏦", "visit-place": "🗺️", "event-claim": "🎁" };

  /** Make sure the playing child has today's quests. */
  W.ensureQuests = function () {
    const s = PT.me();
    if (!s) return null;
    const fresh = L.questsForDay(s.quests, PT.content.quests, PT.child, PT.today());
    if (fresh !== s.quests) PT.update(x => { x.quests = fresh; });
    return PT.me().quests;
  };

  /** Report progress on a goal. amount: how many (or the score, for arcade-score). target: subject, game or place id.
      Returns the ids of quests this finished. */
  W.progress = function (goal, amount = 1, target) {
    if (!PT.me()) return [];
    W.ensureQuests();
    let done = [];
    PT.update(s => { done = L.applyProgress(s.quests, PT.content.quests, goal, amount, target); });
    if (done.length) {
      PT.sfx("win");
      W.toast("A job for Pip is done! Visit the post office for your reward.", "📮");
    }
    return done;
  };

  /** Claim a finished quest's reward. Returns the reward, or null. */
  W.claim = function (id) {
    if (!PT.me()) return null;
    let reward = null;
    PT.update(s => { reward = L.claimQuest(s.quests, PT.content.quests, id); });
    if (!reward) return null;
    if (reward.coins) PT.addCoins(reward.coins, "quest");
    reward.items.forEach(k => PT.give(k, 1));
    if (reward.xp) PT.update(s => { const p = s.pets[s.activePet]; if (p) p.xp += reward.xp; });
    return reward;
  };

  /** Finished but not yet claimed: shown as a badge on the map. */
  W.questsToClaim = function () {
    const s = PT.me();
    if (!s || s.quests.day !== PT.today()) return 0;
    return s.quests.active.filter(a => {
      const q = PT.content.quests.quests.find(x => x.id === a.id);
      return q && !a.claimed && a.progress >= q.count;
    }).length;
  };

  function rewardText(r) {
    const items = (r.items || []).map(k => PT.item(k)).filter(Boolean);
    return [`${r.coins} coins`, ...items.map(i => `a ${i.name.toLowerCase()}`), r.xp ? `${r.xp} pet points` : ""].filter(Boolean).join(" and ");
  }
  function rewardIcons(r) {
    const items = (r.items || []).map(k => PT.item(k)).filter(Boolean);
    return `<span class="tag">🪙 ${r.coins}</span>` + items.map(i => ` <span class="tag">${i.emoji || "🎁"}</span>`).join("") +
      (r.xp ? ` <span class="tag">⭐ ${r.xp}</span>` : "");
  }

  function questCard(a) {
    const q = PT.content.quests.quests.find(x => x.id === a.id);
    if (!q) return "";
    const ask = L.askText(q);
    const full = a.progress >= q.count;
    const pct = Math.round(100 * Math.min(a.progress, q.count) / q.count);
    const speak = `${ask} You have done ${Math.min(a.progress, q.count)} of ${q.count}. You get ${rewardText(q.reward)}.`;
    const action = a.claimed ? `<span class="w-done" aria-label="Claimed">✅</span>`
      : full ? `<button class="btn go big" data-claim="${PT.esc(q.id)}">🎁 Claim</button>`
        : `<span class="w-count">${Math.min(a.progress, q.count)} / ${q.count}</span>`;
    return `<li class="card w-quest ${a.claimed ? "claimed" : ""}">
      <span class="w-goal" aria-hidden="true">${GOAL_ICON[q.goal] || "📮"}</span>
      <div class="w-quest-main"><div class="row spread"><p class="w-ask">${PT.esc(ask)}</p>${PT.speakBtn(speak)}</div>
        <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
        <div class="row spread w-quest-foot"><span>${rewardIcons(q.reward)}</span>${action}</div></div></li>`;
  }

  function postOffice() {
    const quests = W.ensureQuests();
    const pip = PT.npc(GIVER) || { name: "Pip" };
    const allClaimed = quests.active.length && quests.active.every(a => a.claimed);
    const hello = allClaimed ? "All done for today! Come back tomorrow for new jobs." : W.line(GIVER, "hello");
    return `${W.top()}
      <section class="card w-npc">${W.portrait(GIVER, "big")}<div class="w-npc-talk"><h2>${PT.esc(pip.name)}</h2>${W.bubble(hello, "pipsay")}</div></section>
      <ul class="w-quests">${quests.active.map(questCard).join("")}</ul>`;
  }

  PT.screen("post-office", postOffice, el => {
    const bubble = el.querySelector("#pipsay");
    if (bubble) PT.sayIfOn(bubble.textContent);
    W.progress("visit-place", 1, "post-office");
    el.querySelectorAll("[data-claim]").forEach(b => b.addEventListener("click", () => {
      const r = W.claim(b.dataset.claim);
      if (!r) return;
      PT.go("post-office");
      W.setBubble(root.document.getElementById("app"), "pipsay", `${W.line(GIVER, "done")} You got ${rewardText(r)}.`);
    }));
  });

  PT.hooks.signIn.push(() => W.ensureQuests());
})(typeof window !== "undefined" ? window : globalThis);
