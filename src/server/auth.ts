import { db } from '../content/blog';
import type { AstroCookies } from 'astro';

const lifetime = 8 * 60 * 60;
const cookie = 'editor_session';
const encoder = new TextEncoder();
const hex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), n => n.toString(16).padStart(2, '0')).join('');
const digest = async (value: string) => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
function equalBytes(left: Uint8Array, right: Uint8Array) {
  return left.byteLength === right.byteLength && crypto.subtle.timingSafeEqual(left, right);
}

async function derive(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100000,
  }, key, 256));
}

export async function authenticate(request: Request, cookies: AstroCookies, form: FormData | null) {
  const action = form?.get('action');
  const field = (name: string) => String(form?.get(name) ?? '');
  const now = Date.now();
  const token = cookies.get(cookie)?.value;
  const hash = token ? await digest(token) : '';
  const session = hash && await db.prepare(`SELECT username FROM editor_sessions s JOIN editor e ON e.id=s.editor_id
    WHERE s.digest=? AND s.expires>?`).bind(hash, now).first<string>('username');
  const user = session || '';
  const redirect = (location: string) => ({ user: '', location, status: 303, error: '' });
  const result = (status: number, error: string) => ({ user, status, error, location: '' });
  if (action === 'logout') {
    await db.prepare('DELETE FROM editor_sessions WHERE digest=?').bind(hash).run();
    cookies.delete(cookie, { path: '/admin' });
    return redirect('/admin/');
  }
  if (action !== 'login' && !(action === 'account' && user)) return result(200, '');
  if (user && action === 'login') return redirect('/admin/');
  const client = await digest(request.headers.get('CF-Connecting-IP') || 'local');
  const [, attempt] = await db.batch([
    db.prepare('DELETE FROM login_attempts WHERE expires<=?').bind(now),
    db.prepare(`INSERT INTO login_attempts VALUES (?,1,?)
      ON CONFLICT(client) DO UPDATE SET attempts=attempts+1 RETURNING attempts`).bind(client, now + 600000),
  ]);
  if (Number(attempt.results[0].attempts) > 8) return result(429, 'Слишком много попыток. Попробуйте через 10 минут.');
  const editor = await db.prepare('SELECT * FROM editor WHERE id=1').first<{username:string; salt:string; verifier:string}>();
  const password = field('password');
  const name = field('username').trim().toLowerCase();
  if (!editor || !password || password.length > 256 ||
      !equalBytes(encoder.encode(await derive(password, editor.salt)), encoder.encode(editor.verifier)) ||
      (action === 'login' && name !== editor.username)) return result(401, 'Проверьте логин и пароль.');
  await db.prepare('DELETE FROM login_attempts WHERE client=?').bind(client).run();
  if (action === 'account') {
    const next = field('next');
    if (!/^[a-z0-9._-]{3,48}$/.test(name)) return result(422, 'Введите от 3 до 48 латинских букв, цифр, точек, дефисов или подчёркиваний.');
    if (next.length < 11 || next.length > 256 || next !== field('repeat')) return result(422, 'Пароли должны совпадать и содержать от 11 до 256 символов.');
    const salt = crypto.randomUUID();
    const update = await db.prepare('UPDATE editor SET username=?, salt=?, verifier=? WHERE id=1 AND salt=?')
      .bind(name, salt, await derive(next, salt), editor.salt).run();
    if (!update.meta.changes) return result(409, 'Данные уже изменены. Войдите заново.');
    cookies.delete(cookie, { path: '/admin' });
    return redirect('/admin/?changed=1');
  }
  const sessionToken = crypto.randomUUID() + crypto.randomUUID();
  await db.batch([
    db.prepare('DELETE FROM editor_sessions WHERE expires<=?').bind(now),
    db.prepare('INSERT INTO editor_sessions SELECT ?,?,id FROM editor WHERE id=1 AND salt=?')
      .bind(await digest(sessionToken), now + lifetime * 1000, editor.salt),
  ]);
  cookies.set(cookie, sessionToken, { path: '/admin', httpOnly: true, secure: new URL(request.url).protocol === 'https:', sameSite: 'strict', maxAge: lifetime });
  return redirect('/admin/');
}
