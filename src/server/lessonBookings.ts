import { env } from 'cloudflare:workers';
import { site } from '../config/site';

type Booking = { start:string; uid:string };
type CalBooking = Booking & { status:string; eventTypeId:number };

// Cal.com creates the meeting. Only reconcile its confirmed UID here.
export async function schedule(order:string, total:number, uid?:string) {
  const db = env.BLOG;
  await db.prepare(`CREATE TABLE IF NOT EXISTS local_lesson_bookings (
    order_id TEXT NOT NULL, lesson INTEGER NOT NULL, start TEXT NOT NULL, uid TEXT UNIQUE,
    PRIMARY KEY (order_id,lesson), UNIQUE(order_id,start)
  )`).run();
  if (uid !== undefined) {
    if (typeof uid !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
      return Response.json({error:'invalid booking'},{status:400});
    }
    const res = await fetch('https://api.cal.com/v2/bookings/'+uid,{
      headers:{'cal-api-version':'2026-02-25'}, signal:AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error('Booking lookup failed');
    const {data} = await res.json() as {data:CalBooking};
    if (data.uid !== uid || data.eventTypeId !== site.booking.paidEventId ||
        data.status !== 'accepted' || !Number.isFinite(Date.parse(data.start))) {
      return Response.json({error:'unconfirmed booking'},{status:409});
    }
    await db.prepare(`INSERT OR IGNORE INTO local_lesson_bookings(order_id,lesson,start,uid)
      SELECT ?, count(*)+1, ?, ? FROM local_lesson_bookings WHERE order_id=? HAVING count(*) < ?`)
      .bind(order,data.start,uid,order,total).run();
  }
  const {results} = await db.prepare('SELECT start,uid FROM local_lesson_bookings WHERE order_id=? ORDER BY lesson')
    .bind(order).all<Booking>();
  if (uid && !results.some(row=>row.uid===uid)) return Response.json({error:'booking conflict'},{status:409});
  return Response.json({status:'approved', total, bookings:results});
}
