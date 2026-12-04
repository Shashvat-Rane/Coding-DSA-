CREATE TABLE owner_login_attempts (
  client_key TEXT PRIMARY KEY,
  failed_attempts INTEGER NOT NULL,
  window_started_at INTEGER NOT NULL
);
