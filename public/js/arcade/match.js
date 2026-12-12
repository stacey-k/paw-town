"use strict";
/* Fruit Smash: a Destructo-Match-style tile game. Tap a group of two or more touching tiles of the same
   kind to clear it; tiles fall down and empty columns slide left. Bigger groups score more. The game
   ends when no group is left, so there is nothing to lose. The pure rules are exported for tests. */
(function (root) {
  /* ---------- rules (no DOM) ---------- */
  function newGrid(w, h, kinds, rand = Math.random) {
    return Array.from({ length: w * h }, () => Math.floor(rand() * kinds));
  }
  /** Indices of the group of same tiles touching index i (up, down, left, right). */
  function groupAt(g, w, h, i) {
    const k = g[i];
    if (k == null) return [];
    const seen = new Set([i]), st = [i];
    while (st.length) {
      const c = st.pop(), x = c % w, y = (c - x) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, n = ny * w + nx;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && !seen.has(n) && g[n] === k) { seen.add(n); st.push(n); }
      }
    }
    return [...seen];
  }
  /** Remove the tiles, let the rest fall down, then close empty columns to the left. Returns a new grid. */
  function clearGroup(g, w, h, idxs) {
    const cells = g.slice();
    for (const i of idxs) cells[i] = null;
    const cols = [];
    for (let x = 0; x < w; x++) {
      const col = [];
      for (let y = h - 1; y >= 0; y--) if (cells[y * w + x] != null) col.push(cells[y * w + x]);   // bottom first
      if (col.length) cols.push(col);
    }
    const out = Array(w * h).fill(null);
    cols.forEach((col, x) => col.forEach((k, j) => { out[(h - 1 - j) * w + x] = k; }));
    return out;
  }
  function hasMoves(g, w, h) {
    for (let i = 0; i < g.length; i++) {
      if (g[i] == null) continue;
      const x = i % w;
      if ((x + 1 < w && g[i + 1] === g[i]) || (i + w < g.length && g[i + w] === g[i])) return true;
    }
    return false;
  }
  const points = n => (n < 2 ? 0 : n * (n - 1));
  const tilesLeft = g => g.filter(v => v != null).length;
  const logic = { newGrid, groupAt, clearGroup, hasMoves, points, tilesLeft };
  if (typeof module !== "undefined" && module.exports) { module.exports = logic; return; }

  /* ---------- the game ---------- */
  const TILES = ["🍎", "🫐", "🍋", "🥝", "🍇"];
  const SIZES = { a: { w: 6, h: 7, kinds: 3 }, b: { w: 8, h: 9, kinds: 4 } };
  const HELP = "Tap two or more fruit that touch and match. Big groups score more!";

  function make(H) {
    const { w, h, kinds } = SIZES[H.bank];
    let g, score = 0, busy = false;
    do { g = newGrid(w, h, kinds); } while (!hasMoves(g, w, h));
    const total = g.length;
    const draw = () => H.show(`<div class="row spread" style="width:100%"><span class="pill">Score <b>${score}</b></span><span class="pill">Left <b>${tilesLeft(g)}</b></span></div>
      <div class="smash" style="grid-template-columns:repeat(${w},1fr)">${g.map((k, i) => k == null ? `<span class="smash-gap"></span>`
        : `<button class="smash-tile k${k}" data-g="${i}" aria-label="${TILES[k]}">${TILES[k]}</button>`).join("")}</div>
      <p>${HELP} ${PT.speakBtn(HELP)}</p><p class="fb" id="fb" aria-live="polite"></p>`);
    return {
      render: draw,
      click(el) {
        if (busy) return;
        const grp = groupAt(g, w, h, +el.dataset.g);
        if (grp.length < 2) { PT.sfx("no"); el.classList.remove("no"); void el.offsetWidth; el.classList.add("no"); return; }
        busy = true;
        grp.forEach(i => { const b = document.querySelector(`[data-g="${i}"]`); if (b) b.classList.add("pop"); });
        PT.sfx(grp.length >= 5 ? "coin" : "ok");
        H.later(() => {
          score += points(grp.length); g = clearGroup(g, w, h, grp); busy = false; draw();
          if (!hasMoves(g, w, h)) {
            const left = tilesLeft(g), bonus = left === 0 ? 50 : 0; score += bonus;
            const line = left === 0 ? `You cleared the whole board! ${score} points.` : `You cleared ${total - left} fruit and scored ${score}.`;
            H.later(() => H.win(line, score, false), 700);
          }
        }, 260);
      }
    };
  }
  root.PTArcade.add({ id: "x-smash", ico: "🍎", name: "Fruit Smash", bl: "Tap matching groups to clear the board", shelf: "new", say: HELP }, make);
})(typeof window !== "undefined" ? window : globalThis);
