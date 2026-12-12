// Learning, arcade and grown-ups (ws/learn): question generators (moved from game.test.js), missions, rounds,
// streaks, the arcade coin cap, the time limit, tracing checks, Fruit Smash, Snap and the stories.  Run with: npm test
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const PUB = path.join(__dirname, "..", "public");
const Bank = require(path.join(PUB, "js/learn/questions.js"));
const L = require(path.join(PUB, "js/learn/logic.js"));
const Smash = require(path.join(PUB, "js/arcade/match.js"));
const Snap = require(path.join(PUB, "js/arcade/snap.js"));
const { blankSave } = require(path.join(PUB, "js/save-v2.js"));
const DAY = "2026-12-25";
const save = (child = "a") => blankSave(child, child === "a" ? "Terry" : "Jackson", "🦊", new Date("2026-12-12T00:00:00Z"));

/* ---------- question generators (ported from game.test.js) ---------- */
for (const age of ["a", "b"]) for (const act of Bank.ACTS[age]) {
  test(`${act.id} makes valid questions at every level`, () => {
    for (const lv of [1, 2, 3]) for (let i = 0; i < 300; i++) {
      const q = act.gen(lv, { used: new Set() }), s = JSON.stringify(q);
      assert.ok(!/undefined|NaN/.test(s), s);
      if (q.type === "build") { assert.match(q.word, /^[a-z]+$/); continue; }
      assert.strictEqual(q.opts.filter(o => o.ok).length, 1, "exactly one right answer: " + s);
      assert.strictEqual(new Set(q.opts.map(o => o.h)).size, q.opts.length, "no duplicate answers: " + s);
      assert.ok(q.opts.length >= 2);
    }
  });
}
test("arithmetic answers are correct", () => {
  const find = id => [...Bank.ACTS.a, ...Bank.ACTS.b].find(a => a.id === id);
  for (const id of ["a-add", "b-pm", "b-times"]) for (let i = 0; i < 2000; i++) {
    const q = find(id).gen(1 + i % 3, {}), m = q.q.match(/^(\d+) ([+−×÷]) (\d+)/), a = +m[1], b = +m[3];
    const v = { "+": a + b, "−": a - b, "×": a * b, "÷": a / b }[m[2]];
    assert.strictEqual(q.opts.find(o => o.ok).h, String(v), q.q);
  }
});
test("sudoku grids are valid and mazes are fully connected", () => {
  for (let i = 0; i < 200; i++) {
    assert.strictEqual(Bank.sudokuBad(Bank.sudokuGrid().flat()).size, 0);
    const m = Bank.makeMaze(8, 8), seen = new Set([0]), st = [0];
    while (st.length) { const c = st.pop(); for (const [d, b] of [[-8, 1], [1, 2], [8, 4], [-1, 8]]) if (m[c] & b && !seen.has(c + d)) { seen.add(c + d); st.push(c + d); } }
    assert.strictEqual(seen.size, 64);
  }
});

