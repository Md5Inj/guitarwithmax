import { env } from 'cloudflare:workers';
import { site } from '../config/site';

const encoder = new TextEncoder();
const hex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), n => n.toString(16).padStart(2, '0')).join('');
const digest = async (value: string) => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
const utcDay = (date = new Date()) => date.toISOString().slice(0, 10);

function sameOrigin(request: Request) {
  if (request.headers.get('origin') !== site.url) return false;
  const fetchSite = request.headers.get('sec-fetch-site');
  return fetchSite === null || fetchSite === 'same-origin';
}

export async function recordBlogView(request: Request) {
  if (!site.blogEnabled) return new Response(null, { status: 404 });
  if (!sameOrigin(request)) return new Response(null, { status: 403 });

  const data = await request.json().catch(() => null) as { lang?: unknown; slug?: unknown } | null;
  const lang = data?.lang;
  const slug = data?.slug;
  if ((lang !== 'en' && lang !== 'ru' && lang !== 'by') || typeof slug !== 'string' || !slug || slug.length > 200) {
    return new Response(null, { status: 400 });
  }

  const copy = lang === 'en' ? 'en' : 'ru';
  const slugColumn = copy === 'ru' ? 'ru_slug' : 'en_slug';
  const post = await env.BLOG.prepare(`SELECT id FROM posts WHERE published = 1 AND ${slugColumn} = ?`)
    .bind(slug).first<{ id: number }>();
  if (!post) return new Response(null, { status: 404 });

  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return new Response(null, { status: 204 });

  const day = utcDay();
  const viewer = await digest(ip);
  const inserted = await env.BLOG.prepare(`INSERT OR IGNORE INTO blog_article_view_days (viewer, post_id, lang, day)
    VALUES (?, ?, ?, ?)`).bind(viewer, post.id, copy, day).run();
  if (!inserted.meta.changes) return new Response(null, { status: 204 });

  await env.BLOG.batch([
    env.BLOG.prepare(`INSERT INTO blog_article_views (post_id, lang, views) VALUES (?, ?, 1)
      ON CONFLICT (post_id, lang) DO UPDATE SET views = views + 1`).bind(post.id, copy),
    env.BLOG.prepare('DELETE FROM blog_article_view_days WHERE day < ?').bind(utcDay(new Date(Date.now() - 2 * 86400000))),
  ]);

  return new Response(null, { status: 204 });
}
