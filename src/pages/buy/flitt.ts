import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { site } from '../../config/site';
import { d1BookingStore } from '../../server/checkout/bookingStore';
import { calCalendar } from '../../server/checkout/calendarGateway';
import { d1CheckoutLinks } from '../../server/checkout/checkoutLinks';
import { flittSettings } from '../../server/checkout/flittConfig';
import { flittGateway } from '../../server/checkout/flittGateway';
import { checkoutOrders } from '../../server/checkout/orders';
import { schedule } from '../../server/lessonBookings';

const plans = ['single', 'pass4', 'pass8'] as const;

export const POST: APIRoute = async ({ url, request }) => {
  const isLocal = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const allowedHosts = new Set([new URL(site.url).hostname, 'www.' + new URL(site.url).hostname]);
  if (!isLocal && !allowedHosts.has(url.hostname)) return new Response(null, { status: 404 });
  if (request.headers.get('origin') !== url.origin) return new Response(null, { status: 403 });

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return new Response(null, { status: 400 });
  const data = payload as Record<string, unknown>;
  if (typeof data.plan !== 'string' || !plans.includes(data.plan as (typeof plans)[number])) {
    return new Response(null, { status: 400 });
  }

  const bindings = env as Env & {
    FLITT_MODE?: string;
    FLITT_MERCHANT_ID?: string | number;
    FLITT_PAYMENT_KEY?: string;
    CAL_API_KEY?: string;
  };
  const settings = flittSettings(bindings);
  if (!settings || (settings.mode === 'live' && (isLocal || !bindings.CAL_API_KEY))) {
    return Response.json({ error: 'Payments are not available' }, { status: 503 });
  }

  const plan = data.plan as (typeof plans)[number];
  const amount = site.offers[plan] * 100;
  const prefix = 'gwm-' + settings.mode + '-' + plan + '-';
  const language = data.lang === 'ru' ? 'ru' : 'en';
  const gateway = flittGateway({
    merchantId: settings.merchantId,
    paymentKey: settings.paymentKey,
    ...(settings.mode === 'live' ? {
      callbackUrl: site.url + '/buy/flitt-callback',
      responseUrl: site.url + (language === 'ru' ? '/ru/buy/return?lang=ru' : '/buy/return'),
    } : {}),
  });
  const orders = checkoutOrders(gateway, d1CheckoutLinks(env.BLOG));

  try {
    if (data.order !== undefined) {
      if (typeof data.order !== 'string' || !data.order.startsWith(prefix) ||
          !/^[a-f0-9]{32}$/.test(data.order.slice(prefix.length))) {
        return new Response(null, { status: 400 });
      }
      const status = await orders.status(data.order, amount);
      if (status !== 'approved') return Response.json({ status });

      const total = plan === 'pass8' ? 8 : plan === 'pass4' ? 4 : 1;
      const key = bindings.CAL_API_KEY;
      const calendar = key ? calCalendar(site.booking.paidEventId, key, site.booking.paid) : null;
      const progress = await schedule(await d1BookingStore(env.BLOG), calendar, data.order, total, data.bookingUid);
      return Response.json(progress);
    }

    if (typeof data.attempt !== 'string' || !/^[a-f0-9]{32}$/.test(data.attempt)) {
      return new Response(null, { status: 400 });
    }
    const order = prefix + data.attempt;
    const checkout = await orders.create({
      order,
      amount,
      language,
      description: 'GuitarWithMax / ' + plan,
    });
    return Response.json({ order, checkout });
  } catch (error) {
    console.error('Flitt checkout', error instanceof Error ? error.message : 'unavailable');
    return Response.json({ error: 'Checkout unavailable' }, { status: 502 });
  }
};
