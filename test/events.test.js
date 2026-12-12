"use strict";
// Christmas event engine (workstream X): dates, day numbers, presents and the grown-up date preview.
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const fs = require("node:fs");

const E = require(path.join(__dirname, "../public/js/events/engine.js"));
const xmas = JSON.parse(fs.readFileSync(path.join(__dirname, "../content/events/christmas-2026.json"), "utf8"));
const blank = () => ({ events: {} });

test("the event is active on its first and last day and not outside", () => {
  assert.equal(E.findActive([xmas], "2026-12-24"), null);
  assert.equal(E.findActive([xmas], "2026-12-25").id, "christmas-2026");
  assert.equal(E.findActive([xmas], "2027-01-05").id, "christmas-2026");
  assert.equal(E.findActive([xmas], "2027-01-06"), null);
  assert.equal(E.findActive([], "2026-12-25"), null);
});

test("day number counts from 1 on the start day, across the new year, and is 0 outside", () => {
  assert.equal(E.dayNumberOf(xmas, "2026-12-25"), 1);
  assert.equal(E.dayNumberOf(xmas, "2026-12-31"), 7);
  assert.equal(E.dayNumberOf(xmas, "2027-01-01"), 8);
  assert.equal(E.dayNumberOf(xmas, "2027-01-05"), 12);
  assert.equal(E.dayNumberOf(xmas, "2026-12-24"), 0);
  assert.equal(E.dayNumberOf(null, "2026-12-25"), 0);
});

test("the coming-soon countdown runs in the 7 days before the start only", () => {
  assert.equal(E.findSoon([xmas], "2026-12-17"), null);
  assert.equal(E.findSoon([xmas], "2026-12-18").daysLeft, 7);
  assert.equal(E.findSoon([xmas], "2026-12-24").daysLeft, 1);
  assert.equal(E.findSoon([xmas], "2026-12-25"), null);
});

test("a present opens once per child per day", () => {
  const s = blank();
  const prize = E.markClaimed(s, xmas, "2026-12-25", "2026-12-25");
  assert.deepEqual(prize, { coins: 25, items: ["hat:santa"] });
  assert.equal(E.markClaimed(s, xmas, "2026-12-25", "2026-12-25"), null, "second open is refused");
  assert.deepEqual(s.events["christmas-2026"].claimed, ["2026-12-25"]);
  const other = blank();
  assert.ok(E.markClaimed(other, xmas, "2026-12-25", "2026-12-25"), "the other child still gets theirs");
});

test("future presents wait for their day", () => {
  const s = blank();
  assert.equal(E.markClaimed(s, xmas, "2026-12-26", "2026-12-25"), null);
  assert.equal(E.markClaimed(s, xmas, "2026-12-20", "2026-12-25"), null, "not a day of the event");
  const states = E.presentStates(xmas, s, "2026-12-25");
  assert.equal(states.length, 12);
  assert.equal(states[0].state, "ready");
  assert.ok(states[0].isToday);
  assert.ok(states.slice(1).every(p => p.state === "wait"));
});

test("missed days stay openable later, so nothing is lost", () => {
  const s = blank();
  E.markClaimed(s, xmas, "2026-12-25", "2026-12-25");
  // away for three days, back on the 29th: 26, 27, 28 and 29 are all ready
  assert.equal(E.readyCount(xmas, s, "2026-12-29"), 4);
  assert.ok(E.markClaimed(s, xmas, "2026-12-26", "2026-12-29"));
  assert.ok(E.markClaimed(s, xmas, "2026-12-29", "2026-12-29"));
  assert.equal(E.readyCount(xmas, s, "2026-12-29"), 2);
});

test("the Christmas tile stays for catch-up after the end, only while presents wait", () => {
  const s = blank();
  assert.equal(E.showTile(xmas, s, "2026-12-24"), false);
  assert.equal(E.showTile(xmas, s, "2027-01-05"), true);
  assert.equal(E.showTile(xmas, s, "2027-01-10"), true, "unopened presents keep it");
  assert.equal(E.showTile(xmas, s, "2027-01-30"), false, "catch-up window over");
  xmas.days.forEach(d => E.markClaimed(s, xmas, d.day, "2027-01-10"));
  assert.equal(E.showTile(xmas, s, "2027-01-10"), false, "all opened");
});

test("the ?date= preview is read only when it is a real date", () => {
  assert.equal(E.parseDateParam("?date=2026-12-25"), "2026-12-25");
  assert.equal(E.parseDateParam("?x=1&date=2027-01-05"), "2027-01-05");
  assert.equal(E.parseDateParam(""), null);
  assert.equal(E.parseDateParam(undefined), null);
  assert.equal(E.parseDateParam("?date="), null);
  assert.equal(E.parseDateParam("?date=2026-02-30"), null);
  assert.equal(E.parseDateParam("?date=25-12-2026"), null);
  assert.equal(E.parseDateParam("?date=tomorrow"), null);
});

test("the preview clock says the chosen day and keeps ticking", () => {
  let real = new Date(2026, 11, 12, 9, 30, 0).getTime();
  const clock = E.shiftedClock("2026-12-25", () => new Date(real));
  const d = clock();
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2026, 11, 25, 9]);
  real += 3 * 3600000;
  assert.equal(clock().getHours(), 12);
});

test("opening through PT gives the coins and items to the playing child only", () => {
  const mem = {};
  globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  globalThis.PawSave = require(path.join(__dirname, "../public/js/save-v2.js"));
  const p = path.join(__dirname, "../public/js/shell.js");
  delete require.cache[p];
  const PT = require(p);
  PT.loadSaves();
  PT.content.events = [xmas];
  PT.now = () => new Date(2026, 11, 25, 8, 0, 0);
  const api = E.bind(PT);
  assert.equal(api.active().id, "christmas-2026");
  assert.equal(api.dayNumber(), 1);
  PT.child = "a";
  assert.ok(api.open(xmas, "2026-12-25"));
  assert.equal(api.open(xmas, "2026-12-25"), null);
  assert.equal(PT.saves.a.coins, 25);
  assert.equal(PT.saves.a.inventory["hat:santa"], 1);
  assert.equal(PT.saves.b.coins, 0);
  assert.deepEqual(JSON.parse(mem["paw-town-v2"]).saves.a.events["christmas-2026"].claimed, ["2026-12-25"]);
});
