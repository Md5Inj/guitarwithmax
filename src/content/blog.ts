import { articles } from './articles';
import { articleSlug } from './blog-urls.mjs';

export const pageSize = 10;
export const pageCount = Math.ceil(articles.length / pageSize);
export const listSlug = (page: number) => page === 1 ? 'blog' : 'blog/page/' + page;

export function blogPaths(lang: 'en' | 'ru') {
  return [
    ...Array.from({ length: pageCount }, (_, i) => ({
      params: { slug: i ? 'page/' + (i + 1) : undefined },
      props: { current: i + 1, article: undefined },
    })),
    ...articles.map((article, i) => ({
      params: { slug: articleSlug(article.slug, lang) },
      props: { current: Math.floor(i / pageSize) + 1, article },
    })),
  ];
}
