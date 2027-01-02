import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';

const base = process.env.BOOKING_BASE_URL || 'http://127.0.0.1:4321';
const chromePort = 9225;
const out = '/tmp/gwm-booking-shots';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function portOpen(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port }, () => {
      socket.end();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
  });
}

async function ensureChrome() {
  if (await portOpen(chromePort)) return null;
  const chrome = spawn('google-chrome', [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${chromePort}`,
    '--user-data-dir=/tmp/gwm-booking-test-chrome',
    'about:blank',
  ], { stdio: 'ignore' });
  for (let i = 0; i < 25; i++) {
    if (await portOpen(chromePort)) return chrome;
    await wait(200);
  }
  chrome.kill();
  throw new Error('Chrome did not start');
}

async function cdp() {
  const tab = await fetch(`http://127.0.0.1:${chromePort}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const data = JSON.parse(String(event.data));
    if (data.id && pending.has(data.id)) {
      pending.get(data.id)(data);
      pending.delete(data.id);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const next = ++id;
    pending.set(next, (data) => data.error ? reject(new Error(JSON.stringify(data.error))) : resolve(data.result ?? {}));
    ws.send(JSON.stringify({ id: next, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) {
      const detail = result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'evaluate failed';
      throw new Error(detail);
    }
    return result.result?.value;
  };
  return { send, evaluate, close: () => ws.close() };
}

async function goto(page, url, width, height, mobile = false) {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await page.send('Page.navigate', { url });
  await wait(800);
}

async function waitFor(page, expression, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await wait(150);
  }
  throw new Error(`Timed out: ${expression}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function shot(page, name) {
  await mkdir(out, { recursive: true });
  const png = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await writeFile(`${out}/${name}`, Buffer.from(png.data, 'base64'));
}

const chrome = await ensureChrome();
const page = await cdp();
try {
  await goto(page, `${base}/`, 1440, 1100);
  await page.evaluate('localStorage.removeItem("booking-hour-format")');
  await goto(page, `${base}/`, 1440, 1100);
  assert(await page.evaluate('Boolean(document.querySelector("[data-booking-dialog]"))'), 'booking dialog missing');
  const englishHrefs = await page.evaluate('[...document.querySelectorAll("a[data-book-lesson]")].map((link) => link.getAttribute("href"))');
  assert(englishHrefs.length > 0 && englishHrefs.every((href) => href === 'https://cal.com/maxim-romashko-ud3tnl/free-lesson'), `English booking hrefs are ${englishHrefs}`);
  assert(await page.evaluate('!document.querySelector("header a[data-book-lesson]")'), 'header still has a booking button');
  await page.evaluate(`
    (() => {
      window.__releaseSlots = null;
      window.__holdSlots = true;
      const originalFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        if (window.__holdSlots && String(input).startsWith('/api/booking/slots')) {
          return new Promise((resolve, reject) => {
            window.__releaseSlots = () => originalFetch(input, init).then(resolve, reject);
          });
        }
        return originalFetch(input, init);
      };
      document.querySelector("a[data-book-lesson]").click();
    })();
  `);
  await waitFor(page, 'document.querySelector("[data-booking-dialog]")?.open');
  await waitFor(page, '!document.querySelector("[data-booking-loader]")?.hidden && Boolean(window.__releaseSlots)');
  const loadingBox = await page.evaluate(`({
    loaderText: document.querySelector('[data-booking-loader]')?.textContent,
    spinner: Boolean(document.querySelector('.booking-spinner')),
    side: document.querySelector('.booking-side')?.getBoundingClientRect().height,
    body: document.querySelector('[data-booking-times-body]')?.getBoundingClientRect().height,
    calendar: document.querySelector('.booking-calendar')?.getBoundingClientRect().height,
    dialog: document.querySelector('[data-booking-dialog]')?.getBoundingClientRect().height,
  })`);
  assert(loadingBox.spinner && /Loading available times/i.test(loadingBox.loaderText || ''), 'loader missing while slots load');
  await shot(page, 'booking_cal_desktop_loading.png');
  await page.evaluate('window.__holdSlots = false; window.__releaseSlots()');
  await waitFor(page, 'document.querySelectorAll("[data-booking-slots] button").length > 0');
  const loadedBox = await page.evaluate(`({
    loaderHidden: document.querySelector('[data-booking-loader]')?.hidden,
    side: document.querySelector('.booking-side')?.getBoundingClientRect().height,
    body: document.querySelector('[data-booking-times-body]')?.getBoundingClientRect().height,
    calendar: document.querySelector('.booking-calendar')?.getBoundingClientRect().height,
    dialog: document.querySelector('[data-booking-dialog]')?.getBoundingClientRect().height,
    dayPadTop: getComputedStyle(document.querySelector('[data-booking-days] button')).paddingTop,
    dayPadBottom: getComputedStyle(document.querySelector('[data-booking-days] button')).paddingBottom,
    scrollbar: getComputedStyle(document.querySelector('[data-booking-slots]')).scrollbarWidth,
  })`);
  assert(loadedBox.loaderHidden, 'loader stayed visible after slots loaded');
  assert(Math.abs((loadingBox.side ?? 0) - (loadedBox.side ?? 0)) <= 1, `times pane jumped after load: ${loadingBox.side} -> ${loadedBox.side}`);
  assert(Math.abs((loadingBox.body ?? 0) - (loadedBox.body ?? 0)) <= 1, `times body jumped after load: ${loadingBox.body} -> ${loadedBox.body}`);
  assert((loadedBox.body ?? 0) >= 359, `times body height is ${loadedBox.body}`);
  assert(Math.abs((loadingBox.calendar ?? 0) - (loadedBox.calendar ?? 0)) <= 1, `calendar jumped after load: ${loadingBox.calendar} -> ${loadedBox.calendar}`);
  assert(Math.abs((loadingBox.dialog ?? 0) - (loadedBox.dialog ?? 0)) <= 1, `dialog jumped after load: ${loadingBox.dialog} -> ${loadedBox.dialog}`);
  assert(loadedBox.dayPadTop === '10px' && loadedBox.dayPadBottom === '10px', `day cell padding is ${loadedBox.dayPadTop}/${loadedBox.dayPadBottom}`);
  assert(loadedBox.scrollbar === 'thin', `slot scrollbar is ${loadedBox.scrollbar}`);
  const fill = await page.evaluate(`({
    slotRight: document.querySelector('[data-booking-slots] button')?.getBoundingClientRect().right,
    sideRight: document.querySelector('.booking-side')?.getBoundingClientRect().right,
    slotsBottom: document.querySelector('[data-booking-slots]')?.getBoundingClientRect().bottom,
    sideBottom: document.querySelector('.booking-side')?.getBoundingClientRect().bottom,
  })`);
  assert((fill.sideRight ?? 0) - (fill.slotRight ?? 0) <= 36, `slot buttons leave too much room on the right: ${(fill.sideRight ?? 0) - (fill.slotRight ?? 0)}`);
  assert((fill.sideBottom ?? 0) - (fill.slotsBottom ?? 0) <= 28, `slots list leaves too much room below: ${(fill.sideBottom ?? 0) - (fill.slotsBottom ?? 0)}`);

  const layout = await page.evaluate(`({
    host: document.querySelector('.booking-host')?.textContent ?? '',
    title: document.querySelector('#booking-title')?.textContent,
    zone: document.querySelector('[data-booking-zone-label]')?.textContent,
    zoneCaret: Boolean(document.querySelector('.booking-zone-caret')),
    zoomIcon: document.querySelector('.booking-detail img')?.getAttribute('src'),
    fallback: Boolean(document.querySelector('[data-booking-dialog] .booking-fallback, [data-booking-dialog] a[href*="cal.com"]')),
    hours: Boolean(document.querySelector('[data-booking-hour="12"]')),
    closeOverlap: (() => {
      const close = document.querySelector('[data-booking-close]')?.getBoundingClientRect();
      const hour = document.querySelector('[data-booking-hour="24"]')?.getBoundingClientRect();
      if (!close || !hour) return true;
      return !(close.right < hour.left || close.left > hour.right || close.bottom < hour.top || close.top > hour.bottom);
    })(),
    availableCursor: getComputedStyle(document.querySelector('[data-booking-days] button[data-available]')).cursor,
    disabledCursor: getComputedStyle(document.querySelector('[data-booking-days] button:disabled')).cursor,
    slotCursor: getComputedStyle(document.querySelector('[data-booking-slots] button')).cursor,
    prevCursor: getComputedStyle(document.querySelector('[data-booking-prev]')).cursor,
  })`);
  assert(!layout.host, `booking host name is still shown: ${layout.host}`);
  assert(layout.title === 'Free lesson', 'Cal.com-like event meta missing');
  const eventDescription = await page.evaluate('document.querySelector(".booking-description")?.textContent?.trim() ?? ""');
  assert(eventDescription.includes('messenger you prefer'), `booking event description missing: ${eventDescription.slice(0, 80)}`);
  const desktopShortHidden = await page.evaluate('getComputedStyle(document.querySelector(".booking-description-short")).display === "none"');
  assert(desktopShortHidden, 'short mobile description is visible on desktop');
  assert(layout.zone, 'timezone label missing');
  assert(layout.zoneCaret, 'timezone caret missing');
  assert(layout.zoomIcon === '/zoom-video.svg', `zoom icon is ${layout.zoomIcon}`);
  const prepInDialog = await page.evaluate('Boolean(document.querySelector(".booking-prep"))');
  assert(!prepInDialog, 'lesson prep link should not appear in the booking dialog');
  assert(!layout.fallback, 'Cal.com fallback link is still in the dialog');
  assert(!layout.closeOverlap, 'close button overlaps the 24h toggle');
  assert(layout.hours, '12h/24h toggle missing');
  assert(layout.availableCursor === 'pointer', `available day cursor is ${layout.availableCursor}`);
  assert(layout.slotCursor === 'pointer', `slot cursor is ${layout.slotCursor}`);
  assert(layout.disabledCursor === 'default', `disabled day cursor is ${layout.disabledCursor}`);
  assert(layout.prevCursor === 'not-allowed', `disabled month cursor is ${layout.prevCursor}`);
  await shot(page, 'booking_cal_desktop_times.png');

  await page.evaluate('document.querySelector("[data-booking-hour=\\"24\\"]").focus({ focusVisible: true })');
  const focusRing = await page.evaluate(`({
    offset: getComputedStyle(document.querySelector('[data-booking-hour="24"]')).outlineOffset,
    width: getComputedStyle(document.querySelector('[data-booking-hour="24"]')).outlineWidth,
  })`);
  assert(focusRing.offset === '0px', `24h focus offset is ${focusRing.offset}`);
  await shot(page, 'booking_cal_desktop_focus.png');

  await page.evaluate('document.querySelector("[data-booking-hour=\\"12\\"]").click()');
  const before = await page.evaluate('document.querySelector("[data-booking-slots] button")?.textContent');
  await page.evaluate('document.querySelector("[data-booking-hour=\\"24\\"]").click()');
  const after24 = await page.evaluate('document.querySelector("[data-booking-slots] button")?.textContent');
  assert(before && /am|pm/i.test(before), `12h label missing: ${before}`);
  assert(after24 && after24 !== before && !/am|pm/i.test(after24), `24h toggle did not change slot labels: ${before} -> ${after24}`);

  const dialogTopBeforeZone = await page.evaluate('document.querySelector("[data-booking-dialog]").getBoundingClientRect().top');
  await page.evaluate('document.querySelector("[data-booking-zone-btn]").click()');
  await waitFor(page, '!document.querySelector("[data-booking-zone-panel]").hidden');
  const dialogTopAfterZone = await page.evaluate('document.querySelector("[data-booking-dialog]").getBoundingClientRect().top');
  assert(Math.abs(dialogTopBeforeZone - dialogTopAfterZone) <= 1, `dialog moved after opening timezone: ${dialogTopBeforeZone} -> ${dialogTopAfterZone}`);
  const zoneUi = await page.evaluate(`({
    placeholder: document.querySelector('[data-booking-zone-search]')?.placeholder,
    searchIcon: Boolean(document.querySelector('.booking-zone-search svg')),
    selectedCheck: Boolean(document.querySelector('[data-booking-zone-list] [aria-selected="true"] .booking-zone-check svg')),
    offset: document.querySelector('[data-booking-zone-list] button .booking-zone-offset')?.textContent,
  })`);
  assert(zoneUi.placeholder === 'Timezone', `timezone search placeholder is ${zoneUi.placeholder}`);
  assert(zoneUi.searchIcon, 'timezone search icon missing');
  assert(zoneUi.selectedCheck, 'selected timezone check missing');
  assert(zoneUi.offset && /^GMT/.test(zoneUi.offset), `timezone offset is ${zoneUi.offset}`);
  await shot(page, 'booking_cal_desktop_timezone_open.png');
  await page.evaluate(`
    const input = document.querySelector('[data-booking-zone-search]');
    input.value = 'New York';
    input.dispatchEvent(new Event('input'));
    document.querySelector('[data-booking-zone-list] button')?.click();
  `);
  await waitFor(page, 'document.querySelector("[data-booking-zone-label]")?.textContent.includes("New York")');
  await waitFor(page, 'document.querySelectorAll("[data-booking-slots] button").length > 0');
  await shot(page, 'booking_cal_desktop_timezone.png');

  await page.evaluate('document.querySelector("[data-booking-slots] button").click()');
  await waitFor(page, '!document.querySelector("[data-booking-form]").hidden');
  const form = await page.evaluate(`({
    nameRequired: document.querySelector('[data-booking-form] input[name="name"]').required,
    emailRequired: document.querySelector('[data-booking-form] input[name="email"]').required,
    messengerField: document.querySelector('[data-booking-form] select[name="messenger"]'),
    contactField: document.querySelector('[data-booking-form] input[name="contact"]'),
    nameCursor: getComputedStyle(document.querySelector('[data-booking-form] input[name="name"]')).cursor,
    confirmCursor: getComputedStyle(document.querySelector('.booking-confirm')).cursor,
    when: document.querySelector('[data-booking-when]')?.textContent,
  })`);
  assert(form.nameRequired && form.emailRequired, 'name and email must be required');
  assert(form.messengerField?.required && form.contactField?.required, 'English messenger fields must be required');
  assert(form.nameCursor === 'text', `input cursor is ${form.nameCursor}`);
  assert(form.confirmCursor === 'pointer', `confirm cursor is ${form.confirmCursor}`);
  assert(form.when, 'selected time missing on the form step');
  await shot(page, 'booking_cal_desktop_form.png');

  await page.evaluate('document.querySelector(".booking-confirm").click()');
  await wait(200);
  assert(await page.evaluate('document.querySelector("[data-booking-dialog]").open'), 'empty required fields submitted');
  assert(await page.evaluate('location.pathname === "/"'), 'empty form redirected');

  await page.evaluate(`
    (() => {
      window.__bookingPosted = false;
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        if (String(input) === '/api/booking') {
          window.__bookingPosted = true;
          await new Promise((resolve) => setTimeout(resolve, 700));
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        return originalFetch(input, init);
      };
      document.querySelector('[data-booking-form] input[name="name"]').value = 'Test Student';
      document.querySelector('[data-booking-form] input[name="email"]').value = 'student@example.com';
      document.querySelector('[data-booking-form] select[name="messenger"]').value = 'Telegram';
      document.querySelector('[data-booking-form] input[name="contact"]').value = '@student';
      document.querySelector('[data-booking-form]').requestSubmit();
    })();
  `);
  await waitFor(page, '!document.querySelector("[data-booking-confirm-spinner]")?.hidden && document.querySelector(".booking-confirm")?.disabled');
  const submitting = await page.evaluate(`({
    label: document.querySelector('[data-booking-confirm-label]')?.textContent,
    spinner: getComputedStyle(document.querySelector('[data-booking-confirm-spinner]')).display,
  })`);
  assert(submitting.label === 'Booking…', `confirm button label is ${submitting.label}`);
  assert(submitting.spinner !== 'none', 'confirm button loader missing');
  await shot(page, 'booking_cal_desktop_submitting.png');
  try {
    await waitFor(page, 'location.pathname === "/booking-confirmed/"', 8000);
  } catch (error) {
    console.error(await page.evaluate(`({ path: location.pathname, posted: window.__bookingPosted, start: document.querySelector('[data-booking-dialog]')?.dataset.selectedStart, name: document.querySelector('[name=name]')?.value, email: document.querySelector('[name=email]')?.value, error: document.querySelector('[data-booking-error]')?.textContent, valid: document.querySelector('[data-booking-form]')?.checkValidity?.() })`));
    throw error;
  }
  assert(await page.evaluate('document.body.innerText.includes("You sent a booking request")'), 'confirmation page missing');
  await shot(page, 'booking_cal_confirmed.png');

  await goto(page, `${base}/ru/`, 390, 844, true);
  const russianHrefs = await page.evaluate('[...document.querySelectorAll("a[data-book-lesson]")].map((link) => link.getAttribute("href"))');
  assert(russianHrefs.length > 0 && russianHrefs.every((href) => href === 'https://cal.com/maxim-romashko-ud3tnl/free-lesson-russia'), `Russian booking hrefs are ${russianHrefs}`);
  assert(await page.evaluate('!document.querySelector("header a[data-book-lesson]")'), 'Russian header still has a booking button');
  await page.evaluate(`
    (() => {
      window.__slotsUrl = '';
      const originalFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        if (String(input).startsWith('/api/booking/slots')) window.__slotsUrl = String(input);
        return originalFetch(input, init);
      };
      document.querySelector("a[data-book-lesson]").click();
    })();
  `);
  await waitFor(page, 'document.querySelector("[data-booking-dialog]")?.open');
  await waitFor(page, 'document.querySelectorAll("[data-booking-slots] button").length > 0');
  assert(await page.evaluate('document.querySelector("#booking-title").textContent.includes("Бесплатный")'), 'Russian dialog missing');
  assert(await page.evaluate('String(window.__slotsUrl).includes("lang=ru")'), `Russian slots request is ${await page.evaluate('window.__slotsUrl')}`);
  const mobileSlots = await page.evaluate(`(() => {
    const slot = document.querySelector('[data-booking-slots] button');
    const box = slot?.getBoundingClientRect();
    const selected = document.querySelector('[data-booking-daystrip] [aria-selected="true"]');
    const selectedBox = selected?.getBoundingClientRect();
    const other = [...document.querySelectorAll('[data-booking-daystrip] button')].find((button) => button.getAttribute('aria-selected') !== 'true');
    const otherBox = other?.getBoundingClientRect();
    const full = document.querySelector('.booking-description');
    const short = document.querySelector('.booking-description-short');
    return {
      visible: Boolean(box && box.top >= 0 && box.bottom <= window.innerHeight && box.height > 0),
      pay: document.querySelector('.booking-pay')?.textContent ?? '',
      top: box?.top ?? null,
      selectedDay: selected?.textContent ?? '',
      selectedVisible: Boolean(selectedBox && selectedBox.top >= 0 && selectedBox.bottom <= window.innerHeight && selectedBox.height > 0),
      otherVisible: Boolean(otherBox && otherBox.top >= 0 && otherBox.bottom <= window.innerHeight && otherBox.height > 0),
      otherDay: other?.textContent ?? '',
      host: document.querySelector('.booking-host')?.textContent ?? '',
      dialogText: document.querySelector('[data-booking-dialog]')?.innerText ?? '',
      fullDisplay: full ? getComputedStyle(full).display : 'missing',
      shortDisplay: short ? getComputedStyle(short).display : 'missing',
      shortText: short?.textContent?.trim() ?? '',
    };
  })()`);
  assert(mobileSlots.visible, `mobile free times are not on screen: top ${mobileSlots.top}`);
  assert(!mobileSlots.pay, `mobile payment note is still shown: ${mobileSlots.pay}`);
  assert(mobileSlots.selectedVisible && mobileSlots.selectedDay, `selected day is not visible: ${mobileSlots.selectedDay}`);
  assert(mobileSlots.otherVisible && mobileSlots.otherDay, `another day is not visible without scrolling: ${mobileSlots.otherDay}`);
  assert(!mobileSlots.host && !mobileSlots.dialogText.includes('Максим Ромашко'), 'Russian booking dialog still shows the host name');
  assert(mobileSlots.fullDisplay === 'none', `full event description is still shown on mobile: ${mobileSlots.fullDisplay}`);
  assert(mobileSlots.shortDisplay !== 'none' && mobileSlots.shortText.includes('мессенджер') && mobileSlots.shortText.includes('Zoom') && mobileSlots.shortText.includes('Дополнительные заметки'), `short mobile description missing: ${mobileSlots.shortText}`);
  assert(mobileSlots.shortText.startsWith('Для того чтобы провести урок, нужно будет подтвердить встречу.'), `mobile description missing confirmation lead: ${mobileSlots.shortText}`);
  assert(mobileSlots.shortText.includes('напишу') && mobileSlots.shortText.includes('ник или телефон'), `compressed mobile description lost original meaning: ${mobileSlots.shortText}`);
  assert(!mobileSlots.dialogText.includes('Выберите его в форме ниже'), 'long Cal.com description is still visible on mobile');
  await shot(page, 'booking_cal_mobile_ru.png');
  await page.evaluate(`document.querySelector('[data-booking-daystrip] button:not([aria-selected="true"])')?.click()`);
  await waitFor(page, 'document.querySelectorAll("[data-booking-slots] button").length > 0');
  const changedDay = await page.evaluate(`document.querySelector('[data-booking-daystrip] [aria-selected="true"]')?.textContent ?? ''`);
  assert(changedDay && changedDay !== mobileSlots.selectedDay, `day did not change: ${changedDay}`);
  await page.evaluate('document.querySelector("[data-booking-slots] button").click()');
  await waitFor(page, '!document.querySelector("[data-booking-form]").hidden');
  const mobileForm = await page.evaluate(`(() => {
    const when = document.querySelector('[data-booking-form-when]');
    const box = when?.getBoundingClientRect();
    const messenger = document.querySelector('[data-booking-form] select[name="messenger"]');
    const contact = document.querySelector('[data-booking-form] input[name="contact"]');
    return {
      text: when?.textContent ?? '',
      visible: Boolean(box && box.top >= 0 && box.bottom <= window.innerHeight && box.height > 0),
      pay: [...document.querySelectorAll('.booking-pay')].some((node) => node.getBoundingClientRect().height > 0),
      messengerRequired: messenger?.required ?? false,
      contactRequired: contact?.required ?? false,
      messengerLabel: messenger?.closest('label')?.querySelector('span')?.textContent ?? '',
      contactPlaceholder: contact?.placeholder ?? '',
    };
  })()`);
  assert(mobileForm.text && mobileForm.visible, `selected time missing on the mobile form: ${mobileForm.text}`);
  assert(!mobileForm.pay, 'payment note is still shown on the mobile form');
  assert(mobileForm.messengerRequired && mobileForm.contactRequired, 'Russian messenger fields must be required');
  assert(mobileForm.messengerLabel.includes('подтвердил'), `Russian messenger label is ${mobileForm.messengerLabel}`);
  assert(mobileForm.contactPlaceholder === '@username или +7...', `Russian contact placeholder is ${mobileForm.contactPlaceholder}`);
  await shot(page, 'booking_cal_mobile_ru_form.png');

  console.log('booking browser tests passed');
} finally {
  page.close();
  chrome?.kill();
}
