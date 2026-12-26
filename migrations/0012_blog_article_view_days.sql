CREATE TABLE IF NOT EXISTS blog_article_view_days (
  viewer TEXT NOT NULL,
  post_id INTEGER NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'ru')),
  day TEXT NOT NULL,
  PRIMARY KEY (viewer, post_id, lang, day)
);
CREATE INDEX IF NOT EXISTS blog_article_view_days_day ON blog_article_view_days(day);
