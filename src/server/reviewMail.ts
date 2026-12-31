import { site } from '../config/site';

export async function notifyReview(
  env: Pick<Env, 'REVIEW_MAIL' | 'REVIEW_RECIPIENT'>,
  key: string,
  encoded: string,
) {
  try {
    const to = env.REVIEW_RECIPIENT;
    if (!to) throw new Error('Missing recipient');
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const { channel, contact, email, question } = JSON.parse(new TextDecoder().decode(bytes));
    const url = new URL('/admin/reviews/', site.url);
    url.searchParams.set('review', key);
    await env.REVIEW_MAIL.send({
      from: 'reviews@guitarwithmax.com',
      to,
      subject: 'GuitarWithMax | Новая заявка на видеоразбор',
      text: [
        'Открыть заявку в админке',
        url.href,
        '',
        key.endsWith('.link') ? 'Ученик прислал ссылку на видео.' : 'Ученик загрузил видео.',
        'Ответить через ' + channel,
        contact && 'Контакт: ' + contact,
        email && 'Email: ' + email,
        question && 'Вопрос ученика: ' + question,
      ].join('\n'),
    });
  } catch {
    // The review is already stored. Never encourage a duplicate submission.
    console.error('Video review email failed', key);
  }
}
