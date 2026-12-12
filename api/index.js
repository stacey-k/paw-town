// Paw Town save API: a Cloudflare Worker for /api/* (contracts/api.md). Everything else is the game
// itself, served from public/ as static assets (wrangler.toml). handle() takes the clock as an
// argument so tests can move time forward.
import { SAVE_SCHEMA, FAMILY_SCHEMA } from "./generated.js";
import { check } from "./schema-check.js";
import { makeStore } from "./store.js";
import * as auth from "./auth.js";

export const LIMITS = { saveEveryMs: 5000, backupDays: 14, maxBodyBytes: 1000000, futureSlackMs: 10 * 60 * 1000 };
const DAY = 24 * 60 * 60 * 1000;

export function defaultFamily() {
  const subjects = ["maths", "spell", "puzzle", "science", "reo"];
  return { version: 1, sound: true, lockGamesUntilMissions: false,
    children: { a: { dailyMinutes: 0, subjects, yearLevel: 1 }, b: { dailyMinutes: 0, subjects, yearLevel: 3 } },
    gifts: { maxCoinsPerDay: 50, approveOver: 100 } };
}

const json = (status, body, extra = {}) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
const fail = (status, error, more = {}) => json(status, { error, ...more });
const dayOf = ms => new Date(ms).toISOString().slice(0, 10);

async function readBody(request) {
  const text = await request.text();
  if (text.length > LIMITS.maxBodyBytes) return { error: fail(413, "too-big") };
  try { const v = JSON.parse(text); return v && typeof v === "object" && !Array.isArray(v) ? { body: v } : { error: fail(400, "bad-json") }; }
  catch (e) { return { error: fail(400, "bad-json") }; }
}

/* ---------- handlers: each gets { request, env, store, now, who, body } ---------- */
async function health({ env, store }) {
  return json(200, { app: "paw-town", api: 1, setup: !!(await store.getFamily()), setupCode: !!env.SETUP_CODE });
}

async function setup({ env, store, now, body }) {
  if (await auth.isLocked(store, "setup", now)) return fail(429, "locked");
  if (env.SETUP_CODE && !auth.sameText(String(body.code || ""), String(env.SETUP_CODE))) {
    await auth.wrongTry(store, "setup", now);
    return fail(403, "wrong-setup-code");
  }
  const pics = body.pictures || {};
  if (!auth.validPin(body.pin)) return fail(400, "bad-pin");
  if (!auth.validPictures(pics.a) || !auth.validPictures(pics.b)) return fail(400, "bad-pictures");
  if (!(await store.createFamily(defaultFamily(), await auth.makeRecord(body.pin), now))) return fail(409, "already-set-up");
  for (const c of ["a", "b"]) await store.setPictures(c, await auth.makeRecord(auth.pictureSecret(c, pics[c])));
  const t = await auth.issueToken(store, "parent", now);
  return json(200, { parentToken: t.token, expires: t.expires });
}

async function signIn({ store, now, body }) {
  const child = body.child;
  if (!auth.validChild(child)) return fail(400, "bad-child");
  const key = `signin:${child}`, wait = await auth.isLocked(store, key, now);
  if (wait) return fail(429, "locked", { retryAfter: wait });
  const rec = await store.getPictures(child);
  if (!rec) return fail(409, "not-set-up");
  if (!auth.validPictures(body.pictures) || !(await auth.matches(auth.pictureSecret(child, body.pictures), rec))) {
    await auth.wrongTry(store, key, now);
    return fail(401, "wrong-pictures");
  }
  await auth.rightTry(store, key);
  await store.pruneTokens(now);
  return json(200, await auth.issueToken(store, child, now));
}

async function parentSignIn({ store, now, body }) {
  const wait = await auth.isLocked(store, "parent", now);
  if (wait) return fail(429, "locked", { retryAfter: wait });
  const fam = await store.getFamily();
  if (!fam) return fail(409, "not-set-up");
  if (!auth.validPin(body.pin) || !(await auth.matches(body.pin, fam.pin))) {
    await auth.wrongTry(store, "parent", now);
    return fail(401, "wrong-pin");
  }
  await auth.rightTry(store, "parent");
  const t = await auth.issueToken(store, "parent", now);
  return json(200, { parentToken: t.token, expires: t.expires });
}

async function getSave({ store, who }) {
  const row = await store.getSave(who);
  return row ? json(200, row.data) : fail(404, "no-save");
}

