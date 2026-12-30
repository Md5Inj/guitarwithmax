import { site, type Lang } from '../config/site';
import type { Dictionary } from '../i18n/en';

export type MessengerId = (typeof site.messengerOrder)[Lang][number];

export type MessengerLink = {
  href: string;
  label: string;
  sub: string;
  icon: MessengerId;
  external: true;
};

export type ContactCard = MessengerLink | {
  href: string;
  label: string;
  sub: string;
  icon: 'mail';
  external: false;
};

const messengerMeta = {
  whatsapp: { href: site.contacts.whatsapp, label: 'WhatsApp' },
  telegram: { href: site.contacts.telegram, label: 'Telegram', sub: site.contacts.telegramHandle },
  instagram: { href: site.contacts.instagram, label: 'Instagram', sub: site.contacts.instagramHandle },
} as const;

export function langFromPath(pathname: string): Lang {
  if (pathname === '/by' || pathname.startsWith('/by/')) return 'by';
  if (pathname === '/ru' || pathname.startsWith('/ru/')) return 'ru';
  return 'en';
}

export function messengerLinks(lang: Lang, message: string): MessengerLink[] {
  return site.messengerOrder[lang].map((icon) => {
    const meta = messengerMeta[icon];
    return {
      href: meta.href,
      label: meta.label,
      sub: 'sub' in meta ? meta.sub : message,
      icon,
      external: true as const,
    };
  });
}

export function contactCards(lang: Lang, social: Dictionary['social']): ContactCard[] {
  return [
    ...messengerLinks(lang, social.message),
    {
      href: 'mailto:' + site.contacts.email,
      label: social.email,
      sub: site.contacts.email,
      icon: 'mail',
      external: false,
    },
  ];
}
