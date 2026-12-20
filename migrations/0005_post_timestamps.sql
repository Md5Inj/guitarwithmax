ALTER TABLE posts ADD COLUMN published_at TEXT;
ALTER TABLE posts ADD COLUMN last_edited_at TEXT;

UPDATE posts SET last_edited_at = modified WHERE modified IS NOT NULL;
