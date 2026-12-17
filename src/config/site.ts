export const site = {
  blogEnabled: false,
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
  analytics: { google: 'G-YFBC0C035H', yandex: 115062791 },
  booking: {
    origin: 'https://app.cal.com',
    free: 'maxim-romashko-ud3tnl/free-lesson',
    paid: 'maxim-romashko-ud3tnl/guitar-lesson',
    paidEventId: 8324883,
  },
  offers: { first: 0, single: 30, pass4: 110, pass8: 210 },
} as const;

export type Lang = 'en' | 'ru';
