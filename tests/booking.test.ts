import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  confirmationPath,
  defaultHourFormat,
  formatSlotRange,
  formatSlotTime,
  isValidEmail,
  listTimeZones,
  monthGrid,
  shiftMonth,
  visibleRange,
} from '../src/lib/booking';
import { freeLessonBooking, freeLessonUrl } from '../src/config/site';
import {
  clearBookingEventDescriptionCache,
  createBooking,
  freeLessonEventDescription,
  listBookingSlots,
} from '../src/server/calBooking';

afterEach(() => {
  clearBookingEventDescriptionCache();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('booking helpers', () => {
  it('builds a Sunday-first December 2026 grid with neighbouring days', () => {
    const cells = monthGrid(2026, 12, false);
    expect(cells).toHaveLength(42);
    expect(cells[0]).toEqual({ key: '2026-11-29', day: 29, inMonth: false });
    expect(cells.find((cell) => cell.key === '2026-12-27')).toEqual({ key: '2026-12-27', day: 27, inMonth: true });
    expect(visibleRange(cells)).toEqual({ start: '2026-11-29', end: '2027-01-09' });
  });

  it('builds a Monday-first grid for Russian', () => {
    const cells = monthGrid(2026, 12, true);
    expect(cells[0].key).toBe('2026-11-30');
  });

  it('shifts months across year boundaries', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
  });

  it('formats slot times in 12h and 24h', () => {
    const start = '2026-12-27T20:00:00.000Z';
    expect(formatSlotTime(start, 'en-US', 'Europe/Minsk', '12')).toMatch(/11:00\sPM/i);
    expect(formatSlotTime(start, 'ru-RU', 'Europe/Minsk', '24')).toMatch(/23:00/);
    expect(formatSlotRange(start, 'en-US', 'America/New_York', '12').time).toMatch(/3:00\sPM/i);
  });

  it('validates emails and confirmation paths', () => {
    expect(isValidEmail('student@example.com')).toBe(true);
    expect(isValidEmail('bad')).toBe(false);
    expect(confirmationPath('en')).toBe('/booking-confirmed/');
    expect(confirmationPath('ru')).toBe('/ru/booking-confirmed/');
    expect(confirmationPath('by')).toBe('/by/booking-confirmed/');
    expect(defaultHourFormat('ru-RU')).toBe('24');
    expect(defaultHourFormat('en-US')).toBe('12');
  });

  it('keeps English and Russian free-lesson Cal.com events separate', () => {
    expect(freeLessonUrl('en')).toBe('https://cal.com/maxim-romashko-ud3tnl/free-lesson');
    expect(freeLessonUrl('ru')).toBe('https://cal.com/maxim-romashko-ud3tnl/free-lesson-russia');
    expect(freeLessonUrl('by')).toBe('https://cal.com/maxim-romashko-ud3tnl/free-lesson-russia');
    expect(freeLessonBooking('en').eventTypeId).toBe(8272608);
    expect(freeLessonBooking('ru').eventTypeId).toBe(8476305);
    expect(freeLessonBooking('by').eventTypeId).toBe(8476305);
  });

  it('lists timezones with Cal.com-style labels and GMT offsets', () => {
    const zones = listTimeZones();
    const minsk = zones.find((zone) => zone.id === 'Europe/Minsk');
    const newYork = zones.find((zone) => zone.id === 'America/New_York');
    expect(minsk).toMatchObject({ label: 'Europe/Minsk' });
    expect(minsk?.offset).toMatch(/^GMT/);
    expect(newYork?.label).toBe('America/New York');
    expect(zones.findIndex((zone) => zone.offset === 'GMT-11')).toBeLessThan(zones.findIndex((zone) => zone.id === 'Europe/Minsk'));
  });
});

describe('booking API', () => {
  it('loads free-lesson event descriptions from Cal.com', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      data: [
        { id: 8272608, description: 'English event description' },
        { id: 8476305, description: 'Russian event description' },
      ],
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await freeLessonEventDescription('en')).toBe('English event description');
    expect(await freeLessonEventDescription('ru')).toBe('Russian event description');
    expect(await freeLessonEventDescription('by')).toBe('Russian event description');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String((fetchMock.mock.calls[0] as unknown as [string])[0])).toContain('event-types?username=maxim-romashko-ud3tnl');
  });

  it('rejects invalid slot queries', async () => {
    const response = await listBookingSlots(new Request('http://127.0.0.1:4321/api/booking/slots?start=nope&end=2026-12-31&timeZone=Europe/Minsk'));
    expect(response.status).toBe(400);
  });

  it('returns slots from Cal.com', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      data: { '2026-12-28': [{ start: '2026-12-28T09:00:00.000+03:00' }] },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await listBookingSlots(new Request('http://127.0.0.1:4321/api/booking/slots?start=2026-12-28&end=2026-12-28&timeZone=Europe/Minsk'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ slots: { '2026-12-28': [{ start: '2026-12-28T09:00:00.000+03:00' }] } });
    expect(String((fetchMock.mock.calls[0] as unknown as [string])[0])).toContain('eventTypeId=8272608');
  });

  it('loads Russian slots from the Russia free-lesson event', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      data: { '2026-12-28': [{ start: '2026-12-28T09:00:00.000+03:00' }] },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await listBookingSlots(new Request('http://127.0.0.1:4321/api/booking/slots?start=2026-12-28&end=2026-12-28&timeZone=Europe/Moscow&lang=ru'));
    expect(response.status).toBe(200);
    expect(String((fetchMock.mock.calls[0] as unknown as [string])[0])).toContain('eventTypeId=8476305');
  });

  it('rejects bookings from another origin', async () => {
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
      body: JSON.stringify({ name: 'Ann', email: 'ann@example.com', start: '2026-12-28T06:00:00Z', timeZone: 'Europe/Minsk' }),
    }));
    expect(response.status).toBe(403);
  });

  it('rejects incomplete booking details', async () => {
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' },
      body: JSON.stringify({ name: '', email: 'bad', start: 'nope', timeZone: 'Europe/Minsk' }),
    }));
    expect(response.status).toBe(400);
  });

  it('creates a booking through Cal.com', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ status: 'success' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' },
      body: JSON.stringify({
        name: 'Ann',
        email: 'Ann@Example.com',
        notes: 'Blues',
        messenger: 'Telegram',
        contact: '@ann',
        start: '2026-12-28T06:00:00.000Z',
        timeZone: 'Europe/Minsk',
      }),
    }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledOnce();
    const request = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(request[0]).toContain('/v2/bookings');
    expect(JSON.parse(String(request[1].body))).toMatchObject({
      eventTypeId: 8272608,
      attendee: { name: 'Ann', email: 'ann@example.com', timeZone: 'Europe/Minsk' },
      bookingFieldsResponses: { notes: 'Blues', messenger: 'Telegram', contact: '@ann' },
    });
  });

  it('creates a Russian booking on the Russia free-lesson event', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ status: 'success' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' },
      body: JSON.stringify({
        name: 'Ann',
        email: 'ann@example.com',
        notes: 'Блюз',
        messenger: 'Telegram',
        contact: '@ann',
        start: '2026-12-28T06:00:00.000Z',
        timeZone: 'Europe/Moscow',
        lang: 'ru',
      }),
    }));
    expect(response.status).toBe(200);
    const request = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(request[1].body))).toMatchObject({
      eventTypeId: 8476305,
      attendee: { name: 'Ann', email: 'ann@example.com', timeZone: 'Europe/Moscow' },
      bookingFieldsResponses: { notes: 'Блюз', messenger: 'Telegram', contact: '@ann' },
    });
  });

  it('rejects bookings without messenger fields', async () => {
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' },
      body: JSON.stringify({
        name: 'Ann',
        email: 'ann@example.com',
        start: '2026-12-28T06:00:00.000Z',
        timeZone: 'Europe/Moscow',
        lang: 'ru',
      }),
    }));
    expect(response.status).toBe(400);
  });

  it('rejects English bookings with Russia-only messenger options', async () => {
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' },
      body: JSON.stringify({
        name: 'Ann',
        email: 'ann@example.com',
        messenger: 'MAX',
        contact: '@ann',
        start: '2026-12-28T06:00:00.000Z',
        timeZone: 'Europe/London',
        lang: 'en',
      }),
    }));
    expect(response.status).toBe(400);
  });

  it('maps a taken slot to 409', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      error: { message: 'No available users found for this slot' },
    }), { status: 400 })));
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' },
      body: JSON.stringify({
        name: 'Ann',
        email: 'ann@example.com',
        messenger: 'Telegram',
        contact: '@ann',
        start: '2026-12-28T06:00:00Z',
        timeZone: 'Europe/Minsk',
      }),
    }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'taken' });
  });

  it('does not treat an undeliverable email as a taken slot', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      statusCode: 400,
      message: 'email_domain_cannot_receive_mail',
      error: { message: 'This email address cannot receive mail. Please use a valid email.' },
    }), { status: 400 })));
    const response = await createBooking(new Request('http://127.0.0.1:4321/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' },
      body: JSON.stringify({
        name: 'Test',
        email: 'Test@test.com',
        messenger: 'Telegram',
        contact: 'test',
        start: '2027-01-02T19:30:00.000Z',
        timeZone: 'Europe/Minsk',
        lang: 'en',
      }),
    }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid' });
  });
});
