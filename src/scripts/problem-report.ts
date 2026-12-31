import { emitAnalytics } from '../lib/analytics';

const dialog = document.querySelector<HTMLDialogElement>('[data-problem-dialog]');
if (dialog) start(dialog);

function start(dialog: HTMLDialogElement) {
  const copy = JSON.parse(dialog.dataset.problemCopy || '{}') as Record<string, string>;
  const form = dialog.querySelector<HTMLFormElement>('#problem-form')!;
  const channel = dialog.querySelector<HTMLSelectElement>('#problem-channel')!;
  const contact = dialog.querySelector<HTMLInputElement>('#problem-contact')!;
  const label = dialog.querySelector<HTMLElement>('#problem-reply-label')!;
  const send = dialog.querySelector<HTMLElement>('[data-problem-send]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const note = form.querySelector<HTMLElement>('footer')!;
  const saved = new Map<string, string>();
  let previous = channel.value;

  const paintChannel = () => {
    const mail = channel.value === 'Email';
    const ig = channel.value === 'Instagram';
    const tg = channel.value === 'Telegram';
    contact.type = mail ? 'email' : ig || tg ? 'text' : 'tel';
    contact.autocomplete = mail ? 'email' : ig || tg ? 'off' : 'tel';
    contact.placeholder = mail ? 'you@example.com' : ig ? '@username' : tg ? '@username' : '+44 7700 900123';
    label.textContent = mail ? copy.email : ig ? copy.instagram : tg ? copy.telegram : copy.whatsapp;
  };

  channel.onchange = () => {
    saved.set(previous, contact.value);
    previous = channel.value;
    contact.value = saved.get(previous) || '';
    paintChannel();
    note.textContent = '';
  };

  document.addEventListener('click', (event) => {
    if (!(event.target as Element).closest?.('[data-problem-open]')) return;
    event.preventDefault();
    note.textContent = '';
    emitAnalytics('problem-open');
    dialog.showModal();
  });
  dialog.querySelector('#problem-close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const problem = (form.elements.namedItem('problem') as HTMLTextAreaElement).value.trim();
    const value = contact.value.trim();
    if (!problem || !value) {
      note.textContent = copy.invalid;
      return;
    }
    submit.disabled = true;
    send.textContent = copy.sending;
    try {
      const response = await fetch('/api/problem-report', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ problem, channel: channel.value, contact: value }),
      });
      if (!response.ok) throw new Error('failed');
      emitAnalytics('problem-submit');
      note.textContent = copy.sent;
      form.reset();
      previous = channel.value;
      saved.clear();
      paintChannel();
    } catch {
      emitAnalytics('problem-fail');
      note.textContent = copy.failed;
    } finally {
      submit.disabled = false;
      send.textContent = copy.send;
    }
  });

  paintChannel();
}
