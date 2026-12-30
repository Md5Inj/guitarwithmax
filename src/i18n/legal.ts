import { site, usesRussianCopy, type Lang } from '../config/site';
import { formatApproxGbp, formatByn, formatRub, formatUsd, formatUsdPerGbp } from '../lib/pricing';

export function termsPriceList(lang: Lang, showGbp: boolean, showRub = false) {
  const { single, pass4, pass8 } = site.offers;
  const usd = (amount: number) => formatUsd(amount, lang);
  if (lang === 'by') {
    const byn = site.offersByn;
    return [`Разовый урок: ${formatByn(byn.single)}`, `Абонемент на 4 урока: ${formatByn(byn.pass4)}`, `Абонемент на 8 уроков: ${formatByn(byn.pass8)}`];
  }
  if (lang === 'ru' || showRub) {
    const rub = site.offersRub;
    return usesRussianCopy(lang)
      ? [`Разовый урок: ${formatRub(rub.single)}`, `Абонемент на 4 урока: ${formatRub(rub.pass4)}`, `Абонемент на 8 уроков: ${formatRub(rub.pass8)}`]
      : [`Single lesson: ${formatRub(rub.single)}`, `Pass for 4 lessons: ${formatRub(rub.pass4)}`, `Pass for 8 lessons: ${formatRub(rub.pass8)}`];
  }
  if (!showGbp) {
    return usesRussianCopy(lang)
      ? [`Разовый урок: ${usd(single)}`, `Абонемент на 4 урока: ${usd(pass4)}`, `Абонемент на 8 уроков: ${usd(pass8)}`]
      : [`Single lesson: ${usd(single)}`, `Pass for 4 lessons: ${usd(pass4)}`, `Pass for 8 lessons: ${usd(pass8)}`];
  }
  return usesRussianCopy(lang)
    ? [
        `Разовый урок: ${usd(single)} / ${formatApproxGbp(single)}`,
        `Абонемент на 4 урока: ${usd(pass4)} / ${formatApproxGbp(pass4)}`,
        `Абонемент на 8 уроков: ${usd(pass8)} / ${formatApproxGbp(pass8)}`,
        `Суммы в фунтах приблизительные, из расчёта около 1 GBP = ${formatUsdPerGbp('ru')}. Оплата проходит в долларах.`,
      ]
    : [
        `Single lesson: ${usd(single)} / ${formatApproxGbp(single)}`,
        `Pass for 4 lessons: ${usd(pass4)} / ${formatApproxGbp(pass4)}`,
        `Pass for 8 lessons: ${usd(pass8)} / ${formatApproxGbp(pass8)}`,
        `GBP amounts are approximate, at about 1 GBP = ${formatUsdPerGbp()}. Lessons are charged in USD.`,
      ];
}

export const legalSlugs = ['terms', 'refunds', 'delivery', 'privacy'] as const;
export type LegalSlug = (typeof legalSlugs)[number];

export interface LegalPage {
  title: string;
  short: string;
  description: string;
  sections: { id?: 'prices'; title: string; text?: string[]; list?: string[] }[];
}

export interface LegalContact {
  title: string;
  seller: string;
  address: string;
  phone: string;
  email: string;
}

interface LegalTexts extends Record<LegalSlug, LegalPage> {
  updated: string;
  contact: LegalContact;
}

function bynRefundText() {
  const { single, pass4 } = site.offersByn;
  return [
    `Вернуть абонемент можно в любой момент в течение года, пока он действует. Проведённые уроки считаются по цене разового, ${formatByn(single)}, остальное возвращается.`,
    `Например, вы заплатили ${formatByn(pass4)} за 4 урока и провели один. Вернётся ${formatByn(pass4)} − ${formatByn(single)} = ${formatByn(pass4 - single)}.`,
    'Когда год заканчивается, неиспользованные уроки сгорают, и деньги за них не возвращаются.',
  ];
}

