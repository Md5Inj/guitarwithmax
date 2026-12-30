import { describe, expect, it } from 'vitest';
import { site } from '../src/config/site';
import { getHomeView, getLegalView, needsCountryPriceHeaders } from '../src/lib/page-data';
import { formatRub } from '../src/lib/pricing';

describe('Russian site prices', () => {
  it('hardcodes the ruble amounts used for Russia', () => {
    expect(site.offersRub).toEqual({ first: 0, single: 1500, pass4: 5500, pass8: 10500 });
    expect(formatRub(site.offersRub.single)).toBe('1 500 ₽');
    expect(formatRub(site.offersRub.pass4)).toBe('5 500 ₽');
    expect(formatRub(site.offersRub.pass8)).toBe('10 500 ₽');
  });

  it('shows rubles on the Russian homepage regardless of country flags', () => {
    const view = getHomeView('ru', true);
    expect(view.prices.paidLessons.map((item) => item.price)).toEqual(['1 500 ₽', '5 500 ₽', '10 500 ₽']);
    expect(view.prices.paidLessons.every((item) => item.gbp === '')).toBe(true);
    expect(view.description).toContain('1 500 ₽');
  });

  it('keeps English homepage prices in dollars, with pounds only when asked', () => {
    const usd = getHomeView('en', false);
    expect(usd.prices.paidLessons.map((item) => item.price)).toEqual(['$30', '$110', '$210']);
    expect(usd.prices.paidLessons.every((item) => item.gbp === '')).toBe(true);

    const gbp = getHomeView('en', true);
    expect(gbp.prices.paidLessons.map((item) => item.price)).toEqual(['$30', '$110', '$210']);
    expect(gbp.prices.paidLessons.every((item) => item.gbp.startsWith('~£'))).toBe(true);
  });

  it('uses ruble amounts on Russian terms and refunds', () => {
    const terms = getLegalView('ru', 'terms', true);
    const refunds = getLegalView('ru', 'refunds', true);
    expect(terms?.page.sections.find((section) => section.id === 'prices')?.list).toEqual([
      'Разовый урок: 1 500 ₽',
      'Абонемент на 4 урока: 5 500 ₽',
      'Абонемент на 8 уроков: 10 500 ₽',
    ]);
    expect(refunds?.page.sections.find((section) => section.title === 'Абонементы')?.text?.join(' ')).toContain('1 500 ₽');
  });

  it('does not vary Russian pages by country', () => {
    expect(needsCountryPriceHeaders('/ru/')).toBe(false);
    expect(needsCountryPriceHeaders('/ru/terms/')).toBe(false);
    expect(needsCountryPriceHeaders('/')).toBe(true);
    expect(needsCountryPriceHeaders('/terms/')).toBe(true);
  });
});
