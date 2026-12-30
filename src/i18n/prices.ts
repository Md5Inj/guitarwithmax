import { site } from '../config/site';
import { formatByn, formatRub, passLessonPrice, passSavingLabel } from '../lib/pricing';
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

function localPrice(offer: OfferId, lang: Lang, format: (amount: number) => string, amounts: { first: number; single: number; pass4: number; pass8: number }) {
  if (offer === 'first') return lang === 'en' ? 'Free' : 'Бесплатно';
  if (offer === 'single' || offer === 'pass4' || offer === 'pass8') return format(amounts[offer]);
  return format(amounts.first);
}

function localNote(offer: OfferId, lang: Lang, format: (amount: number) => string, currency: 'rub' | 'byn') {
  if (offer === 'first') return lang === 'en' ? '30 minutes' : '30 минут';
  if (offer === 'single') return lang === 'en' ? 'per hour' : 'за час';
  const lessons = offer === 'pass4' ? 4 : 8;
  const each = format(passLessonPrice(lessons, currency));
  return lang === 'en' ? `${each} per lesson` : `${each} за урок`;
}

export function resolveHomePrices(prices: Dictionary['prices'], showGbp: boolean, showRub = false, lang: Lang = 'en'): HomePrices {
  const showByn = lang === 'by';
  const rub = lang === 'ru' || showRub;
  const items = prices.items.map((item) => ({
    offer: item.offer,
    title: item.title,
    price: showByn
      ? localPrice(item.offer, lang, formatByn, site.offersByn)
      : rub
        ? localPrice(item.offer, lang, formatRub, site.offersRub)
        : item.price,
    gbp: !showByn && !rub && showGbp ? item.gbp : '',
    note: showByn
      ? localNote(item.offer, lang, formatByn, 'byn')
      : rub
        ? localNote(item.offer, lang, formatRub, 'rub')
        : showGbp && item.gbpNote ? item.gbpNote : item.note,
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
