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

  const lesson = confirmed.length + 1;
  let widget = await calendar.widget(order, lesson);
  let rejected = false;

  if (uid !== undefined && !confirmed.some(booking => booking.uid === uid)) {
    const booking = typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid)
      ? await calendar.booking(uid, widget.reference)
      : null;
    if (booking) {
      await store.confirm(order, lesson, booking);
      confirmed = await store.bookings(order);
      if (confirmed.length >= total) return progress();
      widget = await calendar.widget(order, confirmed.length + 1);
    }
    rejected = !confirmed.some(item => item.uid === uid);
  }

  return progress({ calLink: widget.path, rejected });
}
