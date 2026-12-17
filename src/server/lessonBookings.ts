import { env } from 'cloudflare:workers';
import { site } from '../config/site';

type Booking = { start: string; uid: string };
type CalBooking = Booking & { status: string; eventTypeId: number };
type PrivateLink = { linkId: string; bookingUrl: string; maxUsageCount: number; usageCount: number };

const eventId = site.booking.paidEventId;
const linksPath = 'event-types/' + eventId + '/private-links';

function cal(path: string, version: string, key: string, body?: object) {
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

export async function schedule(order: string, total: number, uid?: string) {
  const db = env.BLOG;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS local_lesson_bookings (
      order_id TEXT NOT NULL, lesson INTEGER NOT NULL, start TEXT NOT NULL, uid TEXT UNIQUE,
      PRIMARY KEY (order_id,lesson), UNIQUE(order_id,start)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS local_lesson_links (
      order_id TEXT NOT NULL, lesson INTEGER NOT NULL, link TEXT, link_id TEXT, claim TEXT NOT NULL,
      PRIMARY KEY (order_id,lesson)
    )`),
  ]);

  const bookings = () => db.prepare('SELECT start,uid FROM local_lesson_bookings WHERE order_id=? ORDER BY lesson')
    .bind(order).all<Booking>().then(response => response.results);
  let confirmed = await bookings();
  const progress = (extra = {}) => Response.json({ status: 'approved', total, bookings: confirmed, ...extra });
  if (confirmed.length >= total) return progress();

  const key = import.meta.env.CAL_API_KEY;
  if (!key) return progress({ calendarStatus: 'notConfigured' });

  const getLink = (lesson: number) => db.prepare('SELECT link,link_id FROM local_lesson_links WHERE order_id=? AND lesson=?')
    .bind(order, lesson).first<{ link: string | null; link_id: string | null }>();
  let lesson = confirmed.length + 1;
  let link = await getLink(lesson);
  let rejected = false;

  if (uid !== undefined && !confirmed.some(booking => booking.uid === uid)) {
    if (typeof uid !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !link?.link_id) {
      rejected = true;
    } else {
      const result = await cal('bookings/' + uid, '2026-02-25', key);
      if (result.status === 404) {
        rejected = true;
      } else {
        if (!result.ok) throw new Error('Booking lookup failed');
        const { data } = await result.json() as { data: CalBooking };
        if (data.uid !== uid || data.eventTypeId !== eventId ||
            data.status !== 'accepted' || !Number.isFinite(Date.parse(data.start))) {
          rejected = true;
        } else {
          const links = await cal(linksPath, '2024-09-04', key);
          if (!links.ok) throw new Error('Private link lookup failed');
          const { data: privateLinks } = await links.json() as { data: PrivateLink[] };
          const used = privateLinks.find(item => item.linkId === link?.link_id);
          if (!used || used.maxUsageCount !== 1 || used.usageCount !== 1) {
            return progress({ calendarStatus: 'verifying' });
          }
          await db.prepare(`INSERT OR IGNORE INTO local_lesson_bookings(order_id,lesson,start,uid)
            SELECT ?,?,?,? WHERE (SELECT count(*) FROM local_lesson_bookings WHERE order_id=?)=?`)
            .bind(order, lesson, data.start, uid, order, lesson - 1).run();
          confirmed = await bookings();
          rejected = !confirmed.some(booking => booking.uid === uid);
          if (confirmed.length >= total) return progress();
          lesson = confirmed.length + 1;
          link = await getLink(lesson);
        }
      }
    }
  }

  if (!link) {
    const claim = crypto.randomUUID();
    const result = await db.prepare(`INSERT OR IGNORE INTO local_lesson_links(order_id,lesson,claim)
      SELECT ?,?,? WHERE (SELECT count(*) FROM local_lesson_bookings WHERE order_id=?)=?`)
      .bind(order, lesson, claim, order, lesson - 1).run();
    if (!result.meta.changes) return progress({ calendarStatus: 'preparing', rejected });
    try {
      const response = await cal(linksPath, '2024-09-04', key, { maxUsageCount: 1 });
      if (!response.ok) throw new Error('Private link creation failed');
      const { data } = await response.json() as { data: PrivateLink };
      const url = new URL(data.bookingUrl);
      if (url.origin !== 'https://cal.com' || !url.pathname.startsWith('/d/') ||
          data.maxUsageCount !== 1 || !data.linkId) throw new Error('Unexpected private link');
      const calLink = url.pathname.slice(1);
      await db.prepare('UPDATE local_lesson_links SET link=?,link_id=? WHERE order_id=? AND lesson=? AND claim=?')
        .bind(calLink, data.linkId, order, lesson, claim).run();
      return progress({ calLink, rejected });
    } catch (error) {
      await db.prepare('DELETE FROM local_lesson_links WHERE order_id=? AND lesson=? AND claim=? AND link IS NULL')
        .bind(order, lesson, claim).run();
      throw error;
    }
  }

  return link.link ? progress({ calLink: link.link, rejected }) : progress({ calendarStatus: 'preparing', rejected });
}
