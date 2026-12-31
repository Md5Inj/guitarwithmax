import { emitAnalytics } from '../lib/analytics';
import { partSize, maxFileSize } from '../lib/review';
const root = document.querySelector<HTMLElement>('#video-feedback');
if (root) setup(root);
function setup(root: HTMLElement) {
  const ru = root.dataset.ru === 'true';
  const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const modal = get<HTMLDialogElement>('dialog');
  const form = get<HTMLFormElement>('form');
  const channel = get<HTMLSelectElement>('select');
  const contact = get<HTMLInputElement>('#reply-contact');
  const clip = get<HTMLInputElement>('#clip');
  const link = get<HTMLInputElement>('input[type=url]');
  const note = get('footer');
  const filename = get('#filename');
  const initial = filename.textContent;
  const saved = new Map<string, string>();
  let previous = channel.value;

  get('#close').onclick = () => modal.close();
  channel.onchange = () => {
    saved.set(previous, contact.value);
    previous = channel.value;
    const mail = previous === 'Email';
    const ig = previous === 'Instagram';
    contact.type = mail ? 'email' : ig ? 'text' : 'tel';
    contact.autocomplete = mail ? 'email' : ig ? 'off' : 'tel';
    contact.placeholder = mail ? 'you@example.com' : ig ? '@username' : '+44 7700 900123';
    contact.value = saved.get(previous) || '';
    get('#reply-label').textContent = mail
      ? (ru ? 'Электронная почта' : 'Your email')
      : ig
        ? (ru ? 'Ник в Instagram' : 'Instagram username')
        : (ru ? 'Номер WhatsApp с кодом страны' : 'WhatsApp number with country code');
    get('#delivery').textContent = mail
      ? ru
        ? 'Пришлю разбор на почту.'
        : 'I’ll email you my feedback.'
      : (ru
          ? 'Пришлю разбор в личные сообщения в '
          : 'I’ll send my feedback in a private message on ') +
        previous +
        '.';
    if (token) note.textContent = '';
  };
  get('#choose').onclick = () => clip.click();
  clip.onchange = () => {
    const file = clip.files?.[0];
    const tooLarge = file && file.size > maxFileSize;
    if (tooLarge) clip.value = '';
    get('#clip-error').textContent = tooLarge
      ? (ru ? 'Файл слишком большой. Выберите другой или вставьте ссылку.' : 'File too large. Choose a smaller video or paste a link.')
      : '';
    filename.textContent = file && !tooLarge ? file.name : initial;
    note.textContent = '';
  };
  const submit = get<HTMLButtonElement>('button[type=submit]');
  let token = '';
  let busy = false;
  let loaded = false;
  let reset = () => {};
  type Turnstile = {
    render: (element: HTMLElement, options: Record<string, unknown>) => string;
    reset: (id: string) => void;
  };
  const unavailable = ru
    ? 'Не удалось загрузить проверку. Обновите страницу.'
    : 'Verification failed to load. Please refresh the page.';
  function verify() {
    if (loaded) return;
    if (!root.dataset.key) {
      note.textContent = unavailable;
      return;
    }
    loaded = true;
    const script = document.createElement('script');
    script.src =
      'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onerror = () => {
      note.textContent = unavailable;
      loaded = false;
    };
    script.onload = () => {
      const api = (window as unknown as Window & { turnstile: Turnstile })
        .turnstile;
      const invalidate = () => {
        token = '';
        submit.disabled = true;
      };
      const id = api.render(get('#challenge'), {
        sitekey: root.dataset.key,
        theme: 'dark',
        size: get('#challenge').clientWidth < 300 ? 'compact' : 'flexible',
        action: 'video_review',
        language: ru ? 'ru' : 'en',
        callback: (value: string) => {
          token = value;
          submit.disabled = busy;
        },
        'expired-callback': invalidate,
        'error-callback': () => {
          invalidate();
          note.textContent = unavailable;
        },
      });
      reset = () => {
        invalidate();
        api.reset(id);
      };
    };
    document.head.append(script);
  }
  get('#launch').onclick = () => {
    if (modal.open) return;
    modal.showModal();
    emitAnalytics('free-review-form-open');
    verify();
  };
  const source = get<HTMLFieldSetElement>('#video-source');
  const useLink = get<HTMLInputElement>('input[value="link"]');
  function syncSource() {
    get('#file-field').hidden = clip.disabled = useLink.checked;
    get('#link-field').hidden = link.disabled = !useLink.checked;
  }
  source.onchange = () => {
    syncSource();
    note.textContent = '';
  };
  syncSource();
  function duration(file: File) {
    return new Promise<number>((resolve) => {
      const v = document.createElement('video');
      const url = URL.createObjectURL(file);
      const finish = (n: number) => {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        resolve(n);
      };
      const timer = setTimeout(() => finish(NaN), 10000);
      v.onloadedmetadata = () => finish(v.duration);
      v.onerror = () => finish(NaN);
      v.preload = 'metadata';
      v.src = url;
    });
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!token || busy) return;
    const file = useLink.checked ? undefined : clip.files?.[0];
    const videoLink = useLink.checked ? link.value : '';
    if (!file && !videoLink) {
      note.textContent = ru ? 'Выберите видео.' : 'Please choose a video.';
      get('#choose').focus();
      return;
    }
    busy = true;
    submit.disabled = true;
    const controls = [
      source,
      clip,
      link,
      channel,
      get<HTMLTextAreaElement>('textarea'),
      get<HTMLButtonElement>('#choose'),
    ];
    controls.forEach((c) => (c.disabled = true));
    contact.readOnly = true;
    const error = ru
      ? 'Не удалось отправить. Попробуйте ещё раз.'
      : 'Could not send. Please try again.';
    try {
      if (file) {
        const seconds = await duration(file);
        if (
          !Number.isFinite(seconds) ||
          seconds > 300 ||
          file.size > maxFileSize
        ) {
          note.textContent = ru
            ? 'Выберите видео до 5 минут и 500 МБ или вставьте ссылку.'
            : 'Use a playable clip up to 5 minutes and 500 MB or paste a link.';
          emitAnalytics('free-review-fail');
          return;
        }
      }
      const ext =
        file?.type === 'video/quicktime'
          ? 'mov'
          : file?.type === 'video/webm'
            ? 'webm'
            : 'mp4';
      const payload = {
        token,
        channel: channel.value,
        email: channel.value === 'Email' ? contact.value.trim() : '',
        contact: channel.value === 'Email' ? '' : contact.value.trim(),
        question: get<HTMLTextAreaElement>('textarea').value,
        link: videoLink,
        ext,
      };
      note.textContent = ru ? 'Отправляю…' : 'Sending…';
      const endpoint = '/api/video-review';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (file) {
        const headers = {
          'x-review-key': result.key,
          'x-upload-id': result.id,
        };
        const parts: { partNumber: number; etag: string }[] = [];
        for (let offset = 0; offset < file.size; offset += partSize) {
          const body = file.slice(offset, offset + partSize);
          const part = await fetch(endpoint, {
            method: 'POST',
            headers: { ...headers, 'x-part': String(parts.length + 1) },
            body,
          });
          if (!part.ok) throw Error();
          parts.push(await part.json());
          note.textContent =
            Math.floor((100 * (offset + body.size)) / file.size) + '%';
        }
        const done = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(parts),
        });
        if (!done.ok || !(await done.json()).done) throw Error();
      } else if (!result.done) throw Error();
      emitAnalytics('free-review-submit');
      clip.value = '';
      link.value = '';
      filename.textContent = initial;
      contact.value = '';
      get<HTMLTextAreaElement>('textarea').value = '';
      saved.clear();
      note.textContent = ru
        ? 'Спасибо! Заявка принята.'
        : 'Thanks! I’ve received your request.';
    } catch {
      emitAnalytics('free-review-fail');
      note.textContent = error;
    } finally {
      busy = false;
      controls.forEach((c) => (c.disabled = false));
      syncSource();
      contact.readOnly = false;
      reset();
    }
  };
}
