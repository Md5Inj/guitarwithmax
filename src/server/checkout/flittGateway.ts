import type { PaymentGateway } from './orders';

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

export const sandboxFlitt: PaymentGateway = {
  async create({ order, amount, language, description }) {
    const result = await request('checkout/url', {
      merchant_id, order_id: order, amount, currency: 'USD', order_desc: description, lang: language,
    });
    const checkout = new URL(result.checkout_url);
    if (checkout.origin !== 'https://pay.flitt.com') throw new Error('Unexpected checkout host');
    return checkout.href;
  },
  async status(order) {
    const result = await request('status/order_id', { merchant_id, order_id: order });
    if (Number(result.merchant_id) !== merchant_id) throw new Error('Unexpected merchant');
    return {
      order: result.order_id,
      amount: Number(result.amount),
      currency: result.currency,
      status: result.order_status,
    };
  },
};
