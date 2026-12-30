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
