import { describe, expect, it } from 'vitest';
import { localeHref, localeSwitcherHrefs } from '../src/lib/locale-switch';

describe('localeHref', () => {
  it('builds locale roots', () => {
    expect(localeHref('en')).toBe('/');
    expect(localeHref('ru')).toBe('/ru/');
    expect(localeHref('by')).toBe('/by/');
  });

  it('keeps the same path suffix on every locale', () => {
    expect(localeHref('en', 'lesson-prep')).toBe('/lesson-prep/');
    expect(localeHref('ru', 'lesson-prep')).toBe('/ru/lesson-prep/');
    expect(localeHref('by', 'lesson-prep')).toBe('/by/lesson-prep/');
  });
});

describe('localeSwitcherHrefs', () => {
  it('sends Belarusian visitors home when lesson prep has no /by/ page', () => {
    const hrefs = localeSwitcherHrefs('lesson-prep', { by: '' });
    expect(hrefs.en).toBe('/lesson-prep/');
    expect(hrefs.ru).toBe('/ru/lesson-prep/');
    expect(hrefs.by).toBe('/by/');
  });

  it('maps blog slugs per locale', () => {
    const hrefs = localeSwitcherHrefs('blog/en-slug', {
      en: 'blog/en-slug',
      ru: 'blog/ru-slug',
      by: 'blog/ru-slug',
    });
    expect(hrefs.ru).toBe('/ru/blog/ru-slug/');
    expect(hrefs.by).toBe('/by/blog/ru-slug/');
    expect(hrefs.en).toBe('/blog/en-slug/');
  });
});