ALTER TABLE posts ADD COLUMN draft TEXT CHECK(draft IS NULL OR json_valid(draft));
