import { site, type Lang } from '../config/site';

export function formatUsd(amount: number, lang: Lang = 'en') {
  const rounded = Math.round(amount * 100) / 100;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return '$' + (lang === 'en' ? text : text.replace('.', ','));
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

export function formatRub(amount: number) {
  const rounded = Math.round(amount * 100) / 100;
  const [whole, fraction] = (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2)).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${fraction ? `${grouped},${fraction}` : grouped} ₽`;
}

export function formatByn(amount: number) {
  const rounded = Math.round(amount);
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped} BYN`;
}

export function formatApproxGbp(amount: number) {
  return '~' + formatGbp(amount);
}

export function passLessonPrice(lessons: 4 | 8, currency: 'usd' | 'rub' | 'byn' = 'usd') {
  const offers = currency === 'rub' ? site.offersRub : currency === 'byn' ? site.offersByn : site.offers;
  return offers[lessons === 4 ? 'pass4' : 'pass8'] / lessons;
}

export function passSavingLabel(lessons: 4 | 8) {
  const total = site.offers[lessons === 4 ? 'pass4' : 'pass8'];
  return `−${Math.floor((1 - total / (lessons * site.offers.single)) * 100)}%`;
}

export function showGbpForCountry(country: string | null | undefined) {
  return country?.trim().toUpperCase() === 'GB';
}

export function showRubForCountry(country: string | null | undefined) {
  return country?.trim().toUpperCase() === 'RU';
}

export function showGbpFromRequest(request: Request) {
  return showGbpForCountry(request.headers.get('CF-IPCountry'));
}

export function showRubFromRequest(request: Request) {
  return showRubForCountry(request.headers.get('CF-IPCountry'));
}

export function applyCountryPriceHeaders(headers: Headers) {
  headers.set('Cache-Control', 'private, no-store');
  const vary = headers.get('Vary');
  const parts = vary ? vary.split(',').map((part) => part.trim()).filter(Boolean) : [];
  if (!parts.some((part) => part.toLowerCase() === 'cf-ipcountry')) parts.push('CF-IPCountry');
  headers.set('Vary', parts.join(', '));
}
