-- AUS Workspace database schema.
-- Written for MariaDB and MySQL 5.7+; the server applies it automatically at start-up
-- (every statement is idempotent; see migrateMySql in db.js). SQLite, used for local development and
-- tests, runs the same file with the trailing ENGINE clauses removed.
-- Timestamps are milliseconds since the epoch (BIGINT).
-- Binary collation: ids, tokens and usernames compare exactly; the API itself
-- enforces case-insensitive username uniqueness.

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  username VARCHAR(32) NOT NULL UNIQUE,
  pass_hash VARCHAR(128) NOT NULL,
  salt VARCHAR(64) NOT NULL,
  email VARCHAR(255) UNIQUE,
  verified TINYINT NOT NULL DEFAULT 0,
  twofa_secret VARCHAR(64),
  pending_twofa_secret VARCHAR(64),
  pass_iterations INT,
  created_at BIGINT NOT NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- token = 'sha256:' + hex digest of the bearer token (never the raw token).
CREATE TABLE IF NOT EXISTS sessions (
  token VARCHAR(80) NOT NULL PRIMARY KEY,
  session_id VARCHAR(32) NOT NULL UNIQUE,
  user_id VARCHAR(64) NOT NULL,
  created_at BIGINT NOT NULL,
  device VARCHAR(80),
  last_seen BIGINT,
  expires_at BIGINT NOT NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);

-- One-time tokens (hashed like sessions): email verification, password reset, 2FA login step.
CREATE TABLE IF NOT EXISTS auth_tokens (
  token VARCHAR(80) NOT NULL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  purpose VARCHAR(16) NOT NULL,
  origin VARCHAR(500),
  expires_at BIGINT NOT NULL,
  created_at BIGINT NOT NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Short-lived OAuth "state" values for Google sign-in / Calendar connect.
CREATE TABLE IF NOT EXISTS oauth_states (
  state VARCHAR(64) NOT NULL PRIMARY KEY,
  data TEXT NOT NULL,
  expires_at BIGINT NOT NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- One row per board; board_id is the stable id stored inside the board JSON.
CREATE TABLE IF NOT EXISTS boards (
  board_id VARCHAR(80) NOT NULL PRIMARY KEY,
  owner_id VARCHAR(64) NOT NULL,
  data MEDIUMTEXT NOT NULL,
  updated_at BIGINT NOT NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE INDEX IF NOT EXISTS boards_owner ON boards (owner_id);

-- Who a board is shared with. role: 'editor' (can edit) or 'viewer' (read-only).
CREATE TABLE IF NOT EXISTS board_shares (
  board_id VARCHAR(80) NOT NULL,
  owner_id VARCHAR(64) NOT NULL,
  shared_with VARCHAR(32) NOT NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'editor',
  PRIMARY KEY (board_id, shared_with)
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE INDEX IF NOT EXISTS board_shares_user ON board_shares (shared_with);

-- Deletion tombstones: a device that missed the deletion cannot resurrect the board.
CREATE TABLE IF NOT EXISTS board_deletions (
  board_id VARCHAR(80) NOT NULL,
  owner_id VARCHAR(64) NOT NULL,
  deleted_at BIGINT NOT NULL,
  PRIMARY KEY (board_id, owner_id)
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Per-user non-board data (settings, focus sessions).
CREATE TABLE IF NOT EXISTS workspaces (
  user_id VARCHAR(64) NOT NULL PRIMARY KEY,
  data MEDIUMTEXT NOT NULL,
  updated_at BIGINT NOT NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Attachment metadata; the bytes live on disk (FILES_DIR/<board_id>/<file_id>).
CREATE TABLE IF NOT EXISTS files (
  board_id VARCHAR(80) NOT NULL,
  file_id VARCHAR(80) NOT NULL,
  content_type VARCHAR(255) NOT NULL,
  size BIGINT NOT NULL,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (board_id, file_id)
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Board integrations: webhook URL + email + which events to notify about.
CREATE TABLE IF NOT EXISTS board_integrations (
  board_id VARCHAR(80) NOT NULL PRIMARY KEY,
  webhook_url VARCHAR(1000),
  webhook_type VARCHAR(16),
  notify_email VARCHAR(255),
  notify_create TINYINT NOT NULL DEFAULT 1,
  notify_move TINYINT NOT NULL DEFAULT 1,
  notify_assign TINYINT NOT NULL DEFAULT 1,
  notify_due TINYINT NOT NULL DEFAULT 1,
  updated_at BIGINT
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Per-user Google refresh tokens (calendar sync + creating Meet meetings).
CREATE TABLE IF NOT EXISTS calendar_tokens (
  user_id VARCHAR(64) NOT NULL PRIMARY KEY,
  refresh_token VARCHAR(1000) NOT NULL,
  email VARCHAR(255),
  updated_at BIGINT
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Whiteboard: one row per drawn element, merged element by element.
-- rev is a server-assigned, increasing revision used for incremental polling.
CREATE TABLE IF NOT EXISTS whiteboard_elements (
  board_id VARCHAR(80) NOT NULL,
  element_id VARCHAR(80) NOT NULL,
  data MEDIUMTEXT NOT NULL,
  deleted TINYINT NOT NULL DEFAULT 0,
  rev BIGINT NOT NULL,
  updated_by VARCHAR(32) NOT NULL,
  PRIMARY KEY (board_id, element_id)
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE INDEX IF NOT EXISTS whiteboard_rev ON whiteboard_elements (board_id, rev);

CREATE TABLE IF NOT EXISTS rate_limits (
  rl_key VARCHAR(255) NOT NULL,
  window_start BIGINT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  PRIMARY KEY (rl_key, window_start)
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
