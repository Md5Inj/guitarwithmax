import { describe, expect, it } from 'vitest';
import { site } from '../src/config/site';
import { getHomeView, getLegalView, needsCountryPriceHeaders } from '../src/lib/page-data';
import { formatByn } from '../src/lib/pricing';
import { langFromPath } from '../src/lib/contacts';

describe('Belarus site prices', () => {
  it('hardcodes whole BYN amounts', () => {
    expect(site.offersByn).toEqual({ first: 0, single: 40, pass4: 150, pass8: 280 });
    expect(formatByn(40)).toBe('40 BYN');
    expect(formatByn(150)).toBe('150 BYN');
    expect(formatByn(280)).toBe('280 BYN');
    expect(formatByn(37.5)).toBe('38 BYN');
    expect(formatByn(35)).toBe('35 BYN');
  });

  it('shows BYN on /by/ and ignores country flags', () => {
    expect(langFromPath('/by/')).toBe('by');
    const view = getHomeView('by', true);
    expect(view.prices.paidLessons.map((item) => item.price)).toEqual(['40 BYN', '150 BYN', '280 BYN']);
    expect(view.prices.paidLessons.every((item) => item.gbp === '')).toBe(true);
    expect(view.prices.paidLessons.map((item) => item.note)).toEqual(['за час', '38 BYN за урок', '35 BYN за урок']);
    expect(view.description).toContain('40 BYN');
    expect(needsCountryPriceHeaders('/by/')).toBe(false);
    expect(needsCountryPriceHeaders('/by/terms/')).toBe(false);
  });

  it('uses BYN on Belarus terms and refunds', () => {
    const terms = getLegalView('by', 'terms', true);
    const refunds = getLegalView('by', 'refunds', true);
    expect(terms?.page.sections.find((section) => section.id === 'prices')?.list).toEqual([
      'Разовый урок: 40 BYN',
      'Абонемент на 4 урока: 150 BYN',
      'Абонемент на 8 уроков: 280 BYN',
    ]);
    expect(refunds?.page.sections.find((section) => section.title === 'Абонементы')?.text?.join(' ')).toContain('40 BYN');
    expect(refunds?.page.sections.find((section) => section.title === 'Абонементы')?.text?.join(' ')).toContain('150 BYN');
    expect(refunds?.page.sections.find((section) => section.title === 'Абонементы')?.text?.join(' ')).toContain('110 BYN');
  });
});
