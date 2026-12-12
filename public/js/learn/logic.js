"use strict";
/* Paw Town learning rules: the one economy settings object, daily resets, missions, rounds, streaks,
   the arcade coin cap and the time limit. Pure functions on a save (contracts/save.schema.json):
   no DOM and no storage, so they are tested in Node. Screens call them inside PT.update(). Global: PTLearn. */
(function (root) {
  const Bank = root.PTBank || (typeof require !== "undefined" ? require("./questions.js") : null);

  /** Every price, reward and limit for learning and the arcade lives here. */
  const SETTINGS = {
    roundLength: 5,                 // questions in a learning round
    coinsPerRight: 3,               // per answer right first time
    roundBase: 2,                   // just for finishing a round
    perfectBonus: 5,                // all right first time
    levelUpAt: 4, levelDownAt: 1,   // right-first-time counts that move a level
    missionsPerDay: 3,
    missionBonusCoins: 20, missionBonusStars: 3,
    streakCoinsPerDay: 5, streakDaysMax: 5,   // 2 days in a row = 10 coins, capped at 5 days = 25
    storyCoinsPerRight: 4, storyBase: 3,
    traceCoinsPerLetter: 2, traceLettersPerRound: 4, traceBase: 2,
    arcadeDailyCap: 60,             // most coins the arcade pays in one day (school always pays)
    arcadeMaxPerGame: 30, arcadeCoinsPerPoint: 2, arcadeBestBonus: 5,
    puzzleWinCoins: 6, puzzleBestBonus: 4,
    adultHoldSeconds: 3, adultPassMinutes: 10
  };

  /* ---------- dates ---------- */
  const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  function dayBefore(day) {
    const [y, m, d] = day.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, d - 1));
    return t.toISOString().slice(0, 10);
  }

  /* ---------- daily resets ---------- */
  /** New day: zero the arcade coins and minutes played. Returns true if it rolled over. */
  function rollDaily(s, today) {
    if (s.daily.day === today) return false;
    s.daily.day = today; s.daily.arcadeCoins = 0; s.daily.minutesPlayed = 0;
    return true;
  }
  function rollMissions(s, today) {
    if (s.learning.missions.day === today) return false;
    s.learning.missions = { day: today, done: {}, bonus: false };
    return true;
  }

  /* ---------- activities and missions ---------- */
  /** Year 0 to 1 uses the younger bank; Year 2 and up the older one. */
  const bankFor = yearLevel => (yearLevel == null || yearLevel <= 1 ? "a" : "b");

  /** Activities that are not question generators: they open their own screens. */
  const EXTRAS = [
    { id: "story", sub: "stories", ico: "📚", name: "Story time", bl: "Listen to a story, answer a question", levels: false, screen: "story" },
    { id: "trace", sub: "writing", ico: "✍️", name: "Letter tracing", bl: "Trace letters with your finger", levels: false, screen: "trace", banks: ["a"] }
  ];

  /** The activities a child can do: their bank, only the subjects the grown-ups turned on. */
  function activitiesFor(bank, subjects) {
    const on = new Set(subjects && subjects.length ? subjects : ["maths", "spell", "puzzle", "science", "reo"]);
    const acts = Bank.ACTS[bank].filter(a => on.has(a.sub));
    for (const x of EXTRAS) if (on.has(x.sub) && (!x.banks || x.banks.includes(bank))) acts.push(x);
    return acts;
  }

  /** Today's missions: the same three all day, one number, one word and one other activity where possible. */
  function missionsFor(child, day, acts, n = SETTINGS.missionsPerDay) {
    let h = 0;
    for (const ch of day + child) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = k => { h = (h * 1664525 + 1013904223) >>> 0; return (h >>> 8) % k; };
    const groups = [["maths"], ["spell", "stories", "writing"], ["puzzle", "science", "reo"]];
    const out = [];
    for (const g of groups) {
      const pool = acts.filter(a => g.includes(a.sub) && !out.includes(a));
      if (pool.length) out.push(pool[rnd(pool.length)]);
    }
    while (out.length < n) {
      const pool = acts.filter(a => !out.includes(a));
      if (!pool.length) break;
      out.push(pool[rnd(pool.length)]);
    }
    return out.slice(0, n);
  }
  const missionsDone = (s, missions) => missions.length > 0 && missions.every(m => s.learning.missions.done[m.id]);

  /* ---------- answers and rounds ---------- */
  function recordAnswer(s, sub, firstTry) {
    const st = s.learning.stats[sub] = s.learning.stats[sub] || [0, 0];
    st[1]++;
    if (firstTry) st[0]++;
  }

  /** Day streak: playing on consecutive days. Returns bonus coins for today (0 if already counted). */
  function updateStreak(L, today) {
    if (L.lastDay === today) return 0;
    L.streak = L.lastDay && L.lastDay === dayBefore(today) ? L.streak + 1 : 1;
    L.lastDay = today;
    return L.streak > 1 ? SETTINGS.streakCoinsPerDay * Math.min(L.streak, SETTINGS.streakDaysMax) : 0;
  }

  const levelOf = (s, id) => s.learning.levels[id] || 1;

  /** Coins and stars for a finished question round. */
  function roundReward(first, n = SETTINGS.roundLength) {
    const stars = first === n ? 3 : first >= Math.ceil(n / 2) ? 2 : 1;
    const coins = first * SETTINGS.coinsPerRight + SETTINGS.roundBase + (first === n ? SETTINGS.perfectBonus : 0);
    return { stars, coins, perfect: first === n };
  }

  /**
   * A learning activity is finished. Changes the save (levels, counts, missions, streak, stars) and
   * returns { coins, stars, banners, levelUp, perfect, bonus } — the caller pays coins with PT.addCoins.
   * reward: { coins, stars, perfect } from roundReward() or a story or tracing score.
   */
  function finishActivity(s, o) {
    const { act, first, n, reward, today, missions } = o;
    const L = s.learning, banners = [];
    rollMissions(s, today);
    let coins = reward.coins, stars = reward.stars, levelUp = false, bonus = false;
    if (act.levels !== false && first != null) {
      const lv = levelOf(s, act.id);
      if (first >= SETTINGS.levelUpAt && lv < 3) { L.levels[act.id] = lv + 1; levelUp = true; banners.push("Level up! Trickier questions next time."); }
      else if (first <= SETTINGS.levelDownAt && lv > 1) L.levels[act.id] = lv - 1;
    }
    L.rounds++;
    L.count[act.sub] = (L.count[act.sub] || 0) + 1;
    if (reward.perfect) L.count.perfect = (L.count.perfect || 0) + 1;
    L.missions.done[act.id] = true;
    const streakCoins = updateStreak(L, today);
    if (streakCoins) { coins += streakCoins; banners.push(`🔥 ${L.streak} days in a row! +${streakCoins} coins`); }
    if (!L.missions.bonus && missions && missionsDone(s, missions)) {
      L.missions.bonus = true; bonus = true;
      stars += SETTINGS.missionBonusStars; coins += SETTINGS.missionBonusCoins;
      L.count.bonus = (L.count.bonus || 0) + 1;
      banners.push(`All missions done! +${SETTINGS.missionBonusStars} stars and +${SETTINGS.missionBonusCoins} coins`);
    }
    s.stars += stars;
    const stop = L.rounds / 4;
    if (Number.isInteger(stop) && stop < Bank.STOPS.length) { const st = Bank.STOPS[stop]; banners.push(`${st[1]} You reached ${st[0]}! ${st[2]}`); }
    return { coins, stars, banners, levelUp, perfect: !!reward.perfect, bonus, n };
  }

  /* ---------- arcade ---------- */
  /** Coins an arcade game earns before the daily cap. */
  function arcadeCoins(score, isBest) {
    return Math.min(SETTINGS.arcadeMaxPerGame, Math.max(0, score) * SETTINGS.arcadeCoinsPerPoint) + (isBest ? SETTINGS.arcadeBestBonus : 0);
  }
  /** Take up to `coins` from what is left of today's arcade allowance. Returns the coins actually granted. */
  function arcadeGrant(s, coins, today, cap = SETTINGS.arcadeDailyCap) {
    rollDaily(s, today);
    const room = Math.max(0, cap - s.daily.arcadeCoins), c = Math.max(0, Math.min(Math.round(coins), room));
    s.daily.arcadeCoins += c;
    return c;
  }
  const arcadeLeft = (s, today, cap = SETTINGS.arcadeDailyCap) => (s.daily.day === today ? Math.max(0, cap - s.daily.arcadeCoins) : cap);
  /** Record a score. Returns true when it beats an earlier best. */
  function recordBest(s, id, score, lowerIsBetter) {
    if (score == null) return false;
    const best = s.learning.best[id];
    const better = best == null || (lowerIsBetter ? score < best : score > best);
    if (better) s.learning.best[id] = score;
    return better && best != null;
  }
  function gamesLocked(family, s, missions, today) {
    if (!family || !family.lockGamesUntilMissions) return false;
    if (s.learning.missions.day !== today) return missions.length > 0;
    return !missionsDone(s, missions);
  }

  /* ---------- time limit ---------- */
  function addMinutes(s, today, mins = 1) {
    rollDaily(s, today);
    s.daily.minutesPlayed = Math.round(((s.daily.minutesPlayed || 0) + mins) * 100) / 100;
    return s.daily.minutesPlayed;
  }
  const limitFor = (family, child) => (family && family.children && family.children[child] ? family.children[child].dailyMinutes || 0 : 0);
  function minutesToday(s, today) { return s.daily.day === today ? s.daily.minutesPlayed || 0 : 0; }
  function timeUp(family, child, s, today) {
    const lim = limitFor(family, child);
    return lim > 0 && minutesToday(s, today) >= lim;
  }

  /* ---------- tracing ---------- */
  /**
   * Generous tracing check on a grid of cells. letter: cells the letter covers; zone: the letter grown
   * by a cell or two; ink: cells the finger touched. Passes when most of the letter is covered and
   * most of the ink stayed near the letter.
   */
  function traceScore(letter, zone, ink, need = { cover: 0.5, inside: 0.6 }) {
    if (!letter.size || !ink.size) return { cover: 0, inside: 0, ok: false };
    let hit = 0, inside = 0;
    for (const c of letter) if (ink.has(c)) hit++;
    for (const c of ink) if (zone.has(c)) inside++;
    const cover = hit / letter.size, ins = inside / ink.size;
    return { cover, inside: ins, ok: cover >= need.cover && ins >= need.inside };
  }
  /** Grow a set of "x,y" cells by r cells in every direction. */
  function grow(cells, r, w, h) {
    const out = new Set();
    for (const c of cells) {
      const [x, y] = c.split(",").map(Number);
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.add(nx + "," + ny);
      }
    }
    return out;
  }

  const api = { SETTINGS, EXTRAS, isDay, dayBefore, rollDaily, rollMissions, bankFor, activitiesFor, missionsFor, missionsDone,
    recordAnswer, updateStreak, levelOf, roundReward, finishActivity, arcadeCoins, arcadeGrant, arcadeLeft, recordBest, gamesLocked,
    addMinutes, limitFor, minutesToday, timeUp, traceScore, grow };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PTLearn = api;
})(typeof window !== "undefined" ? window : globalThis);
