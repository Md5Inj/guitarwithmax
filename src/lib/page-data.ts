import { site, type Lang } from '../config/site';
import en from '../i18n/en';
import ru from '../i18n/ru';
import by from '../i18n/by';
import { legal, legalSlugs, resolveLegalPage, type LegalSlug } from '../i18n/legal';
import { resolveHomePrices } from '../i18n/prices';
import { messengerLinks } from './contacts';
import { formatByn, formatRub } from './pricing';

export function needsCountryPriceHeaders(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/by' || path.startsWith('/by/')) return false;
  if (path === '/') return true;
  if (path === '/ru' || path.startsWith('/ru/')) return false;
  return (legalSlugs as readonly string[]).includes(path.slice(1));
}

const dictionaries = { en, ru, by };

export function homeDescription(lang: Lang) {
  const t = dictionaries[lang];
  if (lang === 'by') {
    return `Индивидуальные уроки гитары онлайн в Zoom для начинающих и не только. Учите любимые песни с гитаристом Максимом. Первый урок 30 минут бесплатно, дальше ${formatByn(site.offersByn.single)} за час.`;
  }
  if (lang !== 'ru') return t.meta.description;
  return `Индивидуальные уроки гитары онлайн в Zoom для начинающих и не только. Учите любимые песни с гитаристом Максимом. Первый урок 30 минут бесплатно, дальше ${formatRub(site.offersRub.single)} за час.`;
}

export function getHomeView(lang: Lang, showGbp: boolean) {
  const t = dictionaries[lang];
  return {
    t,
    prices: resolveHomePrices(t.prices, lang === 'en' && showGbp, lang === 'ru', lang),
    socials: messengerLinks(lang, t.social.message),
    description: homeDescription(lang),
  };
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
    ...resolveLegalPage(lang, legalSlug, lang === 'en' && showGbp, lang === 'ru'),
  };
}
