import { passSavingLabel } from '../config/site';
import type { Dictionary } from './en';

export type HomePrices = {
  title: string;
  photoAlt: string;
  lead: string;
  fxNote: string;
  book: string;
  items: {
    title: string;
    price: string;
    gbp: string;
    note: string;
    saving: string;
    text: string;
  }[];
};

export function resolveHomePrices(prices: Dictionary['prices'], showGbp: boolean): HomePrices {
  return {
    title: prices.title,
    photoAlt: prices.photoAlt,
    lead: prices.lead,
    fxNote: showGbp ? prices.fxNote : '',
    book: prices.book,
    items: prices.items.map((item, index) => ({
      title: item.title,
      price: item.price,
      gbp: showGbp ? item.gbp : '',
      note: showGbp && item.gbpNote ? item.gbpNote : item.note,
      saving: index === 2 ? passSavingLabel(4) : index === 3 ? passSavingLabel(8) : '',
      text: item.text,
    })),
  };
}
