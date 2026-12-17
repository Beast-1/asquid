-- Azure Squid Properties
-- Migration 0003: Password Credentials & Token Versioning for Authenticated Accounts

CREATE TABLE IF NOT EXISTS auth_credentials (
  user_id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  token_version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
