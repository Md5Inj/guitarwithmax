import { freeLessonBooking, site } from '../config/site';
import { isValidEmail } from '../lib/booking';

const slotsVersion = '2024-09-04';
const bookingsVersion = '2026-02-25';
const eventTypesVersion = '2024-06-14';
const bookingUsername = site.booking.free.split('/')[0] ?? '';
const descriptionTtlMs = 5 * 60 * 1000;

let descriptionCache: { expires: number; map: Map<number, string> } | null = null;

export function clearBookingEventDescriptionCache() {
  descriptionCache = null;
}
const day = /^\d{4}-\d{2}-\d{2}$/;
const zone = /^[A-Za-z0-9_+\-/]{1,64}$/;
const messengerChoices: Record<'en' | 'ru', Set<string>> = {
  en: new Set(['Telegram', 'WhatsApp', 'Instagram', 'VK', 'Other']),
  ru: new Set(['Telegram', 'WhatsApp', 'Instagram', 'MAX', 'VK', 'Другое']),
};

function validMessenger(lang: string, messenger: string) {
  const choices = lang === 'ru' || lang === 'by' ? messengerChoices.ru : messengerChoices.en;
  return choices.has(messenger);
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) return false;
  const fetchSite = request.headers.get('sec-fetch-site');
  return fetchSite === null || fetchSite === 'same-origin';
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function clip(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function calErrorText(body: unknown) {
  if (!body || typeof body !== 'object') return '';
  const row = body as Record<string, unknown>;
  const nested = row.error && typeof row.error === 'object' ? row.error as Record<string, unknown> : null;
  return [row.message, typeof row.error === 'string' ? row.error : '', nested?.message, nested?.code, nested?.error]
    .filter((value) => typeof value === 'string' && value)
    .join(' ')
    .toLowerCase();
}

function bookingCreateFailure(status: number, body: unknown) {
  const text = calErrorText(body);
  const taken = status === 409
    || /already (has|booked)|conflict|no available|not available|unavailable|cannot be booked|in the past|minimum booking|booking notice/.test(text);
  if (taken) return json({ error: 'taken' }, 409);
  if (status === 400) return json({ error: 'invalid' }, 400);
  return json({ error: 'unavailable' }, 502);
}

async function loadEventDescriptions() {
  const now = Date.now();
  if (descriptionCache && descriptionCache.expires > now) return descriptionCache.map;
  if (!bookingUsername) return descriptionCache?.map ?? new Map<number, string>();

  try {
    const result = await cal(
      `/v2/event-types?username=${encodeURIComponent(bookingUsername)}`,
      { method: 'GET' },
      eventTypesVersion,
    );
    if (!result.ok || !result.body || typeof result.body !== 'object') {
      return descriptionCache?.map ?? new Map<number, string>();
    }
    const rows = (result.body as { data?: unknown }).data;
    const map = new Map<number, string>();
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const { id, description } = row as { id?: unknown; description?: unknown };
        if (typeof id === 'number' && typeof description === 'string') {
          const text = description.trim();
          if (text) map.set(id, text);
        }
      }
    }
    descriptionCache = { expires: now + descriptionTtlMs, map };
    return map;
  } catch {
    return descriptionCache?.map ?? new Map<number, string>();
  }
}

export async function freeLessonEventDescription(lang: string) {
  const { eventTypeId } = freeLessonBooking(lang);
  return (await loadEventDescriptions()).get(eventTypeId) ?? '';
}

async function cal(path: string, init: RequestInit, version: string) {
  const response = await fetch(`${site.booking.api}${path}`, {
    ...init,
    headers: {
      'cal-api-version': version,
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  const body = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, body };
}

export async function listBookingSlots(request: Request) {
  const url = new URL(request.url);
  const start = url.searchParams.get('start') ?? '';
  const end = url.searchParams.get('end') ?? '';
  const timeZone = url.searchParams.get('timeZone') ?? '';
  const lang = url.searchParams.get('lang') ?? '';
  if (!day.test(start) || !day.test(end) || !zone.test(timeZone) || start > end) {
    return json({ error: 'invalid' }, 400);
  }

  const query = new URLSearchParams({
    eventTypeId: String(freeLessonBooking(lang).eventTypeId),
    start,
    end,
    timeZone,
  });
  try {
    const result = await cal(`/v2/slots?${query}`, { method: 'GET' }, slotsVersion);
    if (!result.ok || !result.body || typeof result.body !== 'object') return json({ error: 'unavailable' }, 502);
    const data = (result.body as { data?: unknown }).data;
    return json({ slots: data && typeof data === 'object' ? data : {} });
  } catch {
    return json({ error: 'unavailable' }, 502);
  }
}

export async function createBooking(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const payload = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!payload) return json({ error: 'invalid' }, 400);

  const name = clip(payload.name, 80);
  const mail = clip(payload.email, 120).toLowerCase();
  const notes = clip(payload.notes, 500);
  const messenger = clip(payload.messenger, 40);
  const contact = clip(payload.contact, 120);
  const timeZone = clip(payload.timeZone, 64);
  const startRaw = clip(payload.start, 40);
  const lang = clip(payload.lang, 8);
  const start = new Date(startRaw);
  if (
    !name
    || !isValidEmail(mail)
    || !zone.test(timeZone)
    || Number.isNaN(start.getTime())
    || !validMessenger(lang, messenger)
    || !contact
  ) {
    return json({ error: 'invalid' }, 400);
  }

  const bookingFieldsResponses: Record<string, string> = {
    messenger,
    contact,
  };
  if (notes) bookingFieldsResponses.notes = notes;

  try {
    const result = await cal('/v2/bookings', {
      method: 'POST',
      body: JSON.stringify({
        eventTypeId: freeLessonBooking(lang).eventTypeId,
        start: start.toISOString(),
        attendee: { name, email: mail, timeZone },
        ...(Object.keys(bookingFieldsResponses).length ? { bookingFieldsResponses } : {}),
      }),
    }, bookingsVersion);
    if (result.ok) return json({ ok: true });
    return bookingCreateFailure(result.status, result.body);
  } catch {
    return json({ error: 'unavailable' }, 502);
  }
}
