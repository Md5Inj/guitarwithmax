import { site } from '../config/site';
import { formatRub, passLessonPrice, passSavingLabel } from '../lib/pricing';
import type { Lang } from '../config/site';
import type { Dictionary } from './en';

type OfferId = Dictionary['prices']['items'][number]['offer'];

export type HomePriceItem = {
  offer: OfferId;
  title: string;
  price: string;
  gbp: string;
  note: string;
  saving: string;
  text: string;
};

export type HomePrices = {
  title: string;
  photoAlt: string;
  lead: string;
  items: HomePriceItem[];
  firstLesson: HomePriceItem;
  paidLessons: (HomePriceItem & { best: boolean })[];
};

function savingFor(offer: OfferId) {
  if (offer === 'pass4') return passSavingLabel(4);
  if (offer === 'pass8') return passSavingLabel(8);
  return '';
}

function rubPrice(offer: OfferId, lang: Lang) {
  if (offer === 'first') return lang === 'ru' ? 'Бесплатно' : 'Free';
  if (offer === 'single' || offer === 'pass4' || offer === 'pass8') return formatRub(site.offersRub[offer]);
  return formatRub(site.offersRub.first);
}

function rubNote(offer: OfferId, lang: Lang) {
  if (offer === 'first') return lang === 'ru' ? '30 минут' : '30 minutes';
  if (offer === 'single') return lang === 'ru' ? 'за час' : 'per hour';
  const lessons = offer === 'pass4' ? 4 : 8;
  const each = formatRub(passLessonPrice(lessons, 'rub'));
  return lang === 'ru' ? `${each} за урок` : `${each} per lesson`;
}

export function resolveHomePrices(prices: Dictionary['prices'], showGbp: boolean, showRub = false, lang: Lang = 'en'): HomePrices {
  const items = prices.items.map((item) => ({
    offer: item.offer,
    title: item.title,
    price: showRub ? rubPrice(item.offer, lang) : item.price,
    gbp: !showRub && showGbp ? item.gbp : '',
    note: showRub ? rubNote(item.offer, lang) : showGbp && item.gbpNote ? item.gbpNote : item.note,
    saving: savingFor(item.offer),
    text: item.text,
  }));
  return {
    title: prices.title,
    photoAlt: prices.photoAlt,
    lead: prices.lead,
    items,
    firstLesson: items.find((item) => item.offer === 'first')!,
    paidLessons: items
      .filter((item) => item.offer !== 'first')
      .map((item) => ({ ...item, best: item.offer === 'pass8' })),
  };
}
