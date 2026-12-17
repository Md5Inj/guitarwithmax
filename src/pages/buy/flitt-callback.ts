import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { site } from '../../config/site';
import { d1BookingStore } from '../../server/checkout/bookingStore';
import { calCalendar } from '../../server/checkout/calendarGateway';
import { flittSettings } from '../../server/checkout/flittConfig';
import { verifyFlittSignature } from '../../server/checkout/flittGateway';
import { schedule } from '../../server/lessonBookings';

const plans = ['single', 'pass4', 'pass8'] as const;
type Callback = Record<string, unknown>;

export const POST: APIRoute = async ({ request }) => {
  if (Number(request.headers.get('content-length')) > 32768) return new Response(null, { status: 413 });
  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return new Response(null, { status: 400 });
  }

  const data = payload as Callback;
  const bindings = env as Env & {
    FLITT_MODE?: string;
    FLITT_MERCHANT_ID?: string | number;
    FLITT_PAYMENT_KEY?: string;
    CAL_API_KEY?: string;
  };
  const settings = flittSettings(bindings);
  if (!settings || settings.mode !== 'live' || !bindings.CAL_API_KEY) {
    return new Response(null, { status: 503 });
  }

  try {
    if (!await verifyFlittSignature(data, settings.paymentKey) ||
        Number(data.merchant_id) !== settings.merchantId ||
        data.response_status !== 'success' || data.tran_type !== 'purchase') {
      return new Response(null, { status: 400 });
    }

    const order = data.order_id;
    if (typeof order !== 'string') return new Response(null, { status: 400 });
    const plan = plans.find(item => order.startsWith('gwm-live-' + item + '-'));
    if (!plan || !/^[a-f0-9]{32}$/.test(order.slice(('gwm-live-' + plan + '-').length))) {
      return new Response(null, { status: 400 });
    }
    if (data.order_status !== 'approved') return new Response('OK');

    const amount = site.offers[plan] * 100;
    if (data.currency !== 'USD' || Number(data.amount) !== amount) {
      return new Response(null, { status: 400 });
    }

    const total = plan === 'pass8' ? 8 : plan === 'pass4' ? 4 : 1;
    const calendar = calCalendar(site.booking.paidEventId, bindings.CAL_API_KEY, site.booking.paid);
    await schedule(await d1BookingStore(bindings.BLOG), calendar, order, total);
    return new Response('OK');
  } catch (error) {
    console.error('Flitt callback', error instanceof Error ? error.message : 'unavailable');
    return new Response(null, { status: 500 });
  }
};
