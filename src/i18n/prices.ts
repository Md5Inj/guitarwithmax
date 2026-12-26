import { passSavingLabel } from '../config/site';
import type { Dictionary } from './en';

type OfferId = Dictionary['prices']['items'][number]['offer'];

export type HomePrices = {
  title: string;
  photoAlt: string;
  lead: string;
  fxNote: string;
  book: string;
  items: {
    offer: OfferId;
    title: string;
    price: string;
    gbp: string;
    note: string;
    saving: string;
    text: string;
  }[];
};

function savingFor(offer: OfferId) {
  if (offer === 'pass4') return passSavingLabel(4);
  if (offer === 'pass8') return passSavingLabel(8);
  return '';
}

export function resolveHomePrices(prices: Dictionary['prices'], showGbp: boolean): HomePrices {
  return {
    title: prices.title,
    photoAlt: prices.photoAlt,
    lead: prices.lead,
    fxNote: showGbp ? prices.fxNote : '',
    book: prices.book,
    items: prices.items.map((item) => ({
      offer: item.offer,
      title: item.title,
      price: item.price,
      gbp: showGbp ? item.gbp : '',
      note: showGbp && item.gbpNote ? item.gbpNote : item.note,
      saving: savingFor(item.offer),
      text: item.text,
    })),
  };
}
