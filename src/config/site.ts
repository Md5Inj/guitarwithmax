export const site = {
  blogEnabled: true,
  url: 'https://guitarwithmax.com',
  brand: 'GuitarWithMax',
  owner: 'Maksim Ramashka',
  ownerShort: 'Max',
  themeColor: '#12111d',
  ogImage: '/assets/og.jpg',
  contacts: {
    telegram: 'https://t.me/maksimramashka_old',
    instagram: 'https://instagram.com/maksimramashka',
    instagramProfile: 'https://www.instagram.com/maksimramashka/',
    whatsapp: 'https://wa.me/995595077826',
    phone: '+995 595 07 78 26',
    email: 'contact@guitarwithmax.com',
    address: '1st Politsia Dead End N5, floor 2, apt. 4a, Samgori district, 0137 Tbilisi, Georgia',
  },
  analytics: {
    google: 'G-YFBC0C035H',
    googleTagManager: 'GTM-WGPC82GV',
    yandex: 115062791,
    logrocket: 'q7jbvh/guitarwithmax',
  },
  booking: {
    origin: 'https://app.cal.com',
    free: 'maxim-romashko-ud3tnl/free-lesson',
  },
  offers: { first: 0, single: 30, pass4: 110, pass8: 210 },
  // Display rate only: lessons are charged in USD.
  usdPerGbp: 1.28,
} as const;

export type Lang = 'en' | 'ru';

export function formatUsd(amount: number, lang: Lang = 'en') {
  const rounded = Math.round(amount * 100) / 100;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return '$' + (lang === 'ru' ? text.replace('.', ',') : text);
}

export function gbpFromUsd(amount: number) {
  return Math.round(amount / site.usdPerGbp);
}

export function formatUsdPerGbp(lang: Lang = 'en') {
  return formatUsd(site.usdPerGbp, lang);
}

export function formatGbp(amount: number) {
  return '£' + gbpFromUsd(amount);
}

export function formatApproxGbp(amount: number) {
  return '~' + formatGbp(amount);
}

export function passLessonPrice(lessons: 4 | 8) {
  return site.offers[lessons === 4 ? 'pass4' : 'pass8'] / lessons;
}

export function passSavingLabel(lessons: 4 | 8) {
  const total = site.offers[lessons === 4 ? 'pass4' : 'pass8'];
  return `−${Math.floor((1 - total / (lessons * site.offers.single)) * 100)}%`;
}

export function showGbpForCountry(country: string | null | undefined) {
  return country?.trim().toUpperCase() === 'GB';
}

export function applyCountryPriceHeaders(headers: Headers) {
  headers.set('Cache-Control', 'private, no-store');
  const vary = headers.get('Vary');
  const parts = vary ? vary.split(',').map((part) => part.trim()).filter(Boolean) : [];
  if (!parts.some((part) => part.toLowerCase() === 'cf-ipcountry')) parts.push('CF-IPCountry');
  headers.set('Vary', parts.join(', '));
}
