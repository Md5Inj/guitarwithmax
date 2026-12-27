import type { AstroCookies } from 'astro';
import { db } from '../content/blog';
import { recentAccessLogs } from './accessLog';
import { authenticate } from './auth';
import { readCopy, save, type EditorRow } from './editor';

const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': "frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
};

export type AdminView = {
  user: string;
  error: string;
  account: boolean;
  id: string | null;
  row: EditorRow | null;
  form: FormData | null;
  editing: FormData | null;
  isPost: boolean;
  title: string;
  deleted: boolean;
  changed: boolean;
  logs: string[] | null;
};

function reply(body: BodyInit | null, status: number, extra?: Record<string, string>) {
  return new Response(body, { status, headers: { ...headers, ...extra } });
}

export type AdminResult = Response | { redirect: string } | { status: number; view: AdminView };

export async function handleAdmin(request: Request, url: URL, cookies: AstroCookies): Promise<AdminResult> {
  const isPost = request.method === 'POST';
  const origin = request.headers.get('origin');
  if (isPost && (!origin || origin !== url.origin)) return reply(null, 403);

  const form = isPost ? await request.formData() : null;
  const auth = await authenticate(request, cookies, form);
  if (auth.location) return { redirect: auth.location };

  let error = auth.error;
  let status = auth.status;
  const { user } = auth;
  const params = url.searchParams;
  const account = params.has('account');
  const logs = Boolean(user && params.has('logs'));
  const id = account || logs ? null : params.get('id');
  const row = user && id && id !== 'new'
    ? await db.prepare('SELECT * FROM posts WHERE id=?').bind(id).first<EditorRow>()
    : null;
  if (user && id && id !== 'new' && !row) return reply('404', 404);

  if (user && row && form?.get('action') === 'delete') {
    const result = await db.prepare('DELETE FROM posts WHERE id=? AND revision=? AND en_slug=? AND ru_slug=?')
      .bind(row.id, Number(form.get('revision')), form.get('en_slug'), form.get('ru_slug')).run();
    if (result.meta.changes) return { redirect: '/admin/?deleted=1' };
    error = 'Статья изменилась. Удаление отменено. Проверьте последнюю версию.';
    status = 409;
  }

  const editing = Boolean(user && id && form && ['publish', 'draft', 'unpublish'].includes(String(form.get('action'))));
  if (editing && form) {
    const result = await save(form, row, readCopy(form));
    if (typeof result === 'number') return { redirect: '/admin/?id=' + result + '&saved=1' };
    error = result;
    status = 422;
  }

  const title = !user ? 'Вход' : account ? 'Профиль' : logs ? 'Логи' : id ? 'Редактор' : 'Статьи';
  return {
    status,
    view: {
      user,
      error,
      account,
      id,
      row,
      form,
      editing: editing ? form : null,
      isPost,
      title,
      deleted: Boolean(user && !id && params.has('deleted')),
      changed: params.has('changed'),
      logs: logs ? await recentAccessLogs() : null,
    } satisfies AdminView,
  };
}

export { headers as adminHeaders };
