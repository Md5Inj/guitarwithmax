import { Hono, type Context } from 'hono';
import { actions, i18n, middleware, notFound, pages } from 'astro/hono';
import { cf } from '@astrojs/cloudflare/hono';
import { api } from './server/api';
import { recordAccessLog } from './server/accessLog';
import { isScannerPath } from './server/blockScanners';

const app = new Hono<{ Bindings: Env }>();

function hasExecutionContext(c: Context) {
  try {
    return Boolean(c.executionCtx);
  } catch {
    return false;
  }
}

app.use(async (c, next) => {
  await next();
  const task = recordAccessLog(c.req.raw, c.res);
  if (hasExecutionContext(c)) c.executionCtx.waitUntil(task);
  else await task;
});
app.use(async (c, next) => {
  if (isScannerPath(new URL(c.req.url).pathname)) return c.body(null, 403);
  await next();
});
const cloudflare = cf();
app.use((c, next) => (hasExecutionContext(c) ? cloudflare(c, next) : next()));

app.route('/api', api);

app.use(notFound());
app.use(actions());
app.use(middleware());
app.use(i18n());
app.use(pages());

export default app;
