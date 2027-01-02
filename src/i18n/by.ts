import { site } from '../config/site';
import { formatByn, passLessonPrice } from '../lib/pricing';
import type { Dictionary } from './en';
import ru from './ru';

const { single, pass4, pass8 } = site.offersByn;

const by: Dictionary = {
  ...ru,
  lang: 'by',
  path: '/by/',
  locale: 'ru_BY',
  alternate: { lang: 'en', path: '/', locale: 'en_US', short: 'EN', long: 'English version' },
  meta: {
    ...ru.meta,
    description:
      `Индивидуальные уроки гитары онлайн в Zoom для начинающих и не только. Учите любимые песни с гитаристом Максимом. Первый урок 30 минут бесплатно, дальше ${formatByn(single)} за час.`,
  },
  booking: {
    ...ru.booking,
    problemLink: 'Нешта не працуе?',
  },
  bookingConfirmation: {
    title: 'Вы адправілі заявку на бронь',
    description:
      'Максім напіше вам у выбраны мессенджэр, каб пацвердзіць урок. Спасылка на Zoom зʼявіцца пасля пацверджання.',
    prepLink: 'Як падрыхтавацца да ўрока ў Zoom',
    contactTitle: 'Ёсць пытанні? Напішыце мне',
    backToHome: 'На галоўную',
  },
  lessonPrep: {
    title: 'Падрыхтоўка да анлайн-уроку',
    description:
      'Усталюйце Zoom, праверце камеру і мікрафон і выберыце ціхае месца перад урокам гітары.',
    intro: 'Некалькі хвілін на налады дапамогуць пачаць урок у час і зусім сканцэнтравацца на гры.',
    equipmentTitle: 'Што патрэбна для анлайн-урока?',
    equipmentText:
      'Гітара, тэлефон або ноўтбук з камерай і стабільны інтэрнэт. Пастаўце камеру так, каб былі бачныя абедве рукі. Навушнікі зручней, але не абавязковыя.',
    zoomGuide: 'Інструкцыя Zoom: усталёўка, праверка камеры і мікрафона',
    checklistTitle: 'Перад урокам',
    points: [
      'Усталюйце праграму Zoom на тэлефон або камп’ютар загадзя.',
      'Праверце камеру і мікрафон у Zoom да пачатку ўрока.',
      'Выберыце ціхае месца з добрым святлом, дзе зручна сядзець з гітарай.',
      'Падрыхтуйце наладжаную гітару.',
      'Падключыце навушнікі або ўключыце дынамік, каб добра чуваць мяне.',
    ],
  },
  problem: {
    title: 'Нешта не працуе?',
    lead: 'Коратка апішыце, што зламалася на сайце. Калі патрэбны адказ, выберыце, куды напісаць.',
    delivery: 'Адкажу абраным спосабам.',
    what: 'Што здарылася?',
    whatPlaceholder: 'Не адкрываецца каляндар запісу.',
    channel: 'Куды адказаць?',
    email: 'Электронная пошта',
    instagram: 'Нік у Instagram',
    whatsapp: 'Нумар WhatsApp з кодам краіны',
    telegram: 'Нік у Telegram',
    send: 'Адправіць',
    sending: 'Адпраўляю…',
    sent: 'Дзякуй, паведамленне атрымаў.',
    invalid: 'Апішыце, што здарылася, і пакіньце кантакт.',
    failed: 'Не атрымалася адправіць. Паспрабуйце яшчэ раз.',
    close: 'Закрыць',
  },
  prices: {
    ...ru.prices,
    items: [
      { offer: 'first', title: 'Первый урок', price: 'Бесплатно', gbp: '', note: '30 минут', gbpNote: '', text: 'Знакомимся, слушаю, как вы играете, ставим цель. Не подойдёт, ничего не должны.' },
      { offer: 'single', title: 'Разовый урок', price: formatByn(single), gbp: '', note: 'за час', gbpNote: '', text: 'Часовой урок, заметки и табы, связь между уроками.' },
      { offer: 'pass4', title: 'Абонемент на 4 урока', price: formatByn(pass4), gbp: '', note: `${formatByn(passLessonPrice(4, 'byn'))} за урок`, gbpNote: '', text: 'Четыре часовых урока. Удобно заниматься раз в неделю.' },
      { offer: 'pass8', title: 'Абонемент на 8 уроков', price: formatByn(pass8), gbp: '', note: `${formatByn(passLessonPrice(8, 'byn'))} за урок`, gbpNote: '', text: 'Восемь часовых уроков: два раза в неделю или на более долгий срок.' },
    ],
  },
};

export default by;
