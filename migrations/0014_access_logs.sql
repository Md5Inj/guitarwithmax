CREATE TABLE IF NOT EXISTS access_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  ip TEXT NOT NULL,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  protocol TEXT NOT NULL,
  status INTEGER NOT NULL,
  bytes INTEGER,
  referer TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  line TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS access_logs_ts ON access_logs(ts);
