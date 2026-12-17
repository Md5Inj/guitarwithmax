import type { CheckoutLinks } from './orders';

export function d1CheckoutLinks(db: D1Database): CheckoutLinks {
  const initialize = () => db.prepare('CREATE TABLE IF NOT EXISTS local_checkout_urls (id TEXT PRIMARY KEY, checkout TEXT NOT NULL)').run();

  return {
    async find(order) {
      await initialize();
      const entry = await db.prepare('SELECT checkout FROM local_checkout_urls WHERE id=?')
        .bind(order).first<{ checkout: string }>();
      return entry?.checkout ?? null;
    },
    async save(order, url) {
      await db.prepare('INSERT OR IGNORE INTO local_checkout_urls(id,checkout) VALUES(?,?)').bind(order, url).run();
    },
  };
}
