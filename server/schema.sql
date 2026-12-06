-- Studento server schema (D1 / SQLite). Apply: npx wrangler@4.128.0 d1 execute studento-db --remote --file schema.sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS tokens (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  last_used INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tokens_user ON tokens(user_id);
-- One blob per user. Since the encrypted-backup change this is ciphertext only: {"v":2,"box":...,"wrap":...}
-- sealed on the phone (the API refuses anything else); updated_at is the version. Older rows may still
-- hold plaintext until that user next signs in; see the cleanup note in the release report.
CREATE TABLE IF NOT EXISTS user_data (
  user_id INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS schools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_lc TEXT NOT NULL UNIQUE,
  created_by INTEGER,
  created_at INTEGER NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0
);
-- A bell schedule for a school: days = JSON {"Mon":[{period,label,start,end}],...}
CREATE TABLE IF NOT EXISTS schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  days TEXT NOT NULL,
  created_by INTEGER,
  created_at INTEGER NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS schedules_school ON schedules(school_id);
-- Admin kill switches and other settings.
CREATE TABLE IF NOT EXISTS config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- Rate limits: fixed windows per key ("ip:1.2.3.4:signup").
CREATE TABLE IF NOT EXISTS limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
-- Reports on shared content (Apple 1.2): a user flags a school or schedule; the admin reviews.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,          -- 'school' | 'schedule'
  target_id INTEGER NOT NULL,
  target_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  user_id INTEGER,
  status TEXT NOT NULL DEFAULT 'open',   -- 'open' | 'dismissed'
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_status ON reports(status);

-- Schedule share codes (6 chars, 30 days). data is ciphertext {"enc":...}; the key is in the code, never sent.
CREATE TABLE IF NOT EXISTS share_codes (code TEXT PRIMARY KEY, data TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
-- Beta messaging between signed-in users, plus blocks. Also created on first use by the API.
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, from_id INTEGER NOT NULL, to_id INTEGER NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL, read_at INTEGER);
CREATE INDEX IF NOT EXISTS messages_from ON messages(from_id, created_at);
CREATE INDEX IF NOT EXISTS messages_to ON messages(to_id, created_at);
CREATE TABLE IF NOT EXISTS blocks (user_id INTEGER NOT NULL, blocked_id INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, blocked_id));
