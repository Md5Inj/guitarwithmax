import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { site } from '../../config/site';

export const POST: APIRoute = async ({ request, url }) => {
  if (!site.blogEnabled) return new Response(null, { status: 404 });
  if (request.headers.get('origin') !== url.origin) return new Response(null, { status: 403 });

  const data = await request.json().catch(() => null) as { lang?: unknown; slug?: unknown } | null;
  const lang = data?.lang;
  const slug = data?.slug;
  if ((lang !== 'en' && lang !== 'ru') || typeof slug !== 'string' || !slug || slug.length > 200) {
    return new Response(null, { status: 400 });
  }

  const slugColumn = lang === 'ru' ? 'ru_slug' : 'en_slug';
  const db = env.BLOG;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS blog_article_views (
      post_id INTEGER NOT NULL,
      lang TEXT NOT NULL CHECK (lang IN ('en', 'ru')),
      views INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (post_id, lang)
    )`),
    db.prepare(`INSERT INTO blog_article_views (post_id, lang, views)
      SELECT id, ?, 1 FROM posts WHERE published = 1 AND ${slugColumn} = ?
      ON CONFLICT (post_id, lang) DO UPDATE SET views = views + 1`).bind(lang, slug),
  ]);

  return new Response(null, { status: 204 });
};
