"use strict";
/* Arcade hub tile, the game list and the game host. Games register with PTArcade.add(); the host gives them
   show(), win(), lose(), end() and timers that stop when the screen changes. Coins are capped per day
   (PTLearn.SETTINGS.arcadeDailyCap, counted in save.daily.arcadeCoins). Ported from world.js and core.js. */
(function (root) {
  const B = root.PTBank, L = root.PTLearn, UI = root.PTUI;
  const A = { games: {}, makers: {}, KEYS: {} };

  PT.tile({ id: "arcade", label: "Arcade", icon: "🕹️", screen: "arcade", order: 50 });

  /** Register a game. info: { id, ico, name, bl, shelf: "action"|"puzzle"|"new", banks?: ["a"|"b"], target?: [a, b] } */
  A.add = (info, maker) => { A.games[info.id] = info; A.makers[info.id] = maker; };
  A.list = bank => Object.values(A.games).filter(g => !g.banks || g.banks.includes(bank));
  A.locked = () => L.gamesLocked(PT.family, PT.me(), UI.missions(), PT.today());

  /* ---------- the arcade screen ---------- */
  const SHELVES = [["new", "New games"], ["action", "Action games"], ["puzzle", "Puzzle room"]];
  PT.screen("arcade", () => {
    const s = PT.me(), bank = UI.bank(), locked = A.locked(), left = L.arcadeLeft(s, PT.today());
    const talk = locked ? "Finish today's missions to open the arcade." : left ? `You can still win ${left} arcade coins today.`
      : "You have won all of today's arcade coins. Play for high scores, or earn more coins with missions.";
    const card = g => `<button class="act sub-games" data-go="arcade-game" data-args='{"id":"${g.id}"}' ${locked ? "disabled" : ""}>
      <span class="ico">${g.ico}</span><span class="nm">${g.name}</span><span class="bl">${g.bl}</span>
      ${s.learning.best[g.id] != null ? `<span class="bl"><b>Best: ${s.learning.best[g.id]}</b></span>` : ""}</button>`;
    return `${UI.top("hub")}<div class="row"><h1>Arcade</h1></div>
      <div class="qrow talk card"><p>${locked ? `<b>${talk}</b>` : talk}</p>${PT.speakBtn(talk)}</div>
      ${locked ? `<button class="btn big go" data-go="learn">📚 Go to missions</button>` : ""}
      ${SHELVES.map(([k, label]) => { const gs = A.list(bank).filter(g => g.shelf === k);
        return gs.length ? `<section class="sub-games"><span class="shelf-title">${label}</span><div class="acts">${gs.map(card).join("")}</div></section>` : ""; }).join("")}`;
  }, () => {
    const s = PT.me(), today = PT.today();
    if (s.daily.day !== today) PT.update(x => L.rollDaily(x, today));
    PT.sayIfOn(A.locked() ? "Finish today's missions to open the arcade." : "Arcade! Pick a game.");
  });

  /* ---------- the game host ---------- */
  let game = null;
  PT.screen("arcade-game", a => {
    const g = A.games[a.id];
    if (!g || A.locked()) return `${UI.top("arcade")}<div class="card">This game is resting. Finish your missions first!</div>`;
    return `<div class="top">${PT.backBtn("arcade")}<h3>${g.name}</h3></div><div class="card qcard sub-games"><div class="center" id="gbody"></div></div>`;
  }, (el, a) => {
    const g = A.games[a.id], body = UI.$("gbody");
    if (!g || !body || A.locked()) return;
    const host = makeHost(g, body);
    game = A.makers[a.id](host);
    body.addEventListener("click", e => { const t = e.target.closest("[data-g]"); if (t && game && !t.disabled) game.click(t); });
    game.render();
    if (g.say) PT.sayIfOn(g.say);
  });

  function makeHost(info, body) {
    const alive = UI.alive();
    const host = {
      info, id: info.id, bank: UI.bank(), alive, later: (fn, ms) => setTimeout(() => { if (alive()) fn(); }, ms),
      level: id => UI.level(id), acts: () => B.ACTS[UI.bank()],
      face: () => PT.me().profile.face,
      petImage: () => petImage(),
      /** Replace the game area. */
      show(html) { if (alive()) body.innerHTML = html; },
      /** Puzzle win: one star, coins, and a best score if given. */
      win(line, score, lowerIsBetter) { if (alive()) finish(info, { win: true, line, score, lowerIsBetter, puzzle: true }); },
      lose(line, score) { if (alive()) finish(info, { win: false, line, score }); },
      /** Action game over: win if score reaches the game's target. */
      end(score) { if (!alive()) return; const t = target(info); finish(info, { win: score >= t, score, line: `You scored ${score}.${score >= t ? "" : ` Score ${t} to win a star.`}` }); }
    };
    return host;
  }
  const target = g => (g.target ? g.target[UI.bank() === "a" ? 0 : 1] : 0);

  /** The active pet's picture if the art exists, for drawing in canvas games. */
  function petImage() {
    const s = PT.me(), pet = s.pets && s.pets[s.activePet], sp = pet && PT.species(pet.species);
    if (!sp || !sp.art || !sp.art.base) return null;
    const img = new Image(); img.src = "art/" + sp.art.base; return img;
  }

  /** Game finished: record best, pay capped coins, tell quests, show the result. */
  function finish(info, o) {
    game = null;
    const today = PT.today(), S = L.SETTINGS;
    let isBest = false, granted = 0, wanted = 0;
    PT.update(s => {
      isBest = L.recordBest(s, info.id, o.score, o.lowerIsBetter);
      s.learning.count.arcade = (s.learning.count.arcade || 0) + 1;
      s.learning.count.games = (s.learning.count.games || 0) + 1;
      if (o.win) s.stars += 1;
      wanted = o.puzzle ? S.puzzleWinCoins + (isBest ? S.puzzleBestBonus : 0) : L.arcadeCoins(o.score || 0, isBest);
      granted = L.arcadeGrant(s, wanted, today);
    });
    if (granted) PT.addCoins(granted, "arcade");
    UI.progress("arcade-play", 1, info.id);
    if (o.score != null && !o.lowerIsBetter) UI.progress("arcade-score", o.score, info.id);
    const banners = granted < wanted ? ["You have won all of today's arcade coins. Missions still pay!"] : [];
    UI.result({ stars: o.win ? 1 : 0, max: 1, coins: granted, line: o.line, banners, back: "arcade", again: { screen: "arcade-game", args: { id: info.id } },
      title: isBest ? "New record!" : o.win ? "You did it!" : "Good game!" });
  }

  if (root.document) {
    root.document.addEventListener("keydown", e => {
      A.KEYS[e.key] = true;
      if (!game || !PT.current || PT.current.name !== "arcade-game") return;
      if (game.key && game.key(e.key)) e.preventDefault();
      else if (game.arcade && [" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
    });
    root.document.addEventListener("keyup", e => { A.KEYS[e.key] = false; });
  }
  root.PTArcade = A;
})(window);
