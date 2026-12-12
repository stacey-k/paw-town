"use strict";
/* Daily time limit per child (PT.family.children[x].dailyMinutes, 0 = no limit). Counts save.daily.minutesPlayed
   once a minute with PT.hooks.tick, and at the limit shows a gentle "time for a break" screen. Progress is
   never lost: everything is saved as it happens, a round or game in progress is allowed to finish, and the
   result screen still shows. Grown-ups can change the limit behind the adult check. */
(function (root) {
  const L = root.PTLearn, UI = root.PTUI;
  const BUSY = new Set(["round", "arcade-game", "story-read", "trace"]);          // let these finish
  const ALLOWED = new Set(["players", "break", "parent-check", "parent", "parent-pics", "learn-result"]);
  const NOT_COUNTED = new Set(["players", "break", "parent-check", "parent", "parent-pics"]);

  const over = () => !!PT.child && !!PT.me() && L.timeUp(PT.family, PT.child, PT.me(), PT.today());

  /** Once a minute: count a minute for the playing child while the game is on screen. */
  function tick(now) {
    if (!PT.child || !PT.me()) return;
    if (root.document && root.document.hidden) return;
    const here = PT.current && PT.current.name;
    if (NOT_COUNTED.has(here)) return;
    PT.update(s => L.addMinutes(s, PT.today(now), 1));
    if (over() && !BUSY.has(here) && !ALLOWED.has(here)) PT.go("break");
  }
  PT.hooks.tick.push(tick);

  // Send any new screen to the break screen once time is up. (Asked in NOTES.md for a PT.hooks.beforeGo in the shell.)
  const go = PT.go;
  PT.go = function (name, args) {
    if (!ALLOWED.has(name) && over()) return go.call(PT, "break", {});
    return go.call(PT, name, args);
  };

  PT.screen("break", () => {
    const s = PT.me();
    if (!s) return PT.screens.players.render();
    const mins = Math.round(L.minutesToday(s, PT.today()));
    const talk = `Time for a break, ${s.profile.name}! You played for ${mins} minutes today. Your coins, pets and stars are all saved. See you next time!`;
    return `<div class="card result center break-screen">
      <div class="break-face">${PT.esc(s.profile.face)}<span>💤</span></div>
      <div class="row" style="justify-content:center"><h1>Time for a break!</h1>${PT.speakBtn(talk)}</div>
      <p style="font-size:1.25rem">You played for <b>${mins}</b> minutes today.<br>Your coins, pets and stars are all saved.</p>
      <p>Go and play outside, have a drink of water, or give someone a hug. 🌳💧🤗</p>
      <div class="row" style="justify-content:center"><button class="btn big go" data-signout="1">👋 Switch player</button>
        <button class="btn big" data-go="parent-check">🔒 Grown-ups</button></div></div>`;
  }, () => { const s = PT.me(); if (s) PT.sayIfOn(`Time for a break, ${s.profile.name}! Your coins and pets are all saved.`); });

  root.PTTime = { tick, over, BUSY, ALLOWED };
})(window);
