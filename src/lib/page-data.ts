import { site, type Lang } from '../config/site';
import en from '../i18n/en';
import ru from '../i18n/ru';
import { legal, legalSlugs, resolveLegalPage, type LegalSlug } from '../i18n/legal';
import { resolveHomePrices } from '../i18n/prices';
import { messengerLinks } from './contacts';
import { formatRub } from './pricing';

export function needsCountryPriceHeaders(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/ru') return true;
  const slug = path.startsWith('/ru/') ? path.slice(4) : path.slice(1);
  return (legalSlugs as readonly string[]).includes(slug);
}

const dictionaries = { en, ru };

export function homeDescription(lang: Lang, showRub: boolean) {
  const t = dictionaries[lang];
  if (!showRub) return t.meta.description;
  return lang === 'ru'
    ? `Индивидуальные уроки гитары онлайн в Zoom для начинающих и не только. Учите любимые песни с гитаристом Максимом. Первый урок 30 минут бесплатно, дальше ${formatRub(site.offersRub.single)} за час.`
    : `One-on-one online guitar lessons over Zoom for beginners and beyond. Learn the songs you love with guitarist Maksim Ramashka. Free 30-minute first lesson, then ${formatRub(site.offersRub.single)}/hour.`;
}

export function getHomeView(lang: Lang, showGbp: boolean, showRub = false) {
  const t = dictionaries[lang];
  return {
    t,
    prices: resolveHomePrices(t.prices, showGbp, showRub, lang),
    socials: messengerLinks(lang, t.social.message),
    description: homeDescription(lang, showRub),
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
    ...resolveLegalPage(lang, legalSlug, showGbp, showRub),
  };
}