async function putSave({ store, now, who, body }) {
  const problems = check(SAVE_SCHEMA, body);
  if (problems.length) return fail(400, "bad-save", { problems: problems.slice(0, 20) });
  if (body.child !== who) return fail(400, "wrong-child");
  const when = Date.parse(body.updatedAt);
  if (!Number.isFinite(when)) return fail(400, "bad-save", { problems: ["$.updatedAt: not a date"] });
  if (when > now + LIMITS.futureSlackMs) body.updatedAt = new Date(now).toISOString();   // a fast clock must not win forever
  const old = await store.getSave(who);
  if (old) {
    const oldWhen = Date.parse(old.updatedAt);
    if (when === oldWhen) return json(200, { updatedAt: old.updatedAt });
    if (when < oldWhen) return fail(409, "stale", { updatedAt: old.updatedAt, save: old.data });
    const since = now - old.writtenAt;
    if (since < LIMITS.saveEveryMs) return fail(429, "too-soon", { retryAfter: Math.ceil((LIMITS.saveEveryMs - since) / 1000) });
  }
  await keepBackup(store, who, old ? old.data : body, now);
  await store.putSave(who, body, body.updatedAt, now);
  return json(200, { updatedAt: body.updatedAt });
}

/** One backup per child per day (the save as it stood at that day's first write), kept 14 days. */
async function keepBackup(store, child, data, now) {
  await store.addBackup(child, dayOf(now), data);
  await store.pruneBackups(child, dayOf(now - (LIMITS.backupDays - 1) * DAY));
}

async function getFamily({ store }) {
  const fam = await store.getFamily();
  return fam ? json(200, fam.settings) : fail(409, "not-set-up");
}

async function putFamily({ store, now, body }) {
  const problems = check(FAMILY_SCHEMA, body);
  if (problems.length) return fail(400, "bad-family", { problems: problems.slice(0, 20) });
  await store.setFamilySettings(body, now);
  return json(200, { ok: true });
}

async function resetPictures({ store, body }) {
  if (!auth.validChild(body.child)) return fail(400, "bad-child");
  if (!auth.validPictures(body.pictures)) return fail(400, "bad-pictures");
  await store.setPictures(body.child, await auth.makeRecord(auth.pictureSecret(body.child, body.pictures)));
  await store.dropTokens(body.child);
  return json(200, { ok: true });
}

async function changePin({ store, now, body }) {
  if (!auth.validPin(body.pin)) return fail(400, "bad-pin");
  await store.setPin(await auth.makeRecord(body.pin), now);
  return json(200, { ok: true });
}

async function listBackups({ store, request }) {
  const child = new URL(request.url).searchParams.get("child");
  if (!auth.validChild(child)) return fail(400, "bad-child");
  return json(200, { child, days: await store.listBackups(child) });
}

async function restoreBackup({ store, now, body }) {
  if (!auth.validChild(body.child)) return fail(400, "bad-child");
  const data = await store.getBackup(body.child, String(body.day || ""));
  if (!data) return fail(404, "no-backup");
  data.updatedAt = new Date(now).toISOString();          // newer than every device, so it wins
  await store.putSave(body.child, data, data.updatedAt, now);
  return json(200, { updatedAt: data.updatedAt });
}

/* ---------- routing ---------- */
const KIDS = ["a", "b"], ANYONE = ["a", "b", "parent"], PARENT = ["parent"];
const ROUTES = {
  "GET /api/health": [health], "POST /api/setup": [setup, null, true],
  "POST /api/signin": [signIn, null, true], "POST /api/parent": [parentSignIn, null, true],
  "GET /api/save": [getSave, KIDS], "PUT /api/save": [putSave, KIDS, true],
  "GET /api/family": [getFamily, ANYONE], "PUT /api/family": [putFamily, PARENT, true],
  "POST /api/parent/pictures": [resetPictures, PARENT, true], "POST /api/parent/pin": [changePin, PARENT, true],
  "GET /api/parent/backups": [listBackups, PARENT], "POST /api/parent/restore": [restoreBackup, PARENT, true]
};

export async function handle(request, env, now = Date.now()) {
  const url = new URL(request.url);
  const route = ROUTES[`${request.method} ${url.pathname}`];
  if (!route) return ROUTES[`GET ${url.pathname}`] || ROUTES[`POST ${url.pathname}`] || ROUTES[`PUT ${url.pathname}`]
    ? fail(405, "method-not-allowed") : fail(404, "not-found");
  const [fn, allowed, hasBody] = route;
  try {
    const store = makeStore(env.DB);
    await store.ensure();
    let who = null, body = null;
    if (allowed) {
      who = await auth.tokenOwner(store, request, now);
      if (!who || !allowed.includes(who)) return fail(401, "sign-in-needed");
    }
    if (hasBody) { const r = await readBody(request); if (r.error) return r.error; body = r.body; }
    return await fn({ request, env, store, now, who, body });
  } catch (e) {
    console.error("paw-town api", e && e.stack || e);
    return fail(500, "server");
  }
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handle(request, env);
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not found", { status: 404 });
  }
};