/* ---------- activities and missions ---------- */
test("year level picks the bank and subjects filter the activities", () => {
  assert.strictEqual(L.bankFor(0), "a"); assert.strictEqual(L.bankFor(1), "a"); assert.strictEqual(L.bankFor(2), "b"); assert.strictEqual(L.bankFor(6), "b");
  const maths = L.activitiesFor("a", ["maths"]);
  assert.ok(maths.length > 0 && maths.every(a => a.sub === "maths"));
  const all = L.activitiesFor("a", ["maths", "spell", "stories", "writing"]);
  assert.ok(all.some(a => a.id === "story") && all.some(a => a.id === "trace"));
  assert.ok(!L.activitiesFor("b", ["writing", "maths"]).some(a => a.id === "trace"), "tracing is for the younger bank");
});
test("missions: three different activities, the same all day, one maths and one words", () => {
  const acts = L.activitiesFor("b", ["maths", "spell", "puzzle", "science", "reo"]);
  for (const day of ["2026-12-24", DAY, "2027-01-03"]) {
    const m = L.missionsFor("b", day, acts);
    assert.strictEqual(m.length, 3);
    assert.strictEqual(new Set(m.map(x => x.id)).size, 3);
    assert.deepStrictEqual(L.missionsFor("b", day, acts).map(x => x.id), m.map(x => x.id), "stable within a day");
    assert.strictEqual(m[0].sub, "maths"); assert.strictEqual(m[1].sub, "spell");
  }
  const only = L.missionsFor("a", DAY, L.activitiesFor("a", ["maths"]));
  assert.strictEqual(only.length, 3); assert.ok(only.every(x => x.sub === "maths"));
});
test("finishing all missions pays the bonus once, and missions reset the next day", () => {
  const s = save("a"), acts = L.activitiesFor("a", ["maths", "spell", "puzzle"]), ms = L.missionsFor("a", DAY, acts), S = L.SETTINGS;
  const play = (act, day = DAY, ms2 = ms) => L.finishActivity(s, { act, first: 3, n: 5, reward: L.roundReward(3), today: day, missions: ms2 });
  assert.strictEqual(play(ms[0]).bonus, false);
  assert.strictEqual(L.missionsDone(s, ms), false);
  play(ms[1]);
  const last = play(ms[2]);
  assert.strictEqual(last.bonus, true);
  assert.strictEqual(last.coins, L.roundReward(3).coins + S.missionBonusCoins);
  assert.ok(L.missionsDone(s, ms));
  assert.strictEqual(play(ms[2]).bonus, false, "only once a day");
  assert.strictEqual(s.learning.rounds, 4);
  const next = "2026-12-26", ms2 = L.missionsFor("a", next, acts);
  play(acts[0], next, ms2);
  assert.strictEqual(s.learning.missions.day, next);
  assert.ok(Object.keys(s.learning.missions.done).length === 1, "yesterday's ticks are gone");
});
test("rounds: rewards, levels up and down, perfect count and stats", () => {
  const S = L.SETTINGS;
  assert.deepStrictEqual(L.roundReward(5), { stars: 3, coins: 5 * S.coinsPerRight + S.roundBase + S.perfectBonus, perfect: true });
  assert.strictEqual(L.roundReward(0).stars, 1);
  const s = save("b"), act = Bank.ACTS.b[0];
  L.finishActivity(s, { act, first: 5, n: 5, reward: L.roundReward(5), today: DAY, missions: [] });
  assert.strictEqual(s.learning.levels[act.id], 2);
  assert.strictEqual(s.learning.count.perfect, 1);
  assert.strictEqual(s.stars, 3);
  L.finishActivity(s, { act, first: 0, n: 5, reward: L.roundReward(0), today: DAY, missions: [] });
  assert.strictEqual(s.learning.levels[act.id], 1, "a hard round moves back down");
  L.recordAnswer(s, "maths", true); L.recordAnswer(s, "maths", false);
  assert.deepStrictEqual(s.learning.stats.maths, [1, 2]);
});
test("day streaks count consecutive days and pay a capped bonus", () => {
  const Ln = save().learning, S = L.SETTINGS;
  assert.strictEqual(L.updateStreak(Ln, "2026-12-20"), 0); assert.strictEqual(Ln.streak, 1);
  assert.strictEqual(L.updateStreak(Ln, "2026-12-20"), 0, "same day counts once");
  assert.strictEqual(L.updateStreak(Ln, "2026-12-21"), 2 * S.streakCoinsPerDay);
  for (const d of ["22", "23", "24", "25", "26"]) L.updateStreak(Ln, "2026-12-" + d);
  assert.strictEqual(Ln.streak, 7);
  assert.strictEqual(L.updateStreak(Ln, "2026-12-27"), S.streakDaysMax * S.streakCoinsPerDay);
  L.updateStreak(Ln, "2026-12-30"); assert.strictEqual(Ln.streak, 1, "a missed day starts again");
  assert.strictEqual(L.dayBefore("2027-01-01"), "2026-12-31"); assert.strictEqual(L.dayBefore("2028-03-01"), "2028-02-29");
});

