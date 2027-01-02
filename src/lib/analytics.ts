export type AnalyticsLocale = 'en' | 'ru' | 'by';

export function pageLocale(pathname = typeof location === 'undefined' ? '/' : location.pathname): AnalyticsLocale {
  if (pathname === '/by' || pathname.startsWith('/by/')) return 'by';
  if (pathname === '/ru' || pathname.startsWith('/ru/')) return 'ru';
  return 'en';
}

export function bookingSource(value: string | undefined) {
  return value === 'hero' || value === 'price' || value === 'sticky' ? value : 'other';
}

export function eventLocale(detail: unknown): AnalyticsLocale {
  if (detail && typeof detail === 'object' && 'locale' in detail) {
    const locale = (detail as { locale?: unknown }).locale;
    if (locale === 'en' || locale === 'ru' || locale === 'by') return locale;
  }
  return pageLocale();
}

export function emitAnalytics(name: string, detail: Record<string, string> = {}) {
  document.dispatchEvent(new CustomEvent(name, {
    detail: { locale: pageLocale(), ...detail },
  }));
}