function rubRefundText(lang: Lang) {
  const { single, pass4 } = site.offersRub;
  if (usesRussianCopy(lang)) {
    return [
      `Вернуть абонемент можно в любой момент в течение года, пока он действует. Проведённые уроки считаются по цене разового, ${formatRub(single)}, остальное возвращается.`,
      `Например, вы заплатили ${formatRub(pass4)} за 4 урока и провели один. Вернётся ${formatRub(pass4)} − ${formatRub(single)} = ${formatRub(pass4 - single)}.`,
      'Когда год заканчивается, неиспользованные уроки сгорают, и деньги за них не возвращаются.',
    ];
  }
  return [
    `You can return a pass at any time within its one-year term. Lessons already used are counted at the single price of ${formatRub(single)}, and the rest is refunded.`,
    `For example, you paid ${formatRub(pass4)} for 4 lessons and used one. The refund is ${formatRub(pass4)} − ${formatRub(single)} = ${formatRub(pass4 - single)}.`,
    'When the year is over, unused lessons expire and are not refunded.',
  ];
}

export function resolveLegalPage(lang: Lang, slug: LegalSlug, showGbp: boolean, showRub = false) {
  const texts = legal[lang];
  const page = texts[slug];
  let sections = page.sections;
  if (slug === 'terms') {
    sections = page.sections.map((section) => (section.id === 'prices' ? { ...section, list: termsPriceList(lang, showGbp, showRub) } : section));
  } else if (slug === 'refunds' && lang === 'by') {
    sections = page.sections.map((section) => (section.title === 'Абонементы' ? { ...section, text: bynRefundText() } : section));
  } else if (slug === 'refunds' && (lang === 'ru' || showRub)) {
    sections = page.sections.map((section) => (section.title === (usesRussianCopy(lang) ? 'Абонементы' : 'Passes') ? { ...section, text: rubRefundText(lang) } : section));
  }
  return { page: { ...page, sections }, updated: texts.updated, contact: texts.contact };
}

const { single, pass4 } = site.offers;

