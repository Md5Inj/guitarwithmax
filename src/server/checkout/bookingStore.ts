export type Booking = { start: string; uid: string };
export interface BookingStore {
  bookings(order: string): Promise<Booking[]>;
  confirm(order: string, lesson: number, booking: Booking): Promise<void>;
}

export async function d1BookingStore(db: D1Database): Promise<BookingStore> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS local_lesson_bookings (
    order_id TEXT NOT NULL, lesson INTEGER NOT NULL, start TEXT NOT NULL, uid TEXT UNIQUE,
    PRIMARY KEY (order_id,lesson), UNIQUE(order_id,start)
  )`).run();

  return {
    async bookings(order) {
      const { results } = await db.prepare('SELECT start,uid FROM local_lesson_bookings WHERE order_id=? ORDER BY lesson')
        .bind(order).all<Booking>();
      return results;
    },
    async confirm(order, lesson, booking) {
      await db.prepare(`INSERT OR IGNORE INTO local_lesson_bookings(order_id,lesson,start,uid)
        SELECT ?,?,?,? WHERE (SELECT count(*) FROM local_lesson_bookings WHERE order_id=?)=?`)
        .bind(order, lesson, booking.start, booking.uid, order, lesson - 1).run();
    },
  };
}
