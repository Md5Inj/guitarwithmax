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
    telegramHandle: '@maksimramashka_old',
    instagramHandle: '@maksimramashka',
  },
  messengerOrder: {
    en: ['whatsapp', 'telegram', 'instagram'],
    ru: ['telegram', 'whatsapp', 'instagram'],
    by: ['telegram', 'whatsapp', 'instagram'],
  },
  analytics: {
    google: 'G-YFBC0C035H',
    googleAds: 'AW-18636477962',
    googleAdsBookConversion: 'AW-18636477962/MT5QCK6-_cwdEIqsyLZF',
    googleTagManager: 'GTM-WGPC82GV',
    yandex: 115062791,
    logrocket: 'q7jbvh/guitarwithmax',
  },
  booking: {
    origin: 'https://app.cal.com',
    api: 'https://api.cal.com',
    free: 'maxim-romashko-ud3tnl/free-lesson',
    eventTypeId: 8272608,
    freeRussia: 'maxim-romashko-ud3tnl/free-lesson-russia',
    eventTypeIdRussia: 8476305,
  },
  offers: { first: 0, single: 30, pass4: 110, pass8: 210 },
  // Russia sees these amounts only, in rubles. Same pass discount as the dollar offers.
  offersRub: { first: 0, single: 1500, pass4: 5500, pass8: 10500 },
  // Belarus site prices, hardcoded in whole BYN. Same pass discounts as the other offers.
  offersByn: { first: 0, single: 40, pass4: 147, pass8: 282 },
  // Display rate only: lessons are charged in USD.
  usdPerGbp: 1.28,
} as const;

export type Lang = 'en' | 'ru' | 'by';
export type CopyLang = 'en' | 'ru';

export function copyLang(lang: Lang): CopyLang {
  return lang === 'en' ? 'en' : 'ru';
}

export function usesRussianCopy(lang: Lang) {
  return lang !== 'en';
}

export function freeLessonBooking(lang: string) {
  if (lang === 'ru' || lang === 'by') {
    return { slug: site.booking.freeRussia, eventTypeId: site.booking.eventTypeIdRussia };
  }
  return { slug: site.booking.free, eventTypeId: site.booking.eventTypeId };
}

export function freeLessonUrl(lang: string) {
  return `https://cal.com/${freeLessonBooking(lang).slug}`;
}
