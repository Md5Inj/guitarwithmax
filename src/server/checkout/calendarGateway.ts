import type { Booking } from './bookingStore';

type CalBooking = Booking & { status: string; eventTypeId: number; metadata?: Record<string, unknown> };

export interface LessonCalendar {
  booking(uid: string, reference: string): Promise<Booking | null>;
  widget(order: string, lesson: number): Promise<{ path: string; reference: string }>;
}

export function calCalendar(eventId: number, key: string, eventPath: string): LessonCalendar {
  function request(path: string, version: string) {
    return fetch('https://api.cal.com/v2/' + path, {
      headers: {
        Authorization: 'Bearer ' + key,
        'cal-api-version': version,
      },
      signal: AbortSignal.timeout(8000),
    });
  }

  return {
    async booking(uid, reference) {
      const response = await request('bookings/' + uid, '2026-02-25');
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Booking lookup failed');
      const { data } = await response.json() as { data: CalBooking };
      if (data.uid !== uid || data.eventTypeId !== eventId ||
          data.metadata?.lessonReference !== reference || data.status !== 'accepted' || !Number.isFinite(Date.parse(data.start))) return null;
      return { uid, start: data.start };
    },
    async widget(order, lesson) {
      const encoder = new TextEncoder();
      const signingKey = await crypto.subtle.importKey('raw', encoder.encode(key),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const signature = await crypto.subtle.sign('HMAC', signingKey,
        encoder.encode('paid-lesson:' + order + ':' + lesson));
      const reference = Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
      const query = new URLSearchParams({ 'metadata[lessonReference]': reference });
      return { path: eventPath + '?' + query, reference };
    },
  };
}
