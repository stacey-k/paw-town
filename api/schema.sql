-- Paw Town D1 database (contracts/api.md). The Worker also creates these tables on its first
-- request, so running this file by hand is optional. Holds first names only inside saves,
-- salted picture/PIN hashes, saves, daily backups and family settings. No emails, no IPs.
CREATE TABLE IF NOT EXISTS family (id INTEGER PRIMARY KEY CHECK (id = 1), settings TEXT NOT NULL, pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL, iterations INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS pictures (child TEXT PRIMARY KEY, hash TEXT NOT NULL, salt TEXT NOT NULL, iterations INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tokens (hash TEXT PRIMARY KEY, who TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS saves (child TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL, written_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS backups (child TEXT NOT NULL, day TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (child, day));
CREATE TABLE IF NOT EXISTS failures (key TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS failures_key ON failures (key, at);
CREATE TABLE IF NOT EXISTS locks (key TEXT PRIMARY KEY, until INTEGER NOT NULL);
