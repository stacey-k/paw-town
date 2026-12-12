// The storage interface: every database read and write goes through here, written for Cloudflare D1.
// Tests run the same code against a fake D1 built on Node's in-memory SQLite (api/dev/fake-d1.js).
import { SCHEMA_SQL } from "./generated.js";

const ready = new WeakSet();
const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };

export function makeStore(db) {
  const one = (sql, ...args) => db.prepare(sql).bind(...args).first();
  const all = async (sql, ...args) => (await db.prepare(sql).bind(...args).all()).results || [];
  const run = (sql, ...args) => db.prepare(sql).bind(...args).run();

  return {
    /** Create the tables the first time this database is used (cheap: IF NOT EXISTS). */
    async ensure() {
      if (ready.has(db)) return;
      await db.batch(SCHEMA_SQL.map(s => db.prepare(s)));
      ready.add(db);
    },

    /* family settings and PIN */
    async getFamily() {
      const r = await one("SELECT settings, pin_hash, pin_salt, iterations FROM family WHERE id = 1");
      return r ? { settings: parse(r.settings), pin: { hash: r.pin_hash, salt: r.pin_salt, iterations: r.iterations } } : null;
    },
    async createFamily(settings, pin, now) {
      const r = await run("INSERT INTO family (id, settings, pin_hash, pin_salt, iterations, updated_at) VALUES (1, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING",
        JSON.stringify(settings), pin.hash, pin.salt, pin.iterations, now);
      return r.meta.changes === 1;
    },
    setFamilySettings: (settings, now) => run("UPDATE family SET settings = ?, updated_at = ? WHERE id = 1", JSON.stringify(settings), now),
    setPin: (pin, now) => run("UPDATE family SET pin_hash = ?, pin_salt = ?, iterations = ?, updated_at = ? WHERE id = 1", pin.hash, pin.salt, pin.iterations, now),

    /* picture passwords */
    getPictures: child => one("SELECT hash, salt, iterations FROM pictures WHERE child = ?", child),
    setPictures: (child, rec) => run("INSERT INTO pictures (child, hash, salt, iterations) VALUES (?, ?, ?, ?) ON CONFLICT (child) DO UPDATE SET hash = excluded.hash, salt = excluded.salt, iterations = excluded.iterations",
      child, rec.hash, rec.salt, rec.iterations),

    /* tokens (only their hashes) */
    addToken: (hash, who, expires) => run("INSERT INTO tokens (hash, who, expires) VALUES (?, ?, ?)", hash, who, expires),
    getToken: (hash, now) => one("SELECT who, expires FROM tokens WHERE hash = ? AND expires > ?", hash, now),
    pruneTokens: now => run("DELETE FROM tokens WHERE expires <= ?", now),
    dropTokens: who => run("DELETE FROM tokens WHERE who = ?", who),

    /* saves and backups */
    async getSave(child) {
      const r = await one("SELECT data, updated_at, written_at FROM saves WHERE child = ?", child);
      return r ? { data: parse(r.data), updatedAt: r.updated_at, writtenAt: r.written_at } : null;
    },
    putSave: (child, data, updatedAt, now) => run("INSERT INTO saves (child, data, updated_at, written_at) VALUES (?, ?, ?, ?) ON CONFLICT (child) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, written_at = excluded.written_at",
      child, JSON.stringify(data), updatedAt, now),
    addBackup: (child, day, data) => run("INSERT INTO backups (child, day, data) VALUES (?, ?, ?) ON CONFLICT (child, day) DO NOTHING", child, day, JSON.stringify(data)),
    pruneBackups: (child, oldestDay) => run("DELETE FROM backups WHERE child = ? AND day < ?", child, oldestDay),
    listBackups: async child => (await all("SELECT day FROM backups WHERE child = ? ORDER BY day DESC", child)).map(r => r.day),
    async getBackup(child, day) {
      const r = await one("SELECT data FROM backups WHERE child = ? AND day = ?", child, day);
      return r ? parse(r.data) : null;
    },

    /* wrong tries and lockouts */
    addFailure: (key, now) => run("INSERT INTO failures (key, at) VALUES (?, ?)", key, now),
    countFailures: async (key, since) => (await one("SELECT COUNT(*) AS n FROM failures WHERE key = ? AND at > ?", key, since)).n,
    clearFailures: key => run("DELETE FROM failures WHERE key = ?", key),
    getLock: async key => { const r = await one("SELECT until FROM locks WHERE key = ?", key); return r ? r.until : 0; },
    setLock: (key, until) => run("INSERT INTO locks (key, until) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET until = excluded.until", key, until)
  };
}
