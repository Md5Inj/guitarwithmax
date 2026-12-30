import { copyLang, site, type Lang } from '../config/site';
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
  if (path === '/' || path === '/ru') return true;
  const slug = path.startsWith('/ru/') ? path.slice(4) : path.slice(1);
  return (legalSlugs as readonly string[]).includes(slug);
}

const dictionaries = { en, ru, by };

export function homeDescription(lang: Lang, showRub: boolean) {
  const t = dictionaries[lang];
  if (lang === 'by') {
    return `Индивидуальные уроки гитары онлайн в Zoom для начинающих и не только. Учите любимые песни с гитаристом Максимом. Первый урок 30 минут бесплатно, дальше ${formatByn(site.offersByn.single)} за час.`;
  }
  if (!showRub) return t.meta.description;
  return copyLang(lang) === 'ru'
    ? `Индивидуальные уроки гитары онлайн в Zoom для начинающих и не только. Учите любимые песни с гитаристом Максимом. Первый урок 30 минут бесплатно, дальше ${formatRub(site.offersRub.single)} за час.`
    : `One-on-one online guitar lessons over Zoom for beginners and beyond. Learn the songs you love with guitarist Maksim Ramashka. Free 30-minute first lesson, then ${formatRub(site.offersRub.single)}/hour.`;
}

export function getHomeView(lang: Lang, showGbp: boolean, showRub = false) {
  const t = dictionaries[lang];
  const rub = lang !== 'by' && showRub;
  return {
    t,
    prices: resolveHomePrices(t.prices, lang === 'by' ? false : showGbp, rub, lang),
    socials: messengerLinks(lang, t.social.message),
    description: homeDescription(lang, rub),
  };
}

export function getLegalView(lang: Lang, slug: string | undefined, showGbp: boolean, showRub = false) {
  if (!slug || !(legalSlugs as readonly string[]).includes(slug)) return null;
  const legalSlug = slug as LegalSlug;
  const { title, description } = legal[lang][legalSlug];
  return {
    t: dictionaries[lang],
    slug: legalSlug,
    title,
    description,
    ...resolveLegalPage(lang, legalSlug, lang === 'by' ? false : showGbp, lang === 'by' ? false : showRub),
  };
}
