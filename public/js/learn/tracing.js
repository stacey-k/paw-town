"use strict";
/* Letter tracing for Year 0 to 1: trace a big grey letter with a finger. Checking is generous
   (PTLearn.traceScore on a coarse grid), and after three tries the letter counts anyway. */
(function (root) {
  const L = root.PTLearn, UI = root.PTUI;
  // NZ phonics order: s a t p i n first
  const LETTERS = [["s", "☀️", "sun"], ["a", "🍎", "apple"], ["t", "🐯", "tiger"], ["p", "🐷", "pig"], ["i", "🦎", "iguana"], ["n", "🪺", "nest"],
    ["m", "🌙", "moon"], ["d", "🐶", "dog"], ["g", "🐐", "goat"], ["o", "🐙", "octopus"], ["c", "🐱", "cat"], ["k", "🥝", "kiwi"],
    ["e", "🥚", "egg"], ["u", "☂️", "umbrella"], ["r", "🤖", "robot"], ["h", "🎩", "hat"], ["b", "⚽", "ball"], ["f", "🐟", "fish"],
    ["l", "🦁", "lion"], ["j", "🧃", "juice"], ["v", "🚐", "van"], ["w", "🐋", "whale"], ["x", "📦", "box"], ["y", "🪀", "yo-yo"], ["z", "🦓", "zebra"], ["q", "👑", "queen"]];
  const SIZE = 600, CELL = 20, GRID = SIZE / CELL, FONT = `400px Andika, "Comic Sans MS", sans-serif`;
  const traceAct = () => L.EXTRAS.find(x => x.id === "trace");

  /** Which letters this round: carry on from where the child got to. */
  function lettersFor(count) {
    const n = L.SETTINGS.traceLettersPerRound, start = (count * n) % LETTERS.length;
    return Array.from({ length: n }, (_, i) => LETTERS[(start + i) % LETTERS.length]);
  }

  function drawLetter(ctx, ch, colour) {
    ctx.font = FONT; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = colour; ctx.fillText(ch, SIZE / 2, SIZE * 0.72);
  }
  /** Grid cells the letter covers, read from an off-screen canvas. */
  function letterCells(ch) {
    const c = root.document.createElement("canvas"); c.width = c.height = SIZE;
    const ctx = c.getContext("2d"); drawLetter(ctx, ch, "#000");
    const px = ctx.getImageData(0, 0, SIZE, SIZE).data, out = new Set();
    for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
      let on = 0;
      for (let sy = 2; sy < CELL; sy += 6) for (let sx = 2; sx < CELL; sx += 6) if (px[((gy * CELL + sy) * SIZE + gx * CELL + sx) * 4 + 3] > 100) on++;
      if (on >= 3) out.add(gx + "," + gy);
    }
    return out;
  }

  let tr = null;
  PT.screen("trace", () => `<div id="trace-root"></div>`, () => {
    const host = UI.$("trace-root");
    tr = { host, list: lettersFor(PT.me().learning.count.writing || 0), i: 0, first: 0, tries: 0 };
    host.addEventListener("click", onClick);
    const go = () => { if (tr && tr.host === host) showLetter(); };
    if (root.document.fonts && root.document.fonts.load) root.document.fonts.load(FONT).then(go, go); else go();
  });

  const sayLetter = l => `Trace the letter ${l[0]}. ${l[0]} is for ${l[2]}.`;
  function showLetter() {
    const l = tr.list[tr.i], dots = tr.list.map((_, i) => `<i class="${i < tr.i ? "done" : i === tr.i ? "now" : ""}"></i>`).join("");
    tr.tries = 0;
    tr.host.innerHTML = `<div class="top">${PT.backBtn("learn")}<div class="dots" aria-label="Letter ${tr.i + 1} of ${tr.list.length}">${dots}</div></div>
      <div class="card qcard sub-writing trace"><div class="qrow"><h2 class="q">Trace the letter <b class="trace-big">${l[0]}</b></h2>${PT.speakBtn(sayLetter(l))}</div>
        <p class="trace-hint"><span class="trace-pic">${l[1]}</span> ${l[0]} is for ${l[2]}</p>
        <canvas class="trace-pad" id="tpad" width="${SIZE}" height="${SIZE}" aria-label="Tracing pad"></canvas>
        <div class="row" style="justify-content:center"><button class="btn big" data-clear="1">🧽 Start again</button><button class="btn big go" data-done="1">✓ Done</button></div>
        <p class="fb" id="fb" aria-live="polite"></p></div>`;
    setupPad(l[0]);
    PT.sayIfOn(sayLetter(l));
  }

  function setupPad(ch) {
    const cv = UI.$("tpad"), ctx = cv.getContext("2d");
    tr.cells = letterCells(ch); tr.zone = L.grow(tr.cells, 2, GRID, GRID); tr.ink = new Set(); tr.ctx = ctx; tr.ch = ch;
    paintGuide();
    let down = false, last = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * SIZE / r.width, (e.clientY - r.top) * SIZE / r.height]; };
    const mark = ([x, y]) => {
      for (let dx = -14; dx <= 14; dx += 14) for (let dy = -14; dy <= 14; dy += 14) {
        const gx = Math.floor((x + dx) / CELL), gy = Math.floor((y + dy) / CELL);
        if (gx >= 0 && gy >= 0 && gx < GRID && gy < GRID) tr.ink.add(gx + "," + gy);
      }
    };
    const line = (a, b) => {
      ctx.strokeStyle = "#4f9bff"; ctx.lineWidth = 34; ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8) || 1;
      for (let i = 0; i <= steps; i++) mark([a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps]);
    };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); down = true; last = pos(e); line(last, last); });
    cv.addEventListener("pointermove", e => { if (!down) return; e.preventDefault(); const p = pos(e); line(last, p); last = p; });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) cv.addEventListener(ev, () => { down = false; });
  }
  function paintGuide() {
    const ctx = tr.ctx;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = "rgba(29,26,57,.15)"; ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
    for (const y of [SIZE * 0.72, SIZE * 0.42]) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(SIZE - 20, y); ctx.stroke(); }
    ctx.setLineDash([]);
    drawLetter(ctx, tr.ch, "rgba(29,26,57,.16)");
  }

  function onClick(e) {
    const t = e.target.closest("button");
    if (!t || !tr) return;
    if (t.dataset.clear) { tr.ink = new Set(); paintGuide(); PT.sfx("tap"); return; }
    if (!t.dataset.done) return;
    const fb = UI.$("fb");
    if (!tr.ink.size) { fb.textContent = "Use your finger to draw over the grey letter."; PT.sayIfOn(fb.textContent); return; }
    const sc = L.traceScore(tr.cells, tr.zone, tr.ink);
    tr.tries++;
    if (sc.ok || tr.tries >= 3) {
      if (sc.ok && tr.tries === 1) tr.first++;
      PT.update(s => L.recordAnswer(s, "writing", sc.ok && tr.tries === 1));
      PT.sfx("ok");
      const msg = sc.ok ? "Ka pai! Beautiful " + tr.ch + "!" : "Good trying! Let's do the next one.";
      fb.textContent = msg; PT.sayIfOn(msg);
      t.disabled = true;
      UI.later(() => { tr.i++; if (tr.i < tr.list.length) showLetter(); else finish(); }, 1200);
    } else {
      PT.sfx("no");
      const msg = sc.cover < 0.5 ? "Nearly! Go over all of the grey letter." : "Nearly! Try to stay on the grey letter.";
      fb.textContent = msg; PT.sayIfOn(msg);
      tr.ink = new Set(); UI.later(paintGuide, 900);
    }
  }

  function finish() {
    const n = tr.list.length, first = tr.first;
    tr = null;
    const S = L.SETTINGS, reward = { coins: S.traceBase + n * S.traceCoinsPerLetter, stars: first === n ? 3 : first >= n / 2 ? 2 : 1, perfect: first === n };
    UI.finishLearning(traceAct(), first, n, reward, `You traced ${n} letters!`, { screen: "trace", args: {} });
  }
  root.PTTrace = { LETTERS, lettersFor };
})(window);
