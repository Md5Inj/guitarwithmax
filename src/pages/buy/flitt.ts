import { env } from 'cloudflare:workers';
import { d1BookingStore } from '../../server/checkout/bookingStore';
import { calCalendar } from '../../server/checkout/calendarGateway';
import { schedule } from '../../server/lessonBookings';
import type { APIRoute } from 'astro';
import { site } from '../../config/site';

import { sandboxFlitt } from '../../server/checkout/flittGateway';
import { checkoutOrders } from '../../server/checkout/orders';
import { d1CheckoutLinks } from '../../server/checkout/checkoutLinks';

export const POST: APIRoute = async ({ url, request: incoming }) => {
  if (!import.meta.env.DEV || !['localhost','127.0.0.1','[::1]'].includes(url.hostname)) return new Response(null,{status:404});
  if (incoming.headers.get('origin') !== url.origin) return new Response(null,{status:403});
  const payload = await incoming.json().catch(() => null);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return new Response(null, { status: 400 });
  const data = payload as Record<string, unknown>;
  const plan = data.plan;
  if (plan !== 'single' && plan !== 'pass4' && plan !== 'pass8') return new Response(null,{status:400});
  const amount = site.offers[plan] * 100;
  const prefix = 'gwm-test-' + plan + '-';
  const orders = checkoutOrders(sandboxFlitt, d1CheckoutLinks(env.BLOG));
  try {
    if (data.order !== undefined) {
      if (typeof data.order !== 'string' || !data.order.startsWith(prefix) ||
          !/^[a-f0-9]{32}$/.test(data.order.slice(prefix.length))) return new Response(null, { status: 400 });
      const status = await orders.status(data.order, amount);
      if (status === 'approved') {
        const total = plan === 'pass8' ? 8 : plan === 'pass4' ? 4 : 1;
        const key = import.meta.env.CAL_API_KEY;
        const calendar = key ? calCalendar(site.booking.paidEventId, key) : null;
        const progress = await schedule(await d1BookingStore(env.BLOG), calendar, data.order, total, data.bookingUid);
        return Response.json(progress);
      }
      return Response.json({ status });
    }
    if (typeof data.attempt !== 'string' || !/^[a-f0-9]{32}$/.test(data.attempt)) return new Response(null, { status: 400 });
    const order = prefix + data.attempt;
    const checkout = await orders.create({
      order, amount,
      language: data.lang === 'ru' ? 'ru' : 'en',
      description: 'GuitarWithMax / ' + plan + ' / TEST',
    });
    return Response.json({ order, checkout });
  } catch (error) {
    console.error('Checkout sandbox', error instanceof Error ? error.message : 'unavailable');
    return Response.json({ error: 'Checkout unavailable' }, { status: 502 });
  }
};
