import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

const fail = (status = 400) => new Response(null, { status });
const channels = ['Email', 'Instagram', 'WhatsApp', 'Telegram'];

export const POST: APIRoute = async ({ request, url }) => {
  if (request.headers.get('origin') !== url.origin) return fail(403);
  const data = await request.json().catch(() => null);
  if (!data || typeof data.problem !== 'string' || typeof data.channel !== 'string' || typeof data.contact !== 'string')
    return fail();
  const problem = data.problem.trim();
  const contact = data.contact.trim();
  if (!problem || problem.length > 300 || !contact || contact.length > 120 || !channels.includes(data.channel))
    return fail();
  if (data.channel === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return fail();

  const to = env.REVIEW_RECIPIENT;
  if (to && env.REVIEW_MAIL) {
    try {
      await env.REVIEW_MAIL.send({
        from: 'reviews@guitarwithmax.com',
        to,
        subject: 'GuitarWithMax | Что-то не работает',
        text: ['Что случилось: ' + problem, 'Ответить через ' + data.channel, 'Контакт: ' + contact].join('\n'),
      });
    } catch {
      console.error('Problem report email failed');
      return fail(503);
    }
  } else if (!import.meta.env.DEV) {
    return fail(503);
  }
  return Response.json({ ok: true });
};
