"use strict";
/* Snap: flip cards one at a time and tap SNAP when the new card matches the one before.
   Younger bank: pictures. Older bank: a times fact matches its answer (3 × 4 and 12). No penalty for a
   wrong snap or a missed one, and no timer. The pure rules are exported for tests. */
(function (root) {
  /* ---------- rules (no DOM) ---------- */
  const PICS = ["🐶", "🐱", "🐸", "🦊", "🐧", "🥝", "🐙", "🦄", "🐝", "🐢"];
  function card(bank, v, rand) {
    if (bank === "a") return { face: PICS[v], v };
    const facts = [];
    for (const t of [2, 3, 5, 10]) for (let n = 2; n <= 10; n++) if (n * t === v) facts.push(`${n} × ${t}`);
    return facts.length && rand() < 0.5 ? { face: facts[Math.floor(rand() * facts.length)], v } : { face: String(v), v };
  }
  /** A deck where about a third of the cards snap with the one before. */
  function makeDeck(bank, n = 16, rand = Math.random) {
    const values = bank === "a" ? PICS.map((_, i) => i) : [6, 8, 10, 12, 15, 18, 20, 24, 30];
    const out = [];
    let prev = null;
    for (let i = 0; i < n; i++) {
      let v;
      if (prev != null && rand() < 0.35) v = prev;
      else { do { v = values[Math.floor(rand() * values.length)]; } while (v === prev); }
      out.push(card(bank, v, rand));
      prev = v;
    }
    return out;
  }
  const isSnap = (a, b) => !!a && !!b && a.v === b.v;
  const snapsIn = deck => deck.reduce((n, c, i) => n + (i > 0 && isSnap(deck[i - 1], c) ? 1 : 0), 0);
  const logic = { makeDeck, isSnap, snapsIn };
  if (typeof module !== "undefined" && module.exports) { module.exports = logic; return; }

  /* ---------- the game ---------- */
  const HELP = "Tap Flip to turn a card. When it matches the card before, tap Snap!";
  function make(H) {
    let deck, at = -1, got = 0, missed = 0, snapped = false;
    do { deck = makeDeck(H.bank); } while (snapsIn(deck) < 3);
    const cur = () => deck[at], prev = () => deck[at - 1];
    const face = c => `<div class="snap-card ${c ? "" : "empty"}">${c ? PT.esc(c.face) : ""}</div>`;
    const draw = msg => {
      H.show(`<div class="row spread" style="width:100%"><span class="pill">Snaps <b>${got}</b></span><span class="pill">Cards left <b>${deck.length - at - 1}</b></span></div>
        <div class="snap-table">${face(at > 0 ? prev() : null)}${face(at >= 0 ? cur() : null)}</div>
        <div class="row" style="justify-content:center"><button class="btn big" data-g="flip">🂠 Flip</button><button class="btn big go snap-btn" data-g="snap">SNAP!</button></div>
        <p>${HELP} ${PT.speakBtn(HELP)}</p><p class="fb" id="fb" aria-live="polite">${msg || ""}</p>`);
      if (msg) PT.sayIfOn(msg);
    };
    const done = () => H.later(() => H.win(`You got ${got} snaps!${missed ? ` You'll spot the other ${missed} next time.` : ""}`, got, false), 600);
    return {
      render: () => draw(""),
      click(el) {
        if (el.dataset.g === "flip") {
          if (at >= 0 && !snapped && isSnap(prev(), cur())) missed++;
          if (at + 1 >= deck.length) return done();
          at++; snapped = false; PT.sfx("tap");
          draw("");
          return;
        }
        if (at < 1 || snapped) return;
        if (isSnap(prev(), cur())) { got++; snapped = true; PT.sfx("coin"); draw("Snap! Well spotted!"); if (at + 1 >= deck.length) done(); }
        else { PT.sfx("no"); draw("Not a match. Keep flipping!"); }
      }
    };
  }
  root.PTArcade.add({ id: "x-snap", ico: "🃏", name: "Snap", bl: "Spot two cards the same", shelf: "new", say: HELP }, make);
})(typeof window !== "undefined" ? window : globalThis);
