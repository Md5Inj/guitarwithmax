export const createBlogViewsTable = `CREATE TABLE IF NOT EXISTS blog_article_views (
  post_id INTEGER NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'ru')),
  views INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (post_id, lang)
)`;