/* ---------- arcade ---------- */
test("the arcade pays coins up to the daily cap, then nothing until tomorrow", () => {
  const s = save(), cap = L.SETTINGS.arcadeDailyCap;
  assert.strictEqual(L.arcadeCoins(100, false), L.SETTINGS.arcadeMaxPerGame, "one game is capped too");
  let total = 0;
  for (let i = 0; i < 10; i++) total += L.arcadeGrant(s, 25, DAY);
  assert.strictEqual(total, cap);
  assert.strictEqual(s.daily.arcadeCoins, cap);
  assert.strictEqual(L.arcadeLeft(s, DAY), 0);
  assert.strictEqual(L.arcadeGrant(s, 10, DAY), 0);
  assert.strictEqual(L.arcadeLeft(s, "2026-12-26"), cap, "a new day has a full allowance");
  assert.strictEqual(L.arcadeGrant(s, 10, "2026-12-26"), 10);
  assert.strictEqual(s.daily.arcadeCoins, 10);
  assert.strictEqual(L.arcadeGrant(save(), 10, DAY, 5), 5, "the cap is a setting");
});
test("best scores: higher is better unless told otherwise", () => {
  const s = save();
  assert.strictEqual(L.recordBest(s, "x-meteor", 5), false, "the first score is not a new record");
  assert.strictEqual(L.recordBest(s, "x-meteor", 3), false);
  assert.strictEqual(L.recordBest(s, "x-meteor", 9), true); assert.strictEqual(s.learning.best["x-meteor"], 9);
  L.recordBest(s, "a-mem", 20, true);
  assert.strictEqual(L.recordBest(s, "a-mem", 14, true), true); assert.strictEqual(s.learning.best["a-mem"], 14);
});
test("games wait for missions only when the grown-ups turn that on", () => {
  const s = save(), acts = L.activitiesFor("a", ["maths"]), ms = L.missionsFor("a", DAY, acts);
  assert.strictEqual(L.gamesLocked({ lockGamesUntilMissions: false }, s, ms, DAY), false);
  assert.strictEqual(L.gamesLocked({ lockGamesUntilMissions: true }, s, ms, DAY), true);
  for (const m of ms) L.finishActivity(s, { act: m, first: 3, n: 5, reward: L.roundReward(3), today: DAY, missions: ms });
  assert.strictEqual(L.gamesLocked({ lockGamesUntilMissions: true }, s, ms, DAY), false);
});

/* ---------- time limit ---------- */
test("minutes played count up, reset each day, and the limit applies per child", () => {
  const s = save(), fam = { children: { a: { dailyMinutes: 3 }, b: { dailyMinutes: 0 } } };
  L.addMinutes(s, DAY); L.addMinutes(s, DAY);
  assert.strictEqual(s.daily.minutesPlayed, 2);
  assert.strictEqual(L.timeUp(fam, "a", s, DAY), false);
  L.addMinutes(s, DAY);
  assert.strictEqual(L.timeUp(fam, "a", s, DAY), true);
  assert.strictEqual(L.timeUp(fam, "b", s, DAY), false, "0 means no limit");
  assert.strictEqual(L.timeUp(fam, "a", s, "2026-12-26"), false, "tomorrow is a fresh start");
  L.addMinutes(s, "2026-12-26");
  assert.strictEqual(s.daily.minutesPlayed, 1);
  assert.strictEqual(s.daily.arcadeCoins, 0);
});

