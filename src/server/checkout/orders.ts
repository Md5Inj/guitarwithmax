export type PaymentStatus = {
  order: string;
  amount: number;
  currency: string;
  status: string;
};

export interface PaymentGateway {
  create(input: { order: string; amount: number; language: 'ru' | 'en'; description: string }): Promise<string>;
  status(order: string): Promise<PaymentStatus>;
}

export interface CheckoutLinks {
  find(order: string): Promise<string | null>;
  save(order: string, url: string): Promise<void>;
}

export function checkoutOrders(gateway: PaymentGateway, links: CheckoutLinks) {
  return {
    async create(input: Parameters<PaymentGateway['create']>[0]) {
      const existing = await links.find(input.order);
      if (existing) return existing;
      let url: string;
      try {
        url = await gateway.create(input);
      } catch (error) {
        const saved = await links.find(input.order);
        if (saved) return saved;
        throw error;
      }
      await links.save(input.order, url);
      return url;
    },
    async status(order: string, amount: number) {
      const payment = await gateway.status(order);
      if (payment.order !== order || payment.amount !== amount || payment.currency !== 'USD') {
        throw new Error('Unexpected order');
      }
      return payment.status;
    },
  };
}
