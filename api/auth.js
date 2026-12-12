// Passwords, tokens and lockouts. Picture sequences and the PIN are stored only as salted PBKDF2
// hashes (Web Crypto, so the same code runs in Cloudflare Workers and in Node).
import { PICTURE_IDS } from "./generated.js";

export const SETTINGS = {
  iterations: 10000,              // kept low: the free plan allows ~10 ms CPU per request
  childTokenDays: 30,
  parentTokenMinutes: 60,
  maxWrongTries: 5,
  wrongTryWindowMinutes: 10,
  lockMinutes: 10
};
const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const b64url = bytes => b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function randomSalt() { return b64(crypto.getRandomValues(new Uint8Array(16))); }

export async function hashSecret(secret, salt, iterations = SETTINGS.iterations) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations }, key, 256);
  return b64(bits);
}

/** Compare two strings without stopping at the first difference. */
export function sameText(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function makeRecord(secret) {
  const salt = randomSalt();
  return { hash: await hashSecret(secret, salt), salt, iterations: SETTINGS.iterations };
}
export async function matches(secret, rec) {
  return !!rec && sameText(await hashSecret(secret, rec.salt, rec.iterations), rec.hash);
}

export const pictureSecret = (child, pictures) => `${child}:${pictures.join(",")}`;
export const validChild = c => c === "a" || c === "b";
export const validPictures = p => Array.isArray(p) && p.length === 3 && p.every(x => PICTURE_IDS.includes(x));
export const validPin = p => typeof p === "string" && /^\d{4}$/.test(p);

async function sha256(text) { return b64(await crypto.subtle.digest("SHA-256", enc.encode(text))); }

/** Make a token for `who` ("a", "b" or "parent"). Only its SHA-256 is stored. */
export async function issueToken(store, who, now) {
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const life = who === "parent" ? SETTINGS.parentTokenMinutes * MIN : SETTINGS.childTokenDays * DAY;
  const expires = now + life;
  await store.addToken(await sha256(token), who, expires);
  return { token, expires: new Date(expires).toISOString() };
}

/** Who a request's bearer token belongs to ("a", "b", "parent"), or null. */
export async function tokenOwner(store, request, now) {
  const m = /^Bearer\s+(\S+)$/.exec(request.headers.get("Authorization") || "");
  if (!m) return null;
  const row = await store.getToken(await sha256(m[1]), now);
  return row ? row.who : null;
}

/* ---------- lockout: 5 wrong tries in 10 minutes locks that key for 10 minutes ---------- */
export async function isLocked(store, key, now) {
  const until = await store.getLock(key);
  return until && until > now ? Math.ceil((until - now) / 1000) : 0;
}
export async function wrongTry(store, key, now) {
  await store.addFailure(key, now);
  const n = await store.countFailures(key, now - SETTINGS.wrongTryWindowMinutes * MIN);
  if (n >= SETTINGS.maxWrongTries) {
    await store.setLock(key, now + SETTINGS.lockMinutes * MIN);
    await store.clearFailures(key);
  }
}
export async function rightTry(store, key) { await store.clearFailures(key); }
