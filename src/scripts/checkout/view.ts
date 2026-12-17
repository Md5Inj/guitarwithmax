import type { Order, Progress } from './order';

export function checkoutView(language: string) {
  function element<T extends HTMLElement = HTMLElement>(id: string) {
    const match = document.getElementById(id);
    if (!match) throw new Error('Missing checkout element ' + id);
    return match as T;
  }

  const pay = element<HTMLButtonElement>('pay');
  const dialog = document.querySelector<HTMLDialogElement>('[data-flow]')!;
  const title = element('flow-title');
  const message = element('message');
  const pending = element('pending');
  const continueOrder = element<HTMLButtonElement>('continue-order');
  const resume = element<HTMLAnchorElement>('resume');
  const leave = element<HTMLButtonElement>('leave');
  const check = element<HTMLButtonElement>('check');
  const schedule = element('schedule');
  const calendar = element('calendar');
  const list = element('bookings');
  const status = element('status');
  const toast = element('checkout-toast');
  let toastTimer = 0;
  const plans = Array.from(document.querySelectorAll<HTMLInputElement>('input[name=plan]'));
  const selected = () => plans.find(input => input.checked)!;
  const day = new Intl.DateTimeFormat(language, { weekday: 'short', day: 'numeric', month: 'short' });
  const hour = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
  const tr = (ru: string, en: string) => language === 'ru' ? ru : en;

  function lockPlans(locked: boolean) {
    pay.disabled = locked;
    for (const plan of plans) plan.disabled = locked;
  }

  function updateSummary() {
    const { title, count, price } = selected().dataset;
    const subtotal = Number(count) * Number(plans[0].dataset.price);
    const discount = subtotal - Number(price);
    element('title').textContent = title!;
    element('duration').textContent = count + ' × 60 ' + tr('мин', 'min');
    element('subtotal').textContent = '$' + subtotal;
    document.querySelector<HTMLElement>('[data-discount]')!.hidden = discount === 0;
    element('discount').textContent = '−$' + discount;
    element('price').textContent = element('pay-price').textContent = '$' + price;
    status.textContent = '';
  }

  function setPlan(value: string | null) {
    const plan = plans.find(input => input.value === value);
    if (plan) plan.checked = true;
    updateSummary();
  }

  function showPending(order: Order | null) {
    lockPlans(true);
    title.textContent = tr('Ожидаем оплату', 'Waiting for payment');
    message.textContent = order
      ? tr('Завершите оплату в окне Flitt. Проверяем статус автоматически.', 'Complete payment in Flitt. Checking automatically.')
      : tr('Открываем Flitt…', 'Opening Flitt…');
    list.replaceChildren();
    schedule.hidden = true;
    leave.hidden = check.hidden = pending.hidden = !order;
    if (order) {
      resume.href = order.checkout;
      leave.textContent = tr('Закрыть и продолжить позже', 'Close and resume later');
    }
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('overflow-hidden');
  }

  function close(order: Order | null) {
    calendar.replaceChildren();
    dialog.close();
    document.body.classList.remove('overflow-hidden');
    lockPlans(Boolean(order));
    pay.hidden = Boolean(order);
    continueOrder.hidden = !order;
    if (order) status.textContent = tr('Заказ сохранён. Нажмите, чтобы продолжить.', 'Order saved. Click to resume.');
    else updateSummary();
  }

  function showProgress(progress: Progress) {
    const confirmed = progress.bookings.filter(row => row.uid);
    const complete = confirmed.length === progress.total;
    pending.hidden = true;
    schedule.hidden = true;
    title.textContent = complete ? tr('Все уроки записаны', 'All lessons booked') : tr('Запись на уроки', 'Schedule your lessons');
    message.textContent = tr('Записано ', 'Booked ') + confirmed.length + ' / ' + progress.total;
    list.replaceChildren(...confirmed.map(row => {
      const item = document.createElement('li');
      const start = new Date(row.start);
      item.textContent = '✓ ' + day.format(start) + ' · ' + hour.format(start);
      return item;
    }));
    leave.hidden = false;
    check.hidden = complete;

    if (complete) {
      leave.textContent = tr('Готово', 'Done');
    } else if (confirmed.length < progress.bookings.length) {
      message.textContent = tr('Запись проверяется. Проверьте приглашение в почте.', 'Booking pending. Check your email for an invitation.');
    } else if (progress.calendarStatus === 'notConfigured') {
      message.textContent += tr(
        '. Существующие записи сохранены. Выбор времени для оставшихся уроков пока недоступен.',
        '. Your existing bookings are saved. Scheduling the remaining lessons is currently unavailable.',
      );
    } else if (!progress.calLink) {
      message.textContent = tr('Cal.com готовит или проверяет запись…', 'Cal.com is preparing or verifying your booking…');
    } else {
      if (progress.rejected) {
        message.textContent += tr('. Предыдущая запись не подтверждена. Проверьте календарь и приглашение в почте.',
          '. Previous booking could not be verified. Check the calendar and your email invitation.');
      }
      check.hidden = true;
      schedule.hidden = false;
      const mount = document.createElement('div');
      calendar.replaceChildren(mount);
      document.dispatchEvent(new CustomEvent('open-paid-calendar', { detail: { element: mount, calLink: progress.calLink } }));
    }
    return complete;
  }

  function showCalendarError(ru: string, en: string) {
    schedule.hidden = true;
    check.hidden = false;
    message.textContent = tr(ru, en);
  }

  dialog.addEventListener('cancel', event => event.preventDefault());

  return {
    pay, continueOrder, leave, check, plans, selected, status, tr,
    setPlan, updateSummary, showPending, showProgress, close, showCalendarError,
    showError(text: string) {
      window.clearTimeout(toastTimer);
      toast.replaceChildren(text);
      toastTimer = window.setTimeout(() => toast.replaceChildren(), 8000);
    },
    isOpen: () => dialog.open,
    calendarOpen: () => !schedule.hidden,
    verifyingBooking() {
      calendar.replaceChildren();
      schedule.hidden = true;
      message.textContent = tr('Проверяем запись в Cal.com…', 'Checking your Cal.com booking…');
    },
    setBusy(busy: boolean) {
      check.disabled = leave.disabled = busy;
    },
  };
}

export type CheckoutView = ReturnType<typeof checkoutView>;
