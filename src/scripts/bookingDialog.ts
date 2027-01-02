import { bookingSource, emitAnalytics } from '../lib/analytics';
import {
  defaultHourFormat,
  formatSlotRange,
  formatSlotTime,
  isoDayInZone,
  listTimeZones,
  monthCursorInZone,
  monthGrid,
  shiftMonth,
  visibleRange,
  type HourFormat,
} from '../lib/booking';

type Copy = {
  today: string;
  loading: string;
  empty: string;
  pickDay: string;
  confirm: string;
  submitting: string;
  taken: string;
  invalid: string;
  failed: string;
  hour12: string;
  hour24: string;
};

type Slots = Record<string, { start: string }[]>;

const dialog = document.querySelector<HTMLDialogElement>('[data-booking-dialog]');
if (dialog) start(dialog);

function start(dialog: HTMLDialogElement) {
  const copy = JSON.parse(dialog.dataset.bookingCopy || '{}') as Copy;
  const bookingLang = dialog.dataset.bookingLang === 'ru' || dialog.dataset.bookingLang === 'by' ? dialog.dataset.bookingLang : 'en';
  const lang = bookingLang === 'en' ? 'en-US' : 'ru-RU';
  const mondayFirst = lang.startsWith('ru');
  const zones = listTimeZones();
  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const monthLabel = dialog.querySelector<HTMLElement>('[data-booking-month]')!;
  const weekdays = dialog.querySelector<HTMLElement>('[data-booking-weekdays]')!;
  const days = dialog.querySelector<HTMLElement>('[data-booking-days]')!;
  const zoneLabel = dialog.querySelector<HTMLElement>('[data-booking-zone-label]')!;
  const zoneBtn = dialog.querySelector<HTMLButtonElement>('[data-booking-zone-btn]')!;
  const zone = dialog.querySelector<HTMLElement>('.booking-zone')!;
  const zonePanel = dialog.querySelector<HTMLElement>('[data-booking-zone-panel]')!;
  const zoneSearch = dialog.querySelector<HTMLInputElement>('[data-booking-zone-search]')!;
  const zoneList = dialog.querySelector<HTMLElement>('[data-booking-zone-list]')!;
  const status = dialog.querySelector<HTMLElement>('[data-booking-status]')!;
  const loader = dialog.querySelector<HTMLElement>('[data-booking-loader]')!;
  const slotsBox = dialog.querySelector<HTMLElement>('[data-booking-slots]')!;
  const dayLabel = dialog.querySelector<HTMLElement>('[data-booking-day-label]')!;
  const dayStrip = dialog.querySelector<HTMLElement>('[data-booking-daystrip]')!;
  const stripPrev = dialog.querySelector<HTMLButtonElement>('[data-booking-strip-prev]')!;
  const stripNext = dialog.querySelector<HTMLButtonElement>('[data-booking-strip-next]')!;
  const timesPane = dialog.querySelector<HTMLElement>('[data-booking-times-pane]')!;
  const form = dialog.querySelector<HTMLFormElement>('[data-booking-form]')!;
  const when = dialog.querySelector<HTMLElement>('[data-booking-when]')!;
  const formWhen = dialog.querySelector<HTMLElement>('[data-booking-form-when]')!;
  const shell = dialog.querySelector<HTMLElement>('.booking-shell')!;
  const error = dialog.querySelector<HTMLElement>('[data-booking-error]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const submitLabel = submit.querySelector<HTMLElement>('[data-booking-confirm-label]')!;
  const submitSpinner = submit.querySelector<HTMLElement>('[data-booking-confirm-spinner]')!;
  const prev = dialog.querySelector<HTMLButtonElement>('[data-booking-prev]')!;

  let timeZone = zones.some((zone) => zone.id === detected) ? detected : 'UTC';
  let hourFormat: HourFormat = (localStorage.getItem('booking-hour-format') as HourFormat) || defaultHourFormat(lang);
  let cursor = monthCursorInZone(new Date(), timeZone);
  let slots: Slots = {};
  let selectedDay = '';
  let selectedStart = '';
  let loading = false;
  let loadId = 0;

  paintWeekdays();
  paintHours();
  paintZone();

  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest?.('a[data-book-lesson]');
    if (!link) return;
    event.preventDefault();
    open(bookingSource((link as HTMLElement).dataset.bookSource));
  });

  dialog.querySelector('[data-booking-close]')?.addEventListener('click', close);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
    if (!(event.target as Element).closest?.('[data-booking-zone], .booking-zone')) closeZones();
  });
  prev.addEventListener('click', () => shift(-1));
  dialog.querySelector('[data-booking-next]')?.addEventListener('click', () => shift(1));
  stripPrev.addEventListener('click', () => shift(-1));
  stripNext.addEventListener('click', () => shift(1));
  dialog.querySelector('[data-booking-back]')?.addEventListener('click', showTimes);
  zoneBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    const openPanel = zonePanel.hidden;
    zonePanel.hidden = !openPanel;
    zoneBtn.setAttribute('aria-expanded', String(openPanel));
    if (openPanel) {
      paintZones(zoneSearch.value);
      placeZonePanel();
      zoneSearch.focus();
      const selected = zoneList.querySelector<HTMLElement>('[aria-selected="true"]');
      if (selected) zoneList.scrollTop = selected.offsetTop - zoneList.clientHeight / 2 + selected.clientHeight / 2;
    }
  });
  window.addEventListener('resize', () => {
    if (!zonePanel.hidden) placeZonePanel();
  });
  zoneSearch.addEventListener('input', () => paintZones(zoneSearch.value));
  dialog.querySelectorAll<HTMLButtonElement>('[data-booking-hour]').forEach((button) => {
    button.addEventListener('click', () => {
      hourFormat = button.dataset.bookingHour === '24' ? '24' : '12';
      localStorage.setItem('booking-hour-format', hourFormat);
      paintHours();
      if (selectedDay) selectDay(selectedDay);
    });
  });
  form.addEventListener('submit', onSubmit);

  function open(source = 'other') {
    selectedDay = '';
    selectedStart = '';
    emitAnalytics('booking-open', { source, locale: bookingLang });
    dialog.dataset.step = 'times';
    form.hidden = true;
    timesPane.hidden = false;
    when.hidden = true;
    error.hidden = true;
    status.hidden = true;
    loader.hidden = false;
    slotsBox.hidden = true;
    dayLabel.textContent = '';
    cursor = monthCursorInZone(new Date(), timeZone);
    dialog.showModal();
    document.documentElement.classList.add('booking-open');
    void loadMonth();
  }

  function close() {
    closeZones();
    dialog.close();
    document.documentElement.classList.remove('booking-open');
  }

  function closeZones() {
    zonePanel.hidden = true;
    zoneBtn.setAttribute('aria-expanded', 'false');
  }

  function placeZonePanel() {
    const inset = 8;
    const dialogBox = dialog.getBoundingClientRect();
    const zoneBox = zone.getBoundingClientRect();
    const btnBox = zoneBtn.getBoundingClientRect();
    const width = Math.min(300, dialogBox.width - inset * 2);
    zonePanel.style.width = `${width}px`;
    let left = btnBox.left - zoneBox.left;
    const overflowRight = zoneBox.left + left + width - (dialogBox.right - inset);
    if (overflowRight > 0) left -= overflowRight;
    if (zoneBox.left + left < dialogBox.left + inset) left = dialogBox.left + inset - zoneBox.left;
    zonePanel.style.left = `${left}px`;

    const below = dialogBox.bottom - btnBox.bottom - inset - 8;
    const above = btnBox.top - dialogBox.top - inset - 8;
    const desired = 333;
    if (below < 200 && above > below) {
      zonePanel.style.top = 'auto';
      zonePanel.style.bottom = `${zoneBox.bottom - btnBox.top + 8}px`;
      zonePanel.style.maxHeight = `${Math.max(180, Math.min(desired, above))}px`;
    } else {
      zonePanel.style.bottom = 'auto';
      zonePanel.style.top = `${btnBox.bottom - zoneBox.top + 8}px`;
      zonePanel.style.maxHeight = `${Math.max(180, Math.min(desired, below))}px`;
    }
  }

  function shift(step: number) {
    const next = shiftMonth(cursor, step);
    const min = monthCursorInZone(new Date(), timeZone);
    if (next.year < min.year || (next.year === min.year && next.month < min.month)) return;
    cursor = next;
    selectedDay = '';
    selectedStart = '';
    showTimes();
    void loadMonth();
  }

  async function loadMonth() {
    const current = ++loadId;
    loading = true;
    status.hidden = true;
    loader.hidden = false;
    slotsBox.hidden = true;
    paintMonth();
    const cells = monthGrid(cursor.year, cursor.month, mondayFirst);
    const range = visibleRange(cells);
    const zone = timeZone;
    try {
      const query = new URLSearchParams({ start: range.start, end: range.end, timeZone: zone, lang: bookingLang });
      const response = await fetch(`/api/booking/slots?${query}`);
      const body = await response.json() as { slots?: Slots };
      if (current !== loadId) return;
      if (!response.ok) throw new Error('slots');
      slots = body.slots ?? {};
      const today = isoDayInZone(new Date(), zone);
      const first = Object.keys(slots).sort().find((day) => day >= today && (slots[day] ?? []).length);
      if (selectedStart) {
        paintMonth();
      } else if (first) {
        selectDay(first);
      } else {
        selectedDay = '';
        status.hidden = false;
        status.textContent = copy.empty;
        slotsBox.hidden = true;
        dayLabel.textContent = '';
      }
    } catch {
      if (current !== loadId) return;
      slots = {};
      status.hidden = false;
      status.textContent = copy.failed;
    } finally {
      if (current === loadId) {
        loading = false;
        loader.hidden = true;
        paintMonth();
      }
    }
  }

  function paintWeekdays() {
    const labels = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(Date.UTC(2026, 5, mondayFirst ? i + 1 : i));
      return new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' }).format(date);
    });
    weekdays.replaceChildren(...labels.map((label) => {
      const el = document.createElement('span');
      el.textContent = label;
      return el;
    }));
  }

  function paintMonth() {
    monthLabel.textContent = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(Date.UTC(cursor.year, cursor.month - 1, 1)));
    const min = monthCursorInZone(new Date(), timeZone);
    prev.disabled = cursor.year === min.year && cursor.month === min.month;
    stripPrev.disabled = prev.disabled;
    paintDayStrip();
    const today = isoDayInZone(new Date(), timeZone);
    days.replaceChildren(...monthGrid(cursor.year, cursor.month, mondayFirst).map((cell) => {
      const available = cell.key >= today && (slots[cell.key] ?? []).length > 0;
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = loading || !available;
      button.setAttribute('aria-pressed', String(cell.key === selectedDay));
      if (available) button.dataset.available = '';
      button.append(document.createTextNode(String(cell.day)));
      const mark = document.createElement('small');
      if (cell.key === today) mark.textContent = copy.today;
      else if (!cell.inMonth) mark.textContent = new Intl.DateTimeFormat(lang, { month: 'short', timeZone: 'UTC' }).format(new Date(`${cell.key}T00:00:00Z`));
      button.append(mark);
      if (available) button.addEventListener('click', () => selectDay(cell.key, true));
      return button;
    }));
  }

  function paintDayStrip() {
    const today = isoDayInZone(new Date(), timeZone);
    const available = Object.keys(slots).filter((day) => day >= today && (slots[day] ?? []).length).sort();
    dayStrip.replaceChildren(...available.map((day) => {
      const stamp = slots[day]?.[0]?.start ?? `${day}T12:00:00Z`;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', String(day === selectedDay));
      const weekday = document.createElement('span');
      weekday.textContent = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone }).format(new Date(stamp));
      const date = document.createElement('strong');
      date.textContent = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone }).format(new Date(stamp));
      button.append(weekday, date);
      button.addEventListener('click', () => selectDay(day, true));
      return button;
    }));
    const selected = dayStrip.querySelector<HTMLElement>('[aria-selected="true"]');
    if (selected) {
      dayStrip.scrollLeft = Math.max(0, selected.offsetLeft - (dayStrip.clientWidth - selected.offsetWidth) / 2);
    }
  }

  function selectDay(day: string, picked = false) {
    if (picked) emitAnalytics('booking-day', { locale: bookingLang });
    selectedDay = day;
    selectedStart = '';
    dialog.dataset.step = 'times';
    form.hidden = true;
    timesPane.hidden = false;
    when.hidden = true;
    paintMonth();
    const times = slots[day] ?? [];
    const stamp = times[0]?.start ?? `${day}T12:00:00Z`;
    dayLabel.textContent = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', timeZone }).format(new Date(stamp));
    if (!times.length) {
      status.hidden = false;
      status.textContent = copy.empty;
      slotsBox.hidden = true;
      return;
    }
    status.hidden = true;
    loader.hidden = true;
    slotsBox.hidden = false;
    slotsBox.replaceChildren(...times.map((slot) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = formatSlotTime(slot.start, lang, timeZone, hourFormat);
      button.addEventListener('click', () => selectSlot(slot.start));
      return button;
    }));
    const selected = days.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (selected && days.scrollHeight > days.clientHeight) {
      selected.scrollIntoView({ block: 'nearest' });
    }
  }

  function selectSlot(start: string) {
    emitAnalytics('booking-time', { locale: bookingLang });
    selectedStart = start;
    dialog.dataset.selectedStart = start;
    dialog.dataset.step = 'form';
    timesPane.hidden = true;
    form.hidden = false;
    error.hidden = true;
    const range = formatSlotRange(start, lang, timeZone, hourFormat);
    when.hidden = false;
    when.textContent = `${range.date}\n${range.time}`;
    formWhen.textContent = `${range.date}\n${range.time}`;
    shell.scrollTop = 0;
    form.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
  }

  function showTimes() {
    dialog.dataset.step = 'times';
    form.hidden = true;
    timesPane.hidden = false;
    when.hidden = true;
    if (selectedDay) selectDay(selectedDay);
  }

  function paintHours() {
    dialog.querySelectorAll<HTMLButtonElement>('[data-booking-hour]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.bookingHour === hourFormat));
    });
  }

  function paintZone() {
    zoneLabel.textContent = timeZone.replace(/_/g, ' ');
  }

  function paintZones(query: string) {
    const needle = query.trim().toLowerCase();
    const items = zones.filter((zone) => !needle || zone.label.toLowerCase().includes(needle) || zone.offset.toLowerCase().includes(needle));
    zoneList.replaceChildren(...items.map((zone) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', String(zone.id === timeZone));
      const check = document.createElement('span');
      check.className = 'booking-zone-check';
      if (zone.id === timeZone) {
        check.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
      }
      const name = document.createElement('span');
      name.className = 'booking-zone-name';
      name.textContent = zone.label;
      const offset = document.createElement('span');
      offset.className = 'booking-zone-offset';
      offset.textContent = zone.offset;
      button.append(check, name, offset);
      button.addEventListener('click', () => {
        timeZone = zone.id;
        paintZone();
        closeZones();
        cursor = monthCursorInZone(new Date(), timeZone);
        selectedDay = '';
        selectedStart = '';
        showTimes();
        void loadMonth();
      });
      return button;
    }));
  }

  async function onSubmit(event: Event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const notes = String(data.get('notes') ?? '').trim();
    const messenger = String(data.get('messenger') ?? '').trim();
    const contact = String(data.get('contact') ?? '').trim();
    const needsMessenger = bookingLang !== 'en';
    if (!name || !email || !selectedStart || (needsMessenger && (!messenger || !contact))) {
      showError(copy.invalid);
      return;
    }
    submit.disabled = true;
    submitSpinner.hidden = false;
    submitLabel.textContent = copy.submitting;
    error.hidden = true;
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          notes,
          start: selectedStart,
          timeZone,
          lang: bookingLang,
          ...(needsMessenger ? { messenger, contact } : {}),
        }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (response.ok) {
        emitAnalytics('lesson-booked', { locale: bookingLang });
        return;
      }
      emitAnalytics('booking-fail', {
        locale: bookingLang,
        reason: body.error === 'taken' || body.error === 'invalid' ? body.error : 'failed',
      });
      showError(body.error === 'taken' ? copy.taken : body.error === 'invalid' ? copy.invalid : copy.failed);
      if (body.error === 'taken') {
        showTimes();
        void loadMonth();
      }
    } catch {
      emitAnalytics('booking-fail', { locale: bookingLang, reason: 'failed' });
      showError(copy.failed);
    } finally {
      submit.disabled = false;
      submitSpinner.hidden = true;
      submitLabel.textContent = copy.confirm;
    }
  }

  function showError(message: string) {
    error.hidden = false;
    error.textContent = message;
  }
}
