CREATE TABLE editor (
  id INTEGER PRIMARY KEY CHECK(id=1),
  username TEXT NOT NULL,
  salt TEXT NOT NULL,
  verifier TEXT NOT NULL
);
CREATE TABLE editor_sessions (
  digest TEXT PRIMARY KEY,
  expires INTEGER NOT NULL,
  editor_id INTEGER NOT NULL REFERENCES editor(id) ON DELETE CASCADE
);
CREATE TABLE login_attempts (
  client TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX attempts_expiry ON login_attempts(expires);
CREATE TRIGGER editor_changed AFTER UPDATE ON editor BEGIN
  DELETE FROM editor_sessions;
END;
