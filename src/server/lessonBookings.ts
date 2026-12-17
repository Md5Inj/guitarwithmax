import type { Booking, BookingStore } from './checkout/bookingStore';
import type { LessonCalendar } from './checkout/calendarGateway';

type Progress = {
  status: 'approved';
  total: number;
  bookings: Booking[];
  calendarStatus?: 'notConfigured' | 'preparing' | 'verifying';
  calLink?: string;
  rejected?: boolean;
};

export async function schedule(
  store: BookingStore,
  calendar: LessonCalendar | null,
  order: string,
  total: number,
  uid?: unknown,
): Promise<Progress> {
  let confirmed = await store.bookings(order);
  const progress = (extra: Partial<Progress> = {}): Progress => ({ status: 'approved', total, bookings: confirmed, ...extra });
  if (confirmed.length >= total) return progress();
  if (!calendar) return progress({ calendarStatus: 'notConfigured' });

  let lesson = confirmed.length + 1;
  let link = await store.link(order, lesson);
  let rejected = false;

  if (uid !== undefined && !confirmed.some(booking => booking.uid === uid)) {
    if (typeof uid !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !link?.link_id) {
      rejected = true;
    } else {
      const booking = await calendar.booking(uid);
      if (!booking) {
        rejected = true;
      } else {
        if (!await calendar.isLinkUsed(link.link_id)) return progress({ calendarStatus: 'verifying' });

        await store.confirm(order, lesson, booking);
        confirmed = await store.bookings(order);
        rejected = !confirmed.some(item => item.uid === uid);
        if (confirmed.length >= total) return progress();
        lesson = confirmed.length + 1;
        link = await store.link(order, lesson);
      }
    }
  }

  if (link) {
    return link.link ? progress({ calLink: link.link, rejected }) : progress({ calendarStatus: 'preparing', rejected });
  }

  const token = crypto.randomUUID();
  if (!await store.claim(order, lesson, token)) return progress({ calendarStatus: 'preparing', rejected });
  try {
    const { path, id } = await calendar.createSingleUseLink();
    await store.saveLink(order, lesson, token, path, id);
    return progress({ calLink: path, rejected });
  } catch (error) {
    await store.release(order, lesson, token);
    throw error;
  }
}
