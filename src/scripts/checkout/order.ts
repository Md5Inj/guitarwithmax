export type Order = { plan: string; order: string; checkout: string; lang?: string };
export type Progress = {
  status: string;
  total: number;
  bookings: { start: string; uid: string | null }[];
  calLink?: string;
  rejected?: boolean;
  calendarStatus?: 'notConfigured' | 'preparing' | 'verifying';
};
type Attempt = { plan: string; attempt: string };
type Gateway = {
  create(attempt: Attempt): Promise<Omit<Order, 'plan'>>;
  progress(order: Order, bookingUid?: string): Promise<Progress>;
};

export function flittGateway(language: string): Gateway {
  async function request<T>(body: object): Promise<T> {
    const response = await fetch('/buy/flitt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, lang: language }),
      signal: AbortSignal.timeout(32000),
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }

  return {
    create: attempt => request(attempt),
    progress: ({ plan, order }, bookingUid) => request({ plan, order, bookingUid }),
  };
}

export function browserOrderStore(key: string) {
  const activeKey = key + '-active';
  const attemptKey = key + '-attempt';

  function read<T>(name: string): T | null {
    const value = localStorage.getItem(name);
    if (!value) return null;
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  const restore = () => read<Order>(activeKey);
  return {
    restore,
    selectedPlan: () => sessionStorage.getItem(key),
    selectPlan: (plan: string) => sessionStorage.setItem(key, plan),
    bookingUid: (order: string) => localStorage.getItem(activeKey + order) ?? undefined,
    rememberBooking: (order: string, uid: string) => localStorage.setItem(activeKey + order, uid),
    clearBooking: (order: string) => localStorage.removeItem(activeKey + order),
    forget(order: string) {
      if (restore()?.order !== order) return;
      localStorage.removeItem(activeKey);
      localStorage.removeItem(attemptKey);
    },
    canCreate: () => Boolean(navigator.locks),
    create(plan: string, gateway: Pick<Gateway, 'create'>) {
      return navigator.locks.request(activeKey, async () => {
        const existing = restore();
        if (existing) return { order: existing, created: false };

        const draft = read<Attempt>(attemptKey) ?? { plan, attempt: crypto.randomUUID().replaceAll('-', '') };
        localStorage.setItem(attemptKey, JSON.stringify(draft));
        const result = await gateway.create(draft);
        const order: Order = { ...result, plan: draft.plan, lang: document.documentElement.lang };
        localStorage.setItem(activeKey, JSON.stringify(order));
        return { order, created: true };
      });
    },
  };
}

export type OrderStore = ReturnType<typeof browserOrderStore>;
export type CheckoutGateway = Gateway;
