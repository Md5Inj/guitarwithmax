export type HourFormat = '12' | '24';

export type MonthCell = {
  key: string;
  day: number;
  inMonth: boolean;
};

const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string) {
  return email.test(value.trim().toLowerCase());
}

export function confirmationPath(lang: string) {
  if (lang === 'by') return '/by/booking-confirmed/';
  return `${lang === 'ru' ? '/ru' : ''}/booking-confirmed/`;
}

export function isoDayInZone(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function monthCursorInZone(date: Date, timeZone: string) {
  const [year, month] = isoDayInZone(date, timeZone).split('-').map(Number);
  return { year, month };
}

export function shiftMonth(cursor: { year: number; month: number }, step: number) {
  const date = new Date(Date.UTC(cursor.year, cursor.month - 1 + step, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export function monthGrid(year: number, month: number, mondayFirst: boolean): MonthCell[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const weekday = first.getUTCDay();
  const pad = mondayFirst ? (weekday + 6) % 7 : weekday;
  const start = new Date(first);
  start.setUTCDate(1 - pad);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { key, day: date.getUTCDate(), inMonth: date.getUTCMonth() === month - 1 };
  });
}

export function visibleRange(cells: MonthCell[]) {
  return { start: cells[0].key, end: cells[cells.length - 1].key };
}

export function formatSlotTime(value: string, lang: string, timeZone: string, hourFormat: HourFormat) {
  return new Intl.DateTimeFormat(lang, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: hourFormat === '12',
    timeZone,
  }).format(new Date(value));
}

export function formatSlotRange(value: string, lang: string, timeZone: string, hourFormat: HourFormat) {
  const start = new Date(value);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const date = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(start);
  const from = formatSlotTime(value, lang, timeZone, hourFormat);
  const to = formatSlotTime(end.toISOString(), lang, timeZone, hourFormat);
  return { date, time: `${from} – ${to}` };
}

export function gmtOffset(timeZone: string, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(date);
  return parts.find((part) => part.type === 'timeZoneName')?.value.replace('GMT', 'GMT') ?? 'GMT';
}

function offsetMinutes(offset: string) {
  const match = offset.match(/GMT([+-])(\d+)(?::(\d+))?/);
  if (!match) return 0;
  const sign = match[1] === '-' ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3] || 0));
}

export function listTimeZones() {
  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['UTC'];
  return zones
    .map((id) => ({ id, label: id.replace(/_/g, ' '), offset: gmtOffset(id) }))
    .sort((a, b) => offsetMinutes(a.offset) - offsetMinutes(b.offset) || a.label.localeCompare(b.label));
}

export function defaultHourFormat(lang: string): HourFormat {
  return lang.startsWith('ru') || lang.startsWith('by') ? '24' : '12';
}
