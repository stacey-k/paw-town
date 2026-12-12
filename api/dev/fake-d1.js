// A stand-in for Cloudflare D1 built on Node's own SQLite (node:sqlite), so the real SQL in
// api/store.js runs in tests and in the local dev server. Same calls as D1: prepare().bind()
// .first()/.all()/.run(), and batch(). Pass ":memory:" (default) or a file path.
import { DatabaseSync } from "node:sqlite";

export function fakeD1(file = ":memory:") {
  const db = new DatabaseSync(file);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async first(col) { const r = db.prepare(sql).get(...args); return r ? (col ? r[col] : { ...r }) : null; },
    async all() { return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true, meta: {} }; },
    async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
    _exec() { return db.prepare(sql).run(...args); }
  });
  return {
    prepare: sql => stmt(sql),
    async batch(list) {
      db.exec("BEGIN");
      try { const out = list.map(s => ({ success: true, meta: { changes: Number(s._exec().changes) } })); db.exec("COMMIT"); return out; }
      catch (e) { db.exec("ROLLBACK"); throw e; }
    },
    async exec(sql) { db.exec(sql); return { count: 1 }; },
    close: () => db.close()
  };
}
