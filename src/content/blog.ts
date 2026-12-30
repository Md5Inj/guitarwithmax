import { env } from 'cloudflare:workers';
import { copyLang, site, usesRussianCopy, type CopyLang, type Lang } from '../config/site';
import type { shapes } from './chords';

export const db = env.BLOG;
export const pageSize = 10;
export const listSlug = (page: number) => page === 1 ? 'blog' : 'blog/page/' + page;
const assets = import.meta.glob('../assets/photos/*.webp', { eager: true, import: 'default', query: '?url' });
export const covers = new Map(Object.entries(assets).map(([path, url]) =>
  [path.split('/').pop()!.replace('.webp', ''), String(url)] as const));

export interface Translation {
  title: string;
  description: string;
  category: string;
  reading: string;
  markdown?: string;
  sections?: { heading: string; paragraphs: string[] }[];
}
export type Content = Record<CopyLang, Translation> & { chords?: (keyof typeof shapes)[] };
export interface Row {
  id: number;
  en_slug: string;
  ru_slug: string;
  cover: string;
  published: number;
  revision: number;
  content: string;
  modified: string | null;
  published_at: string | null;
  last_edited_at: string | null;
}
function decode(row: Row) {
  return {
    ...JSON.parse(row.content) as Content,
    cover: covers.get(row.cover)!,
    slugs: { en: row.en_slug, ru: row.ru_slug },
    modified: row.modified,
    publishedAt: row.published_at,
  };
}

export function blogUnavailable(lang: Lang) {
  if (site.blogEnabled) return;
  const ru = usesRussianCopy(lang);
  return new Response(ru ? 'Блог временно недоступен.' : 'The blog is temporarily unavailable.', {
    status: 503,
    headers: { 'Retry-After': '86400', 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

export async function loadBlog(lang: Lang, slug = '', category = '') {
  const copy = copyLang(lang);
  const match = /^page\/([1-9]\d*)$/.exec(slug);
  if (slug && !match) {
    const row = await db.prepare(`SELECT *, (SELECT COUNT(*) FROM posts WHERE published=1 AND id>p.id) AS preceding
      FROM posts p WHERE published=1 AND ${copy}_slug=?`).bind(slug).first<Row & { preceding: number }>();
    if (!row) return null;
    return { category: '', article: decode(row), current: Math.floor(row.preceding / pageSize) + 1, visible: [], count: 0 };
  }
  const current = match ? Number(match[1]) : 1;
  if (match && (current < 2 || !Number.isSafeInteger(current * pageSize))) return null;
  const rows = await db.prepare(`SELECT *, COUNT(*) OVER() AS total FROM posts
    WHERE published=1 AND (? = '' OR json_extract(content, '$.${copy}.category') = ?)
    ORDER BY id DESC LIMIT ? OFFSET ?`)
    .bind(category, category, pageSize, (current - 1) * pageSize).all<Row & { total: number }>();
  if (match && !rows.results.length) return null;
  return { current, category, article: undefined, visible: rows.results.map(decode), count: rows.results[0]?.total ?? 0 };
}
export type BlogData = NonNullable<Awaited<ReturnType<typeof loadBlog>>>;
