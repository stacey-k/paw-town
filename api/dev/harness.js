// Shared bits for the API tests: a fresh Worker with a fake D1, a clock, and request shortcuts.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { handle } from "../index.js";
import { fakeD1 } from "./fake-d1.js";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const load = rel => JSON.parse(readFileSync(path.join(root, rel), "utf8"));
export const T0 = Date.parse("2026-12-20T09:00:00Z");
export const MIN = 60000, DAY = 24 * 60 * MIN;
export const PICS = { a: ["moon", "apple", "boat"], b: ["star", "star", "cake"] };

export function world(env = {}) {
  const w = { env: { DB: fakeD1(), ...env }, now: T0 };
  w.call = async (method, url, body, token) => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const r = await handle(new Request(`http://paw.test${url}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), w.env, w.now);
    const text = await r.text();
    return { status: r.status, body: text ? JSON.parse(text) : null };
  };
  w.tick = ms => { w.now += ms; };
  w.setup = async () => (await w.call("POST", "/api/setup", { pin: "2512", pictures: PICS })).body.parentToken;
  w.signIn = async (child = "a") => (await w.call("POST", "/api/signin", { child, pictures: PICS[child] })).body.token;
  return w;
}

export function saveFor(child, updatedAt, coins = 10) {
  const s = load("contracts/examples/save.v2.example.json");
  s.child = child; s.coins = coins; s.updatedAt = updatedAt;
  return s;
}
export const iso = ms => new Date(ms).toISOString();
