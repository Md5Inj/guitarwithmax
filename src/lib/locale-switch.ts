import type { Lang } from '../config/site';

const roots: Record<Lang, string> = { en: '/', ru: '/ru/', by: '/by/' };

export type LocaleSuffixes = Partial<Record<Lang, string>>;

/** Path after the locale prefix, without leading slash; empty on home. */
export function normalizePathSuffix(slug: string) {
  return slug.replace(/^\/+|\/+$/g, '');
}

export function localeHref(lang: Lang, suffix = '') {
  const path = normalizePathSuffix(suffix);
  return path ? `${roots[lang]}${path}/` : roots[lang];
}

export function localeSwitcherHrefs(slug: string, localeSuffixes?: LocaleSuffixes): Record<Lang, string> {
  const fallback = normalizePathSuffix(slug);
  return {
    en: localeHref('en', localeSuffixes?.en ?? fallback),
    ru: localeHref('ru', localeSuffixes?.ru ?? fallback),
    by: localeHref('by', localeSuffixes?.by ?? fallback),
  };
}

const labels: Record<Lang, string> = {
  en: 'English',
  ru: 'Русский',
  by: 'Беларуская',
};

export function localeLabel(lang: Lang) {
  return labels[lang];
}