type Command = [name: string, ...args: unknown[]];
type CalQueue = ((...command: Command) => void) & { q: Command[] };
type CalAPI = CalQueue & { ns: Record<string, CalQueue>; loaded: boolean };

const browser = window as Window & { Cal?: CalAPI };
const origin = document.querySelector<HTMLElement>('[data-cal-origin]')?.dataset.calOrigin;
const freeNamespace = 'free-lesson';

let freeLink: HTMLAnchorElement | null = null;
let ready = false;
let unavailable = false;
let freeBooked = false;

function onUnavailable() {
  if (ready || unavailable) return;

  unavailable = true;
  freeLink?.removeAttribute('aria-busy');
  if (freeLink) {
    window.location.assign(freeLink.href);
  } else {
    document.dispatchEvent(new Event('calendar-unavailable'));
  }
}

function createQueue(): CalQueue {
  const commands: Command[] = [];
  return Object.assign((...command: Command) => commands.push(command), { q: commands });
}

function installCalQueue(): CalAPI {
  const commands: Command[] = [];
  const namespaces: Record<string, CalQueue> = {};

  function enqueue(...command: Command) {
    const [name, namespace] = command;
    if (name !== 'init' || typeof namespace !== 'string') {
      commands.push(command);
      return;
    }

    const queue = namespaces[namespace] ??= createQueue();
    queue(...command);
    commands.push(['initNamespace', namespace]);
  }

  return Object.assign(enqueue, { q: commands, ns: namespaces, loaded: true });
}

function initCalendar(api: CalAPI, namespace: string): CalQueue {
  api('init', namespace, { origin });
  const calendar = api.ns[namespace];
  calendar('ui', {
    theme: 'dark',
    layout: 'month_view',
    hideEventTypeDetails: false,
    cssVarsPerTheme: {
      dark: {
        'cal-brand': '#1845c0',
        'cal-brand-text': '#ffffff',
        'cal-brand-accent': '#ffffff',
        'cal-brand-emphasis': '#13399f',
      },
    },
  });
  return calendar;
}

function notifyFreeBooking() {
  if (freeBooked) return;
  freeBooked = true;
  document.dispatchEvent(new Event('lesson-booked'));
}

function loadCal(): CalAPI | undefined {
  if (!origin || unavailable) return;
  if (browser.Cal) return browser.Cal;

  const api = browser.Cal = installCalQueue();
  const free = initCalendar(api, freeNamespace);
  for (const action of ['bookingSuccessful', 'bookingSuccessfulV2']) {
    free('on', { action, callback: notifyFreeBooking });
  }

  const script = document.createElement('script');
  script.src = new URL('/embed/embed.js', origin).href;
  script.onload = () => {
    ready = true;
    freeLink?.removeAttribute('aria-busy');
    freeLink = null;
  };
  script.onerror = onUnavailable;
  document.head.appendChild(script);
  window.setTimeout(onUnavailable, 6000);
  return api;
}

function bookingLink(event: Event): HTMLAnchorElement | null {
  return event.target instanceof Element
    ? event.target.closest<HTMLAnchorElement>('a[data-cal-link]')
    : null;
}

function openFreeCalendar(event: MouseEvent) {
  const link = bookingLink(event);
  if (!link || ready || unavailable) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

  const api = loadCal();
  if (!api) return;

  event.preventDefault();
  if (freeLink) return;
  freeLink = link;
  link.setAttribute('aria-busy', 'true');
  api.ns[freeNamespace]('modal', {
    calLink: link.dataset.calLink,
    config: JSON.parse(link.dataset.calConfig ?? '{}'),
  });
}

document.addEventListener('pointerover', event => {
  if (bookingLink(event)) loadCal();
});
document.addEventListener('click', openFreeCalendar, true);
export {};
