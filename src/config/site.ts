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
} as const;

export type Lang = 'en' | 'ru';

export function formatUsd(amount: number, lang: Lang = 'en') {
  const rounded = Math.round(amount * 100) / 100;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return '$' + (lang === 'ru' ? text.replace('.', ',') : text);
}

export function passLessonPrice(lessons: 4 | 8) {
  return site.offers[lessons === 4 ? 'pass4' : 'pass8'] / lessons;
}
