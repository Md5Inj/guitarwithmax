import type { Booking } from './bookingStore';

type CalBooking = Booking & { status: string; eventTypeId: number };
type PrivateLink = { linkId: string; bookingUrl: string; maxUsageCount: number; usageCount: number };

export interface LessonCalendar {
  booking(uid: string): Promise<Booking | null>;
  isLinkUsed(id: string): Promise<boolean>;
  createSingleUseLink(): Promise<{ path: string; id: string }>;
}

export function calCalendar(eventId: number, key: string): LessonCalendar {
  const linksPath = 'event-types/' + eventId + '/private-links';

  function request(path: string, version: string, body?: object) {
    return fetch('https://api.cal.com/v2/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + key,
        'cal-api-version': version,
        'Content-Type': 'application/json',
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
  }

  return {
    async booking(uid) {
      const response = await request('bookings/' + uid, '2026-02-25');
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Booking lookup failed');
      const { data } = await response.json() as { data: CalBooking };
      if (data.uid !== uid || data.eventTypeId !== eventId ||
          data.status !== 'accepted' || !Number.isFinite(Date.parse(data.start))) return null;
      return { uid, start: data.start };
    },
    async isLinkUsed(id) {
      const response = await request(linksPath, '2024-09-04');
      if (!response.ok) throw new Error('Private link lookup failed');
      const { data } = await response.json() as { data: PrivateLink[] };
      const link = data.find(item => item.linkId === id);
      return link?.maxUsageCount === 1 && link.usageCount === 1;
    },
    async createSingleUseLink() {
      const response = await request(linksPath, '2024-09-04', { maxUsageCount: 1 });
      if (!response.ok) throw new Error('Private link creation failed');
      const { data } = await response.json() as { data: PrivateLink };
      const url = new URL(data.bookingUrl);
      if (url.origin !== 'https://cal.com' || !url.pathname.startsWith('/d/') ||
          data.maxUsageCount !== 1 || !data.linkId) throw new Error('Unexpected private link');
      return { path: url.pathname.slice(1), id: data.linkId };
    },
  };
}
