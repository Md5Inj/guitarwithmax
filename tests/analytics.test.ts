import { describe, expect, it } from 'vitest';
import { bookingSource, eventLocale, pageLocale } from '../src/lib/analytics';

describe('analytics helpers', () => {
  it('reads locale from the page path', () => {
    expect(pageLocale('/')).toBe('en');
    expect(pageLocale('/blog/hello/')).toBe('en');
    expect(pageLocale('/ru/')).toBe('ru');
    expect(pageLocale('/ru/booking-confirmed/')).toBe('ru');
    expect(pageLocale('/by/')).toBe('by');
    expect(pageLocale('/by/blog/hello/')).toBe('by');
  });

  it('keeps known booking openers and falls back to other', () => {
    expect(bookingSource('hero')).toBe('hero');
    expect(bookingSource('price')).toBe('price');
    expect(bookingSource('sticky')).toBe('sticky');
    expect(bookingSource('final')).toBe('other');
    expect(bookingSource(undefined)).toBe('other');
  });

  it('prefers a valid event locale over the path', () => {
    expect(eventLocale({ locale: 'by' })).toBe('by');
    expect(eventLocale({ locale: 'de' })).toBe(pageLocale());
    expect(eventLocale(undefined)).toBe(pageLocale());
  });
});