/* ---------- tracing ---------- */
test("tracing checks are generous but not a free pass", () => {
  const letter = new Set(["5,5", "5,6", "5,7", "5,8", "6,8", "7,8"]), zone = L.grow(letter, 2, 30, 30);
  assert.ok(zone.has("3,3") && zone.has("9,10") && !zone.has("12,12"));
  assert.strictEqual(L.traceScore(letter, zone, new Set(["5,5", "5,6", "5,7", "6,8", "4,6"])).ok, true, "most of it, a little wobbly");
  assert.strictEqual(L.traceScore(letter, zone, new Set(["5,5"])).ok, false, "a dot is not a letter");
  const scribble = new Set(letter); for (let x = 15; x < 30; x++) for (let y = 15; y < 30; y++) scribble.add(x + "," + y);
  assert.strictEqual(L.traceScore(letter, zone, scribble).ok, false, "scribbling everywhere does not count");
  assert.strictEqual(L.traceScore(letter, zone, new Set()).ok, false);
});

/* ---------- Fruit Smash ---------- */
test("Fruit Smash finds groups, drops tiles, closes columns and knows when it is over", () => {
  // 3 x 3, rows top to bottom
  const g = [0, 1, 1,
             0, 1, 2,
             0, 2, 2];
  assert.deepStrictEqual(Smash.groupAt(g, 3, 3, 0).sort(), [0, 3, 6]);
  assert.deepStrictEqual(Smash.groupAt(g, 3, 3, 1).sort(), [1, 2, 4]);
  const after = Smash.clearGroup(g, 3, 3, [0, 3, 6]);
  assert.deepStrictEqual(after, [1, 1, null,
                                 1, 2, null,
                                 2, 2, null], "empty column closes to the left");
  assert.deepStrictEqual(Smash.clearGroup([1, 0, 2, 0], 2, 2, [2]), [null, 0, 1, 0], "tiles fall down");
  assert.strictEqual(Smash.hasMoves([0, 1, 1, 0], 2, 2), false);
  assert.strictEqual(Smash.hasMoves([0, 0, 1, 2], 2, 2), true);
  assert.strictEqual(Smash.points(1), 0); assert.strictEqual(Smash.points(4), 12);
  assert.strictEqual(Smash.tilesLeft(after), 6);
  let n = 0, grid = Smash.newGrid(6, 7, 3);
  while (Smash.hasMoves(grid, 6, 7) && n++ < 200) {
    const i = grid.findIndex((_, j) => Smash.groupAt(grid, 6, 7, j).length >= 2);
    grid = Smash.clearGroup(grid, 6, 7, Smash.groupAt(grid, 6, 7, i));
  }
  assert.ok(n < 200, "every game ends");
});

/* ---------- Snap ---------- */
test("Snap decks always have snaps, and a times fact snaps with its answer", () => {
  for (const bank of ["a", "b"]) for (let i = 0; i < 200; i++) {
    const d = Snap.makeDeck(bank);
    assert.strictEqual(d.length, 16);
    assert.ok(d.every(c => c.face && c.v != null));
  }
  assert.ok(Snap.isSnap({ face: "3 × 4", v: 12 }, { face: "12", v: 12 }));
  assert.ok(!Snap.isSnap({ face: "🐶", v: 0 }, { face: "🐱", v: 1 }));
  assert.strictEqual(Snap.snapsIn([{ v: 1 }, { v: 1 }, { v: 2 }, { v: 2 }]), 2);
});

/* ---------- stories ---------- */
test("stories: 3 or 4 per bank, short questions, one right answer each", () => {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(PUB, "js/learn/stories-data.js"), "utf8"), ctx);
  const ST = ctx.window.PT_STORIES;
  for (const bank of ["a", "b"]) {
    assert.ok(ST[bank].length >= 3 && ST[bank].length <= 4);
    for (const s of ST[bank]) {
      assert.match(s.id, /^[a-z0-9-]+$/);
      assert.ok(s.text.length >= 3 && s.qs.length >= 1 && s.qs.length <= 2);
      for (const q of s.qs) {
        assert.ok(q[0].length < 120, q[0]);
        const opts = q.slice(1).map(o => (Array.isArray(o) ? o[1] : o));
        assert.ok(opts.length >= 3 && new Set(opts).size === opts.length, q[0]);
        if (bank === "a") assert.ok(q.slice(1).every(Array.isArray), "picture answers for Terry");
      }
    }
  }
});
