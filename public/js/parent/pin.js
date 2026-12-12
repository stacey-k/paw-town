"use strict";
/* Grown-ups and the platform (public/js/sync.js): the grown-up PIN check through PTPlatform.checkPin when it can
   answer, the "Change PIN" and "New pictures" buttons, and sending family settings to the server.
   Without PTPlatform, when it is offline, or when checkPin answers null (offline, never checked here), parent.js uses its simple check. */
(function (root) {
  const UI = root.PTUI;
  const P = () => root.PTPlatform || null;
  let fallback = false, msg = "";

  const Pin = {
    /** Show the PIN box instead of the simple check? */
    usePin: () => !!P() && !fallback && !!(P().online && P().online()),
    useSimple: () => { fallback = true; },
    box: () => `<p>Type the grown-up PIN.</p>
      <div class="row" style="justify-content:center"><input class="adult-input" id="pin" type="password" inputmode="numeric" autocomplete="off" aria-label="PIN">
        <button class="btn go" data-pin="1">OK</button></div>
      <button class="btn small" data-nopin="1">No PIN on this device? Use the hold button</button>`,

    /** Wire the PIN box. pass() opens the grown-ups screen; again() redraws the check. */
    wire(box, pass, again) {
      const fb = () => UI.$("fb");
      const check = async () => {
        const input = UI.$("pin"), pin = input && input.value.trim();
        if (!pin) return;
        let ok = null;
        try { ok = await P().checkPin(pin); } catch (e) { ok = null; }
        if (ok === true) return pass();
        if (ok === null) { fallback = true; return again(); }
        PT.sfx("no");
        if (fb()) fb().textContent = P().lastPinError === "locked" ? "Too many tries. Wait a little, then try again." : "That PIN is not right.";
      };
      UI.on(box, "pin", check);
      UI.on(box, "nopin", () => { fallback = true; again(); });
      const input = UI.$("pin");
      if (input) input.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    },

    /** After grown-ups change PT.family: keep it on the server too. */
    saveFamily() { try { if (P() && P().online()) P().saveFamily(); } catch (e) { /* stays local */ } },

    /** Extra section on the grown-ups screen when the platform is loaded. */
    section() {
      if (!P()) return "";
      const online = P().online();
      const note = msg ? `<p class="fb">${PT.esc(msg)}</p>` : "";
      msg = "";
      return `<section class="card parent-child"><h3>Sign-in pictures and PIN</h3>
        ${online ? "" : `<p class="hint">Needs the internet (the home server or Cloudflare) and the grown-up PIN.</p>`}
        <div class="row"><button class="btn small" data-go="parent-pics" data-args='{"child":"a"}'>New pictures for ${PT.esc(PT.saves.a.profile.name)}</button>
          <button class="btn small" data-go="parent-pics" data-args='{"child":"b"}'>New pictures for ${PT.esc(PT.saves.b.profile.name)}</button></div>
        <div class="row"><input class="adult-input" id="newpin" type="password" inputmode="numeric" autocomplete="off" aria-label="New PIN" placeholder="New PIN">
          <button class="btn small" data-newpin="1">Change PIN</button></div>${note}</section>`;
    },
    wireSection(el, redraw) {
      if (!P()) return;
      UI.on(el, "newpin", async () => {
        const pin = (UI.$("newpin").value || "").trim();
        if (!/^\d{4,8}$/.test(pin)) { msg = "A PIN is 4 to 8 numbers."; return redraw(); }
        let ok = false;
        try { ok = await P().changePin(pin); } catch (e) { ok = false; }
        msg = ok ? "PIN changed." : "Could not change the PIN. Check the internet, then sign in to Grown-ups with the PIN.";
        redraw();
      });
    }
  };

  /* ---------- choose new sign-in pictures for a child ---------- */
  let chosen = [], note = "";
  PT.screen("parent-pics", a => {
    const pics = (P() && P().state.pictures) || [], kid = PT.saves[a.child];
    if (!kid || !root.PTParent || !root.PTParent.adultOk()) return `<div>${UI.top("parent-check")}</div>`;
    const tile = p => `<button class="pp-pic ${chosen.includes(p.id) ? "on" : ""}" data-pic="${p.id}" style="background:${p.bg}" aria-pressed="${chosen.includes(p.id)}" aria-label="${PT.esc(p.label || p.id)}">${p.emoji}</button>`;
    return `<div id="pics-root">${UI.top("parent", "← Grown-ups")}<section class="card center adult-check">
      <h2>New pictures for ${PT.esc(kid.profile.name)}</h2>
      <p>Let ${PT.esc(kid.profile.name)} tap 3 pictures in order, then press Save. (${chosen.length} of 3)</p>
      ${pics.length ? `<div class="pp-grid">${pics.map(tile).join("")}</div>` : `<p>The pictures load when the game is online.</p>`}
      <p class="slots-line">${chosen.map(id => (pics.find(p => p.id === id) || {}).emoji || "").join(" ")}</p>
      <div class="row" style="justify-content:center"><button class="btn" data-clear="1">Start again</button>
        <button class="btn go" data-save="1" ${chosen.length === 3 ? "" : "disabled"}>Save</button></div>
      <p class="fb">${PT.esc(note)}</p></section></div>`;
  }, (el, a) => {
    note = "";
    const host = UI.$("pics-root");
    if (!host) return;
    const redraw = () => PT.go("parent-pics", a);
    UI.on(host, "pic", id => { if (chosen.length < 3 && !chosen.includes(id)) { chosen.push(id); PT.sfx("tap"); } redraw(); });
    UI.on(host, "clear", () => { chosen = []; redraw(); });
    UI.on(host, "save", async () => {
      let ok = false;
      try { ok = await P().resetPictures(a.child, chosen.slice()); } catch (e) { ok = false; }
      chosen = [];
      note = ok ? "Saved! Use the new pictures next time." : "Could not save. Check the internet, then open Grown-ups with the PIN.";
      PT.go("parent-pics", a); if (ok) PT.sfx("win");
    });
  });

  root.PTPin = Pin;
})(window);