const en: LegalTexts = {
  updated: 'Last updated: 27 December 2026',
  contact: {
    title: 'Contact details',
    seller: `Individual entrepreneur ${site.owner}`,
    address: 'Address',
    phone: 'Phone and WhatsApp',
    email: 'Email',
  },
  terms: {
    title: 'Terms and conditions',
    short: 'Terms',
    description: 'Terms of online guitar lessons at GuitarWithMax: prices, booking, rescheduling and payment.',
    sections: [
      { title: 'Who provides the lessons', text: [`Lessons are provided by individual entrepreneur ${site.owner}, registered in Georgia. By booking or paying for a lesson you agree to these terms.`] },
      { title: 'What you get', text: ['One-on-one online guitar lessons over Zoom, in English or Russian. The first lesson lasts 30 minutes and is free. A paid lesson lasts one hour.'] },
      { id: 'prices', title: 'Prices', list: termsPriceList('en', false) },
      { title: 'Payment', text: ['Lessons and passes are paid for in advance. The price you see before paying is the price you pay. Your bank may add its own fee for currency conversion.'] },
      { title: 'Passes', text: ['A pass is valid for one year from the day of payment. It is personal and cannot be passed on to another student.'] },
      { title: 'Rescheduling and cancelling', text: ["You can reschedule or cancel a lesson with at least 24 hours' notice at no cost. If you cancel later or don't come, the lesson counts as used. If I have to cancel, you choose between a new time and a full refund."] },
      { title: 'Students under 18', text: ['Lessons for students under 18 are booked and paid for by a parent or guardian.'] },
      { title: 'Lesson materials', text: ['Notes and tabs I send you are for your own practice. Please do not publish or sell them.'] },
      { title: 'Governing law', text: ['These terms are governed by the law of Georgia. If something goes wrong, write to me first and we will try to settle it.'] },
    ],
  },
  refunds: {
    title: 'Refund policy',
    short: 'Refunds',
    description: 'When and how GuitarWithMax refunds single guitar lessons and lesson passes.',
    sections: [
      { title: 'Single lesson', list: ["Cancelled with at least 24 hours' notice: full refund or a new time, your choice.", "Cancelled later, or you didn't come: no refund.", 'Cancelled by me: full refund or a new time, your choice.'] },
      { title: 'Passes', text: [`You can return a pass at any time within its one-year term. Lessons already used are counted at the single price of ${formatUsd(single)}, and the rest is refunded.`, `For example, you paid ${formatUsd(pass4)} for 4 lessons and used one. The refund is ${formatUsd(pass4)} − ${formatUsd(single)} = ${formatUsd(pass4 - single)}.`, 'When the year is over, unused lessons expire and are not refunded.'] },
      { title: 'How to ask for a refund', text: [`Write to ${site.contacts.email} with your name and the date of payment. I refund the money within 7 days, to the same card or account you paid from. Your bank may take a few more days to show it.`] },
    ],
  },
  delivery: {
    title: 'Delivery policy',
    short: 'Delivery',
    description: 'How and when online guitar lessons at GuitarWithMax take place.',
    sections: [
      { title: 'How lessons are delivered', text: ['All lessons take place online over Zoom. Nothing is shipped, so there is no delivery fee.'] },
      { title: 'When', text: ['A lesson takes place at the date and time you choose when booking. Lessons from a pass can be used within one year from the day of payment.'] },
      { title: 'What you need', text: ['A guitar, a phone or laptop with a camera, headphones and an internet connection.'] },
      { title: "If the lesson can't take place", text: ["If the connection fails on my side or I can't come, we find a new time or I refund the lesson in full."] },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    short: 'Privacy',
    description: 'What personal data GuitarWithMax collects, why, and who processes it.',
    sections: [
      { title: 'What I collect', list: ['What you enter when booking: name, phone number, email and your comments.', 'Messages you send me by email, Telegram, WhatsApp or Instagram.', 'Payment records: amount, date and status.', 'Visit and advertising data: pages you open, buttons you press, the site or ad you came from, your approximate location, device type and ad interactions.', 'Server access logs: IP address, time, requested page, response status, referring page and browser type.', 'Session recordings: pages you open, clicks and scrolling, with form fields hidden and request bodies removed.'] },
      { title: 'Why', text: ['To hold lessons, contact you about them, accept payments, make refunds and keep the accounts required by law. I do not sell your data or use your name and contacts for advertising. I keep access logs to see how the site is used and to investigate faults or abuse. Google and Yandex process visit and ad interaction data to measure traffic and advertising. LogRocket records how the site is used so I can find confusing pages and fix them.'] },
      { title: 'Card details', text: ['If you pay by card online, you enter the card details on the secure page of the bank that processes the payment. I do not see or store your card number.'] },
      { title: 'Services that process data', list: ['Cal.com: booking calendar.', 'Zoom: video calls.', 'Cloudflare: website hosting, email forwarding and storage of access logs.', 'Google: the mailbox, visit statistics (Google Analytics) and advertising measurement/personalisation (Google Ads).', 'Yandex: visit statistics and advertising measurement (Yandex Metrica).', 'LogRocket: session recordings of visits to the site.', 'The bank that processes card payments.', 'Telegram, WhatsApp and Instagram, if you write to me there.'] },
      { title: 'Cookies', text: ['Google Analytics, Google Ads, Yandex Metrica and LogRocket collect visit data whenever you use the site. They may use cookies and similar technologies for measurement, personalisation and session recording. LogRocket does not store your IP address, hides form fields and removes request and response bodies. Booking details are sent to Cal.com to hold the lesson. Videos are loaded from YouTube and Instagram only after you press play, and these services may then set their own cookies.'] },
      { title: 'How long I keep it', text: ['While you take lessons, and after that for as long as the law requires for accounting. The rest is deleted at your request.'] },
      { title: 'Your rights', text: [`You can ask what data I have about you, correct it or have it deleted. Write to ${site.contacts.email}.`] },
    ],
  },
};

const ru: LegalTexts = {
  updated: 'Обновлено 27 декабря 2026 года',
  contact: {
    title: 'Контактные данные',
    seller: `Индивидуальный предприниматель ${site.owner}`,
    address: 'Адрес',
    phone: 'Телефон и WhatsApp',
    email: 'Почта',
  },
  terms: {
    title: 'Условия',
    short: 'Условия',
    description: 'Условия онлайн-уроков гитары GuitarWithMax: цены, запись, перенос и оплата.',
    sections: [
      { title: 'Кто проводит уроки', text: [`Уроки проводит индивидуальный предприниматель ${site.owner}, зарегистрированный в Грузии. Записываясь на урок или оплачивая его, вы соглашаетесь с этими условиями.`] },
      { title: 'Что вы получаете', text: ['Индивидуальные онлайн-уроки гитары в Zoom, на русском или английском. Первый урок длится 30 минут и бесплатный. Платный урок длится час.'] },
      { id: 'prices', title: 'Цены', list: termsPriceList('ru', false) },
      { title: 'Оплата', text: ['Уроки и абонементы оплачиваются заранее. Вы платите ту цену, которую видите перед оплатой. Ваш банк может взять свою комиссию за конвертацию валюты.'] },
      { title: 'Абонементы', text: ['Абонемент действует год со дня оплаты. Он личный, передать его другому ученику нельзя.'] },
      { title: 'Перенос и отмена', text: ['Перенести или отменить урок можно бесплатно, если предупредить хотя бы за 24 часа. Если отменить позже или не прийти, урок считается проведённым. Если урок отменяю я, вы выбираете: новое время или полный возврат.'] },
      { title: 'Ученики младше 18 лет', text: ['Уроки для учеников младше 18 лет бронирует и оплачивает родитель или опекун.'] },
      { title: 'Материалы уроков', text: ['Заметки и табы, которые я присылаю, предназначены для ваших занятий. Пожалуйста, не публикуйте и не продавайте их.'] },
      { title: 'Применимое право', text: ['К этим условиям применяется право Грузии. Если что-то пошло не так, сначала напишите мне, и мы постараемся договориться.'] },
    ],
  },
  refunds: {
    title: 'Возврат денег',
    short: 'Возврат',
    description: 'Когда и как GuitarWithMax возвращает деньги за разовые уроки гитары и абонементы.',
    sections: [
      { title: 'Разовый урок', list: ['Отменили хотя бы за 24 часа: полный возврат или новое время, на ваш выбор.', 'Отменили позже или не пришли: деньги не возвращаются.', 'Урок отменил я: полный возврат или новое время, на ваш выбор.'] },
      { title: 'Абонементы', text: [`Вернуть абонемент можно в любой момент в течение года, пока он действует. Проведённые уроки считаются по цене разового, ${formatUsd(single, 'ru')}, остальное возвращается.`, `Например, вы заплатили ${formatUsd(pass4, 'ru')} за 4 урока и провели один. Вернётся ${formatUsd(pass4, 'ru')} − ${formatUsd(single, 'ru')} = ${formatUsd(pass4 - single, 'ru')}.`, 'Когда год заканчивается, неиспользованные уроки сгорают, и деньги за них не возвращаются.'] },
      { title: 'Как вернуть деньги', text: [`Напишите на ${site.contacts.email}, укажите имя и дату оплаты. Я верну деньги в течение 7 дней на ту же карту или счёт, с которых вы платили. Банк может зачислять их ещё несколько дней.`] },
    ],
  },
  delivery: {
    title: 'Как проводятся уроки',
    short: 'Проведение уроков',
    description: 'Как и когда проходят онлайн-уроки гитары GuitarWithMax.',
    sections: [
      { title: 'Формат', text: ['Все уроки проходят онлайн в Zoom. Физической доставки нет, поэтому и платить за неё не нужно.'] },
      { title: 'Сроки', text: ['Урок проходит в день и час, которые вы выбрали при записи. Уроки по абонементу можно провести в течение года со дня оплаты.'] },
      { title: 'Что понадобится', text: ['Гитара, телефон или ноутбук с камерой, наушники и интернет.'] },
      { title: 'Если урок не состоялся', text: ['Если связь пропала с моей стороны или я не смог прийти, мы найдём новое время или я полностью верну деньги за урок.'] },
    ],
  },
  privacy: {
    title: 'Конфиденциальность',
    short: 'Конфиденциальность',
    description: 'Какие личные данные собирает GuitarWithMax, зачем и кто их обрабатывает.',
    sections: [
      { title: 'Что я собираю', list: ['То, что вы указываете при записи: имя, телефон, почту и комментарий.', 'Сообщения, которые вы пишете мне на почту, в Telegram, WhatsApp или Instagram.', 'Сведения об оплате: сумму, дату и статус.', 'Данные о посещениях и рекламе: какие страницы вы открыли, какие кнопки нажали, с какого сайта или рекламы пришли, примерное местоположение, тип устройства и взаимодействия с рекламой.', 'Серверные логи доступа: IP-адрес, время, запрошенную страницу, статус ответа, страницу перехода и тип браузера.', 'Записи сессий: какие страницы вы открывали, клики и прокрутку; поля форм скрываются, тела запросов удаляются.'] },
      { title: 'Зачем', text: ['Чтобы проводить уроки, связываться с вами, принимать оплату, возвращать деньги и вести учёт, которого требует закон. Я не продаю ваши данные и не использую ваше имя и контакты для рекламы. Логи доступа храню, чтобы видеть, как пользуются сайтом, и разбирать сбои или злоупотребления. Google и Яндекс обрабатывают данные о посещениях и взаимодействиях с рекламой, чтобы измерять посещаемость и эффективность рекламы. LogRocket записывает, как пользуются сайтом, чтобы я мог найти неудобные страницы и исправить их.'] },
      { title: 'Данные карты', text: ['Если вы платите картой онлайн, данные карты вводятся на защищённой странице банка, который проводит платёж. Я не вижу и не храню номер карты.'] },
      { title: 'Какие сервисы обрабатывают данные', list: ['Cal.com: календарь записи.', 'Zoom: видеозвонки.', 'Cloudflare: хостинг сайта, пересылка почты и хранение логов доступа.', 'Google: почтовый ящик, статистика посещений (Google Аналитика) и измерение/персонализация рекламы (Google Ads).', 'Яндекс: статистика посещений и измерение рекламы (Яндекс Метрика).', 'LogRocket: записи сессий посещений сайта.', 'Банк, который проводит оплату картой.', 'Telegram, WhatsApp и Instagram, если вы пишете мне там.'] },
      { title: 'Cookie', text: ['Google Аналитика, Google Ads, Яндекс Метрика и LogRocket собирают данные о посещениях при использовании сайта. Они могут использовать cookie и похожие технологии для измерения, персонализации рекламы и записи сессий. LogRocket не сохраняет ваш IP-адрес, скрывает поля форм и удаляет тела запросов и ответов. Данные записи уходят в Cal.com, чтобы провести урок. Видео загружаются с YouTube и Instagram только после нажатия на кнопку воспроизведения; после этого эти сервисы могут использовать свои cookie.'] },
      { title: 'Сколько хранятся данные', text: ['Пока вы занимаетесь, а потом столько, сколько требует закон для учёта. Остальное удаляется по вашей просьбе.'] },
      { title: 'Ваши права', text: [`Вы можете узнать, какие данные о вас у меня есть, исправить их или попросить удалить. Напишите на ${site.contacts.email}.`] },
    ],
  },
};

export const legal: Record<Lang, LegalTexts> = { en, ru, by: ru };
