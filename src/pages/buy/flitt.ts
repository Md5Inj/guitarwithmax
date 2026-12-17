import { env } from 'cloudflare:workers';
import { schedule } from '../../server/lessonBookings';
import type { APIRoute } from 'astro';
import { site } from '../../config/site';

// Public sandbox only. Never accept a merchant, currency or amount from the browser.
const merchant_id = 1549901;
async function request(path: string, fields: Record<string, string | number>) {
  const values = Object.keys(fields).sort().map(key => fields[key]);
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(['test', ...values].join('|')));
  const signature = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  const res = await fetch('https://pay.flitt.com/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request: { ...fields, signature } }),
    signal: AbortSignal.timeout(12000),
  });
  const { response } = await res.json() as { response: Record<string,string> };
  if (!res.ok || response?.response_status !== 'success') {
    throw new Error('Flitt test API: ' + (response?.error_message || res.status));
  }
  return response;
}

export const POST: APIRoute = async ({ url, request: incoming }) => {
  if (!import.meta.env.DEV || !['localhost','127.0.0.1','[::1]'].includes(url.hostname)) return new Response(null,{status:404});
  if (incoming.headers.get('origin') !== url.origin) return new Response(null,{status:403});
  const data = await incoming.json().catch(() => null);
  const plan = data?.plan;
  if (plan !== 'single' && plan !== 'pass4' && plan !== 'pass8') return new Response(null,{status:400});
  const amount = site.offers[plan as 'single'|'pass4'|'pass8'] * 100;
  const prefix = 'gwm-test-' + plan + '-';
  try {
    if (data.order !== undefined) {
      if (typeof data.order !== 'string' || !data.order.startsWith(prefix) ||
          !/^[a-f0-9]{32}$/.test(data.order.slice(prefix.length))) return new Response(null,{status:400});
      const result = await request('status/order_id', { merchant_id, order_id:data.order });
      if (result.order_id !== data.order || Number(result.merchant_id) !== merchant_id ||
          Number(result.amount) !== amount || result.currency !== 'USD') throw new Error('Unexpected order');
      if (result.order_status === 'approved') {
        return await schedule(data.order, plan === 'pass8' ? 8 : plan === 'pass4' ? 4 : 1, data.bookingUid);
      }
      return Response.json({ status: result.order_status });
    }
    if (typeof data.attempt !== 'string' || !/^[a-f0-9]{32}$/.test(data.attempt)) return new Response(null,{status:400});
    const order_id = prefix + data.attempt;
    await env.BLOG.prepare('CREATE TABLE IF NOT EXISTS local_checkout_urls (id TEXT PRIMARY KEY, checkout TEXT NOT NULL)').run();
    const cache = () => env.BLOG.prepare('SELECT checkout FROM local_checkout_urls WHERE id=?')
      .bind(order_id).first<{checkout:string}>();
    const existing = await cache();
    if (existing) return Response.json({order:order_id, checkout:existing.checkout});
    const result = await request('checkout/url', { merchant_id, order_id, amount, currency:'USD',
      order_desc: 'GuitarWithMax / ' + plan + ' / TEST', lang:data.lang === 'ru' ? 'ru' : 'en' })
      .catch(async error => {
        const saved = await cache();
        if (saved) return {checkout_url:saved.checkout};
        throw error;
      });
    const checkout = new URL(result.checkout_url);
    if (checkout.origin !== 'https://pay.flitt.com') throw new Error('Unexpected checkout host');
    await env.BLOG.prepare('INSERT OR IGNORE INTO local_checkout_urls(id,checkout) VALUES(?,?)')
      .bind(order_id,checkout.href).run();
    return Response.json({order:order_id, checkout:checkout.href});
  } catch (error) {
    console.error('Flitt sandbox', error instanceof Error ? error.message : 'unavailable');
    return Response.json({ error: 'Flitt unavailable' }, {status:502});
  }
};
