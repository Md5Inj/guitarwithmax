import type { PaymentGateway } from './orders';

type FlittFields = Record<string, unknown>;
type FlittConfig = {
  merchantId: number;
  paymentKey: string;
  callbackUrl?: string;
  responseUrl?: string;
};

function valueForSignature(value: unknown) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value) ?? null;
}

export async function flittSignature(fields: FlittFields, paymentKey: string) {
  const values = Object.keys(fields)
    .filter(name => name !== 'signature' && name !== 'response_signature_string')
    .sort()
    .map(name => valueForSignature(fields[name]))
    .filter((value): value is string => value !== null);
  const bytes = new TextEncoder().encode([paymentKey, ...values].join('|'));
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifyFlittSignature(fields: FlittFields, paymentKey: string) {
  const received = fields.signature;
  if (typeof received !== 'string' || !/^[a-f\d]{40}$/i.test(received)) return false;
  const expected = await flittSignature(fields, paymentKey);
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ received.toLowerCase().charCodeAt(index);
  }
  return difference === 0;
}

function record(value: unknown): value is FlittFields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function flittGateway(config: FlittConfig): PaymentGateway {
  async function request(path: string, fields: FlittFields) {
    const signedRequest = { ...fields, signature: await flittSignature(fields, config.paymentKey) };
    const response = await fetch('https://pay.flitt.com/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: signedRequest }),
      signal: AbortSignal.timeout(12000),
    });
    const payload: unknown = await response.json().catch(() => null);
    const result = record(payload) && record(payload.response) ? payload.response : null;
    if (!response.ok || !result || result.response_status !== 'success') {
      throw new Error('Flitt API request failed');
    }
    if (!await verifyFlittSignature(result, config.paymentKey)) {
      throw new Error('Flitt response signature is invalid');
    }
    return result;
  }

  return {
    async create({ order, amount, language, description }) {
      const fields: FlittFields = {
        version: '1.0.1',
        merchant_id: config.merchantId,
        order_id: order,
        amount,
        currency: 'USD',
        order_desc: description,
        lang: language,
      };
      if (config.callbackUrl) fields.server_callback_url = config.callbackUrl;
      if (config.responseUrl) fields.response_url = config.responseUrl;
      const result = await request('checkout/url', fields);
      if (typeof result.checkout_url !== 'string') throw new Error('Flitt checkout URL is missing');
      const checkout = new URL(result.checkout_url);
      if (checkout.origin !== 'https://pay.flitt.com') throw new Error('Unexpected Flitt checkout host');
      return checkout.href;
    },
    async status(order) {
      const result = await request('status/order_id', {
        version: '1.0.1',
        merchant_id: config.merchantId,
        order_id: order,
      });
      if (Number(result.merchant_id) !== config.merchantId) throw new Error('Unexpected Flitt merchant');
      return {
        order: String(result.order_id ?? ''),
        amount: Number(result.amount),
        currency: String(result.currency ?? ''),
        status: String(result.order_status ?? ''),
      };
    },
  };
}

export const sandboxFlitt = flittGateway({ merchantId: 1549901, paymentKey: 'test' });
