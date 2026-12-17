export type FlittMode = 'disabled' | 'test' | 'live';

export type FlittSettings = {
  mode: Exclude<FlittMode, 'disabled'>;
  merchantId: number;
  paymentKey: string;
};

type FlittEnv = Env & {
  FLITT_MODE?: string;
  FLITT_MERCHANT_ID?: string | number;
  FLITT_PAYMENT_KEY?: string;
};

export function flittSettings(bindings: FlittEnv): FlittSettings | null {
  if (bindings.FLITT_MODE === 'test') {
    return { mode: 'test', merchantId: 1549901, paymentKey: 'test' };
  }
  if (bindings.FLITT_MODE !== 'live' || !bindings.FLITT_PAYMENT_KEY) return null;

  const merchantId = Number(bindings.FLITT_MERCHANT_ID);
  if (!Number.isSafeInteger(merchantId) || merchantId <= 0) return null;
  return { mode: 'live', merchantId, paymentKey: bindings.FLITT_PAYMENT_KEY };
}
