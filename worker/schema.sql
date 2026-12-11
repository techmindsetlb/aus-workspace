-- Run with: npx wrangler d1 execute abbass-workspace --file schema.sql
-- (adds user accounts + shared boards on top of the existing workspaces table)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  email TEXT,
  verified INTEGER DEFAULT 0,
  twofa_secret TEXT,
  pending_twofa_secret TEXT,
  pass_iterations INTEGER,
  created_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  device TEXT,
  last_seen INTEGER,
  session_id TEXT,
  expires_at INTEGER
);

CREATE UNIQUE INDEX IF NOT EXISTS sessions_session_id_unique ON sessions(session_id) WHERE session_id IS NOT NULL;

-- One-time tokens: email verification, password reset, 2FA login step.
CREATE TABLE IF NOT EXISTS auth_tokens (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  purpose TEXT NOT NULL,
  origin TEXT,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- Existing databases: the worker adds these columns automatically at runtime
-- (verified, twofa_secret on users; device, last_seen on sessions).

-- One row per board. board_id is the stable id stored inside the board JSON
-- and is globally unique (the worker looks boards up by board_id alone).
-- Optimistic concurrency per board (updated_at guard).
CREATE TABLE IF NOT EXISTS boards (
  board_id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
-- Older databases were created with PRIMARY KEY (board_id, owner_id);
-- this index enforces the same uniqueness there (the worker also creates it).
CREATE UNIQUE INDEX IF NOT EXISTS boards_board_id_unique ON boards(board_id);

-- Who a board is shared with (shared_with = target username).
-- role: 'editor' (can edit cards/lists) or 'viewer' (read-only).
CREATE TABLE IF NOT EXISTS board_shares (
  board_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  shared_with TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'editor',
  PRIMARY KEY (board_id, shared_with)
);

-- Deletion tombstones prevent an offline device from recreating a board deleted elsewhere.
CREATE TABLE IF NOT EXISTS board_deletions (
  board_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  deleted_at INTEGER NOT NULL,
  PRIMARY KEY (board_id, owner_id)
);

-- Per-user non-board data (settings, focus sessions), keyed by user id.
CREATE TABLE IF NOT EXISTS workspaces (
  key TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Board integrations: webhook URL + email + which events to notify about.
CREATE TABLE IF NOT EXISTS board_integrations (
  board_id TEXT PRIMARY KEY,
  webhook_url TEXT,
  webhook_type TEXT,
  notify_email TEXT,
  notify_create INTEGER DEFAULT 1,
  notify_move INTEGER DEFAULT 1,
  notify_assign INTEGER DEFAULT 1,
  notify_due INTEGER DEFAULT 1,
  updated_at INTEGER
);

-- Per-user Google Calendar refresh tokens (due dates → calendar events).
CREATE TABLE IF NOT EXISTS calendar_tokens (
  user_id TEXT PRIMARY KEY,
  refresh_token TEXT NOT NULL,
  email TEXT,
  updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);
