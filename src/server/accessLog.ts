import { env } from 'cloudflare:workers';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const clip = (value: string, max: number) => (value.length > max ? value.slice(0, max) : value);
const dash = (value: string | null | undefined) => {
  const text = value?.trim();
  return text ? text : '-';
};
const quote = (value: string) => value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

function apacheTime(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getUTCDate())}/${months[date.getUTCMonth()]}/${date.getUTCFullYear()}:${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} +0000`;
}

function contentLength(response: Response) {
  const raw = response.headers.get('content-length');
  if (!raw) return null;
  const bytes = Number(raw);
  return Number.isInteger(bytes) && bytes >= 0 ? bytes : null;
}

async function responseBytes(response: Response) {
  const known = contentLength(response);
  if (known !== null) return known;
  try {
    return (await response.clone().arrayBuffer()).byteLength;
  } catch {
    return null;
  }
}

export async function formatAccessLog(request: Request, response: Response, date = new Date()) {
  const url = new URL(request.url);
  const ip = clip(dash(request.headers.get('CF-Connecting-IP')), 64);
  const method = clip(request.method || '-', 16);
  const path = clip(`${url.pathname}${url.search}`, 2048);
  const protocol = 'HTTP/1.1';
  const status = response.status;
  const bytes = await responseBytes(response);
  const referer = clip(dash(request.headers.get('referer')), 2048);
  const userAgent = clip(dash(request.headers.get('user-agent')), 1024);
  const line = `${ip} - - [${apacheTime(date)}] "${quote(method)} ${quote(path)} ${protocol}" ${status} ${bytes ?? '-'} "${quote(referer)}" "${quote(userAgent)}"`;
  return {
    ts: date.toISOString(),
    ip,
    method,
    path,
    protocol,
    status,
    bytes,
    referer,
    userAgent,
    line,
  };
}

export async function recordAccessLog(request: Request, response: Response) {
  try {
    const row = await formatAccessLog(request, response);
    await env.BLOG.prepare(`INSERT INTO access_logs
      (ts, ip, method, path, protocol, status, bytes, referer, user_agent, line)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(row.ts, row.ip, row.method, row.path, row.protocol, row.status, row.bytes, row.referer, row.userAgent, row.line)
      .run();
  } catch {
    // Access logging must never break the site.
  }
}

export async function recentAccessLogs(limit = 300) {
  try {
    const rows = await env.BLOG.prepare('SELECT line FROM access_logs ORDER BY id DESC LIMIT ?').bind(limit).all<{ line: string }>();
    return rows.results.map((row) => row.line);
  } catch {
    return [];
  }
}
