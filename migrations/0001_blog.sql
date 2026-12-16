CREATE TABLE posts (
  id INTEGER PRIMARY KEY,
  en_slug TEXT NOT NULL UNIQUE,
  ru_slug TEXT NOT NULL UNIQUE,
  cover TEXT NOT NULL,
  content TEXT NOT NULL CHECK(json_valid(content)),
  published INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  modified TEXT
);
CREATE INDEX published_posts ON posts(published, id);
CREATE TABLE admin_keys (digest TEXT PRIMARY KEY);
CREATE TABLE sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
