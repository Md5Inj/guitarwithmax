export type Booking = { start: string; uid: string };
export type LessonLink = { link: string | null; link_id: string | null };

export interface BookingStore {
  bookings(order: string): Promise<Booking[]>;
  link(order: string, lesson: number): Promise<LessonLink | null>;
  confirm(order: string, lesson: number, booking: Booking): Promise<void>;
  claim(order: string, lesson: number, token: string): Promise<boolean>;
  saveLink(order: string, lesson: number, token: string, path: string, id: string): Promise<void>;
  release(order: string, lesson: number, token: string): Promise<void>;
}

export async function d1BookingStore(db: D1Database): Promise<BookingStore> {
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

  return {
    async bookings(order) {
      const { results } = await db.prepare('SELECT start,uid FROM local_lesson_bookings WHERE order_id=? ORDER BY lesson')
        .bind(order).all<Booking>();
      return results;
    },
    link: (order, lesson) => db.prepare('SELECT link,link_id FROM local_lesson_links WHERE order_id=? AND lesson=?')
      .bind(order, lesson).first<LessonLink>(),
    async confirm(order, lesson, booking) {
      await db.prepare(`INSERT OR IGNORE INTO local_lesson_bookings(order_id,lesson,start,uid)
        SELECT ?,?,?,? WHERE (SELECT count(*) FROM local_lesson_bookings WHERE order_id=?)=?`)
        .bind(order, lesson, booking.start, booking.uid, order, lesson - 1).run();
    },
    async claim(order, lesson, token) {
      const result = await db.prepare(`INSERT OR IGNORE INTO local_lesson_links(order_id,lesson,claim)
        SELECT ?,?,? WHERE (SELECT count(*) FROM local_lesson_bookings WHERE order_id=?)=?`)
        .bind(order, lesson, token, order, lesson - 1).run();
      return Boolean(result.meta.changes);
    },
    async saveLink(order, lesson, token, path, id) {
      await db.prepare('UPDATE local_lesson_links SET link=?,link_id=? WHERE order_id=? AND lesson=? AND claim=?')
        .bind(path, id, order, lesson, token).run();
    },
    async release(order, lesson, token) {
      await db.prepare('DELETE FROM local_lesson_links WHERE order_id=? AND lesson=? AND claim=? AND link IS NULL')
        .bind(order, lesson, token).run();
    },
  };
}
