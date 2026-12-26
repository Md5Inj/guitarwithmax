import { passSavingLabel } from '../lib/pricing';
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
  fxNote: string;
  book: string;
  items: HomePriceItem[];
  firstLesson: HomePriceItem;
  paidLessons: (HomePriceItem & { best: boolean })[];
};

function savingFor(offer: OfferId) {
  if (offer === 'pass4') return passSavingLabel(4);
  if (offer === 'pass8') return passSavingLabel(8);
  return '';
}

export function resolveHomePrices(prices: Dictionary['prices'], showGbp: boolean): HomePrices {
  const items = prices.items.map((item) => ({
    offer: item.offer,
    title: item.title,
    price: item.price,
    gbp: showGbp ? item.gbp : '',
    note: showGbp && item.gbpNote ? item.gbpNote : item.note,
    saving: savingFor(item.offer),
    text: item.text,
  }));
  return {
    title: prices.title,
    photoAlt: prices.photoAlt,
    lead: prices.lead,
    fxNote: showGbp ? prices.fxNote : '',
    book: prices.book,
    items,
    firstLesson: items.find((item) => item.offer === 'first')!,
    paidLessons: items
      .filter((item) => item.offer !== 'first')
      .map((item) => ({ ...item, best: item.offer === 'pass8' })),
  };
}
