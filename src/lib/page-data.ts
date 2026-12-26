import type { Lang } from '../config/site';
import en from '../i18n/en';
import ru from '../i18n/ru';
import { legal, legalSlugs, resolveLegalPage, type LegalSlug } from '../i18n/legal';
import { resolveHomePrices } from '../i18n/prices';
import { messengerLinks } from './contacts';

export function needsCountryPriceHeaders(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/ru') return true;
  const slug = path.startsWith('/ru/') ? path.slice(4) : path.slice(1);
  return (legalSlugs as readonly string[]).includes(slug);
}

const dictionaries = { en, ru };

export function getHomeView(lang: Lang, showGbp: boolean) {
  const t = dictionaries[lang];
  return { t, prices: resolveHomePrices(t.prices, showGbp), socials: messengerLinks(lang, t.social.message) };
}

export function getLegalView(lang: Lang, slug: string | undefined, showGbp: boolean) {
  if (!slug || !(legalSlugs as readonly string[]).includes(slug)) return null;
  const legalSlug = slug as LegalSlug;
  const { title, description } = legal[lang][legalSlug];
  return {
    t: dictionaries[lang],
    slug: legalSlug,
    title,
    description,
    ...resolveLegalPage(lang, legalSlug, showGbp),
  };
}
