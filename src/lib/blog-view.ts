import { pageSize, listSlug, type BlogData } from '../content/blog';
import { site, type Lang } from '../config/site';
import { renderArticleMarkdown } from '../content/markdown';
import { articleHeadingId } from '../content/articleHeadings';
import en from '../i18n/en';
import ru from '../i18n/ru';

const dictionaries = { en, ru };

function articleNoun(lang: Lang, count: number, blog: typeof en.blog) {
  if (lang !== 'ru') return count === 1 ? blog.article : blog.articles;
  const form = new Intl.PluralRules('ru').select(count);
  if (form === 'one') return blog.article;
  if (form === 'few') return blog.articleFew;
  return blog.articleMany;
}

export function getBlogView(lang: Lang, data: BlogData) {
  const { article, current, visible, count, category } = data;
  const t = dictionaries[lang];
  const { blog } = t;
  const pageCount = Math.ceil(count / pageSize);
  const post = article?.[lang];
  const rendered = post?.markdown !== undefined ? renderArticleMarkdown(post.markdown) : null;
  const usedHeadingIds = new Set<string>();
  const sections = rendered ? [] : (post?.sections ?? []).map(section => ({
    ...section, id: articleHeadingId(section.heading, usedHeadingIds),
  }));
  const headings = rendered?.headings.filter(heading => heading.level === 2) ?? sections.map(section => ({
    id: section.id, title: section.heading,
  }));
  const suffix = !post && current > 1 ? ' — ' + blog.page + ' ' + current : '';
  const title = (post?.title ?? blog.indexTitle) + suffix;
  const description = (post?.description ?? blog.indexDescription) + suffix;
  const slug = article ? 'blog/' + article.slugs[lang] : listSlug(current);
  const alternateSlug = article ? 'blog/' + article.slugs[lang === 'ru' ? 'en' : 'ru'] : slug;
  const root = t.path + 'blog/';
  const categoryQuery = (value: string) => '?' + new URLSearchParams({ category: value });
  const categoryUrl = (value: string) => root + categoryQuery(value);
  const pageUrl = (n: number) => t.path + listSlug(n) + '/' + (category ? categoryQuery(category) : '');
  const url = site.url + t.path + slug + '/';
  const crumbs = [
    { name: blog.home, path: t.path },
    { name: blog.name, path: root },
  ];
  if (post || current > 1) crumbs.push({ name: post ? title : blog.page + ' ' + current, path: t.path + slug + '/' });
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(({ name, path }, i) => ({
          '@type': 'ListItem', name, position: i + 1, item: site.url + path,
        })),
      },
      ...(article && post ? [{
        '@type': 'Article',
        headline: title, description, url, mainEntityOfPage: url, inLanguage: lang,
        articleSection: post.category,
        image: new URL(article.cover, site.url).href,
        author: { '@type': 'Organization', name: site.brand, url: site.url + t.path },
        datePublished: article.publishedAt ?? undefined,
        dateModified: article.modified ?? undefined,
      }] : []),
    ],
  };
  const publishedLabel = article?.publishedAt
    ? new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'long', timeZone: 'Asia/Tbilisi' }).format(new Date(article.publishedAt))
    : null;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)
    .filter(n => n === 1 || n === pageCount || Math.abs(n - current) <= 1
      || (current <= 2 && n <= 3) || (current >= pageCount - 1 && n >= pageCount - 2));

  return {
    t,
    lang,
    article,
    post,
    category,
    count,
    current,
    pageCount,
    title,
    description,
    slug,
    alternateSlug,
    root,
    crumbs,
    jsonLd: JSON.stringify(graph).replaceAll('<', '\\u003c'),
    publishedLabel,
    headings,
    rendered,
    sections,
    noun: articleNoun(lang, count, blog),
    backHref: pageUrl(current),
    categoryHref: post?.category ? categoryUrl(post.category) : '',
    items: visible.map((item, i) => ({
      href: root + item.slugs[lang] + '/',
      cover: item.cover,
      eager: i === 0,
      category: item[lang].category,
      categoryHref: item[lang].category ? categoryUrl(item[lang].category) : '',
      reading: item[lang].reading,
      title: item[lang].title,
      description: item[lang].description,
    })),
    pagination: pageCount > 1 ? {
      prev: current > 1 ? pageUrl(current - 1) : '',
      next: current < pageCount ? pageUrl(current + 1) : '',
      pages: pages.map((n, i) => ({
        n,
        href: pageUrl(n),
        current: n === current,
        ellipsis: i > 0 && n - pages[i - 1] > 1,
        label: blog.page + ' ' + n,
      })),
    } : null,
  };
}

export type BlogView = ReturnType<typeof getBlogView>;
