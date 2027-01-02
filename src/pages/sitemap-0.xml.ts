import { db, listSlug, pageSize } from '../content/blog';
import { site } from '../config/site';
import { legalSlugs } from '../i18n/legal';

export async function GET() {
  const entries: string[] = [];
  function pair(en: string, ru = en) {
    const urls = [site.url + '/' + en, site.url + '/ru/' + ru, site.url + '/by/' + ru];
    const links = ['en', 'ru', 'ru-BY', 'x-default'].map((lang, i) =>
      `<xhtml:link rel="alternate" hreflang="${lang}" href="${lang === 'x-default' ? urls[0] : urls[i]}"/>`).join('');
    for (const url of urls) entries.push(`<url><loc>${url}</loc>${links}</url>`);
  }
  pair('');
  for (const slug of legalSlugs) pair(slug + '/');
  (function lessonPrep() {
    const path = 'lesson-prep/';
    const urls = [site.url + '/' + path, site.url + '/ru/' + path];
    const links = ['en', 'ru', 'x-default']
      .map((lang, i) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${lang === 'x-default' ? urls[0] : urls[i]}"/>`)
      .join('');
    for (const url of urls) entries.push(`<url><loc>${url}</loc>${links}</url>`);
  })();
  if (site.blogEnabled) {
    const { results } = await db.prepare('SELECT en_slug, ru_slug FROM posts WHERE published=1 ORDER BY id DESC')
      .all<{ en_slug: string; ru_slug: string }>();
    for (let i = 1; i <= Math.max(1, Math.ceil(results.length / pageSize)); i++) pair(listSlug(i) + '/');
    for (const row of results) pair('blog/' + row.en_slug + '/', 'blog/' + row.ru_slug + '/');
  }
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries.join('')}</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
}
