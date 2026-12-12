"use strict";
/* Christmas morning (workstream X): on the event's first day (25 December), a child's first sign-in
   shows a special welcome before the hub. "First" means today's present is not opened yet and the
   welcome has not been shown to this child since the page loaded, so no new save field is needed. */
(function () {
  const E = window.PTEvents;
  const shown = {};   // child -> day the welcome was shown (this page load only)

  function shouldWelcome(child) {
    const ev = E.active();
    if (!ev || E.dayNumber() !== 1 || shown[child] === PT.today()) return false;
    const first = E.presents(ev)[0];
    return !!first && first.state === "ready";
  }

  PT.hooks.signIn.push(child => {
    if (!shouldWelcome(child)) return;
    shown[child] = PT.today();
    // PT.signIn shows the hub straight after the hooks run; swap to the welcome before the page paints.
    queueMicrotask(() => { if (PT.child === child) PT.go("christmas-welcome"); });
  });

  const greetingFor = (ev, s) => `${s.profile.name}, ${ev.greeting || "Merry Christmas!"}`;

  PT.screen("christmas-welcome", () => {
    const ev = E.active(), s = PT.me();
    if (!ev || !s) return PT.screens.hub.render();
    const line = greetingFor(ev, s);
    const first = E.presents(ev)[0];
    return `<div class="xm-welcome">
      <div class="xm-snow" aria-hidden="true">${"<i></i>".repeat(14)}</div>
      <div class="card xm-stage">
        <div class="xm-stars" aria-hidden="true">⭐🎄⭐</div>
        <h1 class="xm-merry">Christmas morning!</h1>
        <div class="row xm-line"><p class="xm-greet">${PT.esc(line)}</p>${PT.speakBtn(line)}</div>
        <button class="btn big go xm-first" data-go="christmas-open" data-args='{"day":"${first.day}"}'>🎁 Open my first present</button>
        <button class="btn" data-go="hub">🏠 Later</button>
      </div></div>`;
  }, () => {
    const ev = E.active(), s = PT.me();
    if (ev && s) PT.sayIfOn(greetingFor(ev, s));
  });

  E.shouldWelcome = shouldWelcome;
})();
