"use strict";
/* Paw Town events engine (workstream X). Finds the event that is on today, works out which day of
   it we are on, and opens daily presents. Other workstreams use window.PTEvents:
     PTEvents.active()     the event object from content/events/ that is on today, or null
     PTEvents.dayNumber()  1 on the first day of the active event, 0 when none is on
   The town map can read PTEvents.active().mapSkin; shops can add PTEvents.active().shopItems.
   Grown-up preview: add ?date=2026-12-25 to the address to pretend it is that day. */
(function (root) {
  const DAY_MS = 86400000;

  /** Event settings in one place (CLAUDE.md: economy and limits live in one object). */
  const SETTINGS = {
    soonDays: 7,          // the "coming soon" countdown tile shows this many days before the start
    catchUpDays: 14,      // after the end, unopened presents can still be opened for this many days
    fallbackEmoji: { food: "🍽️", toy: "🧸", furn: "🛋️", paint: "🎨", hat: "🎩", eyes: "👓", extra: "🎀", room: "🏖️", petpet: "🐣", book: "📖", card: "🃏" }
  };

  /* ---------- dates as "YYYY-MM-DD" strings ---------- */
  const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  /** Day number since 1970 for a "YYYY-MM-DD" string, or NaN if it is not a real date. */
  function dayIndex(day) {
    const m = DAY_RE.exec(String(day || ""));
    if (!m) return NaN;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(t);
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return NaN;
    return Math.round(t / DAY_MS);
  }
  /** Whole days from a to b ("YYYY-MM-DD"); positive when b is later. */
  const daysBetween = (a, b) => dayIndex(b) - dayIndex(a);

  /**
   * Read the grown-up preview date from a URL query string such as "?date=2026-12-25".
   * Returns the "YYYY-MM-DD" string, or null when there is none or it is not a real date.
   */
  function parseDateParam(search) {
    let v = null;
    try { v = new URLSearchParams(String(search || "")).get("date"); } catch (e) { return null; }
    if (!v) return null;
    v = v.trim();
    return Number.isFinite(dayIndex(v)) ? v : null;
  }

  /**
   * A replacement clock that says it is `day` (local time) while still ticking from the real time of day.
   * realNow is passed in so tests can fix it.
   */
  function shiftedClock(day, realNow = () => new Date()) {
    const m = DAY_RE.exec(day);
    const start = realNow();
    const target = new Date(+m[1], +m[2] - 1, +m[3], start.getHours(), start.getMinutes(), start.getSeconds());
    const offset = target.getTime() - start.getTime();
    return () => new Date(realNow().getTime() + offset);
  }

  /* ---------- pure event logic (tested in test/events.test.js) ---------- */
  /** True when `today` is between the event's start and end, both days included. */
  const isOn = (ev, today) => !!ev && dayIndex(today) >= dayIndex(ev.start) && dayIndex(today) <= dayIndex(ev.end);

  /** The event on `today`, or null. If two overlap, the one that started latest wins. */
  function findActive(events, today) {
    const on = (events || []).filter(ev => isOn(ev, today));
    on.sort((x, y) => dayIndex(y.start) - dayIndex(x.start));
    return on[0] || null;
  }

  /** The next event to start within `within` days after `today`, with how many days to go, or null. */
  function findSoon(events, today, within = SETTINGS.soonDays) {
    let best = null;
    for (const ev of events || []) {
      const left = daysBetween(today, ev.start);
      if (left >= 1 && left <= within && (!best || left < best.daysLeft)) best = { event: ev, daysLeft: left };
    }
    return best;
  }

  /** 1 on the event's first day, 2 on the next, and so on; 0 when the event is not on. */
  const dayNumberOf = (ev, today) => (isOn(ev, today) ? daysBetween(ev.start, today) + 1 : 0);

  /** The days (from ev.days) a save has already opened. */
  function claimedDays(save, ev) {
    const p = save && save.events && save.events[ev.id];
    return p && Array.isArray(p.claimed) ? p.claimed : [];
  }

  /**
   * The state of each present: "opened", "ready" (today or a missed day, can be opened now) or "wait".
   * Missed days stay "ready" so nothing is lost.
   */
  function presentStates(ev, save, today) {
    const got = claimedDays(save, ev);
    const t = dayIndex(today);
    return ev.days.map((d, i) => ({
      n: i + 1, day: d.day, prize: d.prize, isToday: d.day === today,
      state: got.includes(d.day) ? "opened" : dayIndex(d.day) <= t ? "ready" : "wait"
    }));
  }

  /** Can this present be opened now? */
  function canOpen(ev, save, day, today) {
    const p = presentStates(ev, save, today).find(x => x.day === day);
    return !!p && p.state === "ready";
  }

  /** Presents ready to open now (today's and any missed). */
  const readyCount = (ev, save, today) => presentStates(ev, save, today).filter(p => p.state === "ready").length;

  /** Should the Christmas tile show? While the event is on, and in the catch-up days after while presents wait. */
  function showTile(ev, save, today) {
    if (!ev) return false;
    if (isOn(ev, today)) return true;
    const after = daysBetween(ev.end, today);
    return after >= 1 && after <= SETTINGS.catchUpDays && readyCount(ev, save, today) > 0;
  }

  /** The event whose presents this child can open now: the active one, or one in its catch-up days. */
  function eventForTile(events, save, today) {
    return findActive(events, today) || (events || []).find(ev => showTile(ev, save, today)) || null;
  }

  /**
   * Mark a present opened in a save object (changes it in place). Returns the prize, or null if it
   * could not be opened (already opened, not yet its day, or not a day of this event).
   */
  function markClaimed(save, ev, day, today) {
    if (!canOpen(ev, save, day, today)) return null;
    save.events = save.events || {};
    const p = save.events[ev.id] || (save.events[ev.id] = { claimed: [] });
    p.claimed.push(day);
    return ev.days.find(d => d.day === day).prize;
  }

  const logic = { SETTINGS, dayIndex, daysBetween, parseDateParam, shiftedClock, isOn, findActive, findSoon,
    dayNumberOf, claimedDays, presentStates, canOpen, readyCount, showTile, eventForTile, markClaimed };

  /* ---------- the game-facing API, bound to PT ---------- */
  function bind(PT) {
    const today = () => PT.today();
    const api = Object.assign({}, logic, {
      active: () => findActive(PT.content.events, today()),
      dayNumber: () => dayNumberOf(findActive(PT.content.events, today()), today()),
      soon: () => (findActive(PT.content.events, today()) ? null : findSoon(PT.content.events, today())),
      forTile: () => eventForTile(PT.content.events, PT.me(), today()),
      presents: ev => presentStates(ev, PT.me(), today()),
      /** Open a present for the playing child: saves the claim, then gives the coins and items. */
      open(ev, day) {
        if (!PT.me() || !canOpen(ev, PT.me(), day, today())) return null;
        let prize = null;
        PT.update(s => { prize = markClaimed(s, ev, day, today()); });
        if (!prize) return null;
        (prize.items || []).forEach(k => PT.give(k, 1));
        if (prize.coins > 0) PT.addCoins(prize.coins, `event:${ev.id}`);
        return prize;
      },
      /** Picture for an item: its emoji, or a stand-in for its kind until art exists. */
      itemEmoji(key) {
        const it = PT.item(key);
        if (it && it.emoji) return it.emoji;
        return SETTINGS.fallbackEmoji[String(key).split(":")[0]] || "🎁";
      },
      itemName: key => (PT.item(key) ? PT.item(key).name : key.split(":")[1].replace(/-/g, " "))
    });
    return api;
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = Object.assign({ bind }, logic); return; }

  /* Browser: the grown-up date preview, then the API. Runs before PT.start (boot.js), so saves and
     the hub already see the preview date. Only replaces PT.now when ?date= is in the address. */
  const PT = root.PT;
  const preview = parseDateParam(root.location && root.location.search);
  if (preview) PT.now = shiftedClock(preview);
  root.PTEvents = bind(PT);
  root.PTEvents.previewDate = preview;
})(typeof window !== "undefined" ? window : globalThis);
