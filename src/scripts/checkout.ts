import { browserOrderStore, flittGateway, type CheckoutGateway, type Order, type OrderStore } from './checkout/order';
import { checkoutView, type CheckoutView } from './checkout/view';

function startCheckout(view: CheckoutView, store: OrderStore, gateway: CheckoutGateway) {
  let active: Order | null = null;
  let busy = false;
  let paid = false;
  let timer = 0;
  const { pay, check, leave, continueOrder, status, tr } = view;

  function close() {
    window.clearTimeout(timer);
    view.close(active);
  }

  function poll() {
    timer = window.setTimeout(refresh, 5000);
  }

  async function refresh() {
    if (!active || busy || !view.isOpen()) return;
    window.clearTimeout(timer);
    busy = true;
    view.setBusy(true);
    const order = active;
    const uid = store.bookingUid(order.order);

    try {
      const result = await gateway.progress(order, uid);
      if (result.status === 'approved') {
        paid = true;
        if (uid && (result.rejected || result.bookings.some(booking => booking.uid === uid))) {
          store.clearBooking(order.order);
        }
        if (view.showProgress(result)) {
          store.forget(order.order);
          active = null;
        } else if (result.calendarStatus === 'preparing' || result.calendarStatus === 'verifying') {
          poll();
        }
      } else if (['declined', 'expired', 'reversed'].includes(result.status)) {
        store.forget(order.order);
        active = null;
        close();
        status.textContent = tr('Оплата не прошла. Можно выбрать другой тариф или повторить оплату.', 'Payment unsuccessful. Choose a different plan or try again.');
      } else if (!paid) {
        view.showPending(order);
        poll();
      }
    } catch {
      view.showCalendarError('Не удалось обновить заказ. Проверьте статус ещё раз.', 'Unable to refresh your order. Check the status again.');
    } finally {
      busy = false;
      view.setBusy(false);
    }
  }

  function resume() {
    active = store.restore();
    if (!active) return false;
    window.clearTimeout(timer);
    view.setPlan(active.plan);
    paid = false;
    view.showPending(active);
    void refresh();
    return true;
  }

  pay.onclick = async () => {
    if (pay.disabled || resume()) return;
    if (!store.canCreate()) {
      status.textContent = tr('Обновите браузер, чтобы безопасно открыть оплату.', 'Update your browser to open checkout safely.');
      return;
    }

    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    view.showPending(null);
    try {
      const result = await store.create(view.selected().value, gateway);
      if (result.created && tab && !tab.closed) tab.location.replace(result.order.checkout);
      else tab?.close();
      resume();
    } catch {
      tab?.close();
      active = null;
      close();
      status.textContent = tr('Не удалось открыть Flitt. Попробуйте ещё раз.', 'Could not open Flitt. Try again.');
    }
  };

  check.onclick = () => void refresh();
  leave.onclick = () => { if (!busy) close(); };
  continueOrder.onclick = () => { if (!resume()) close(); };
  window.addEventListener('focus', () => { if (!paid) void refresh(); });
  window.addEventListener('pageshow', () => {
    const requested = new URLSearchParams(location.search).get('plan');
    view.setPlan(store.restore()?.plan ?? requested ?? store.selectedPlan());
    store.selectPlan(view.selected().value);
    resume();
  });

  for (const input of view.plans) {
    input.addEventListener('change', () => {
      store.selectPlan(input.value);
      view.updateSummary();
    });
  }

  document.addEventListener('calendar-unavailable', () => {
    if (paid && view.isOpen()) view.showCalendarError('Не удалось загрузить Cal.com. Повторите проверку.', 'Unable to load Cal.com. Please retry.');
  });
  document.addEventListener('paid-lesson-booked', event => {
    if (!active || busy || !paid || !view.isOpen() || !view.calendarOpen()) return;
    const uid = (event as CustomEvent<string>).detail;
    if (!uid) return;
    store.rememberBooking(active.order, uid);
    view.verifyingBooking();
    void refresh();
  });
}

const language = document.documentElement.lang;
startCheckout(checkoutView(language), browserOrderStore('flitt-test-order'), flittGateway(language));
