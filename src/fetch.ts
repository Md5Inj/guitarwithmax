import { Hono, type Context } from 'hono';
import { actions, i18n, middleware, notFound, pages } from 'astro/hono';
import { cf } from '@astrojs/cloudflare/hono';
import { api } from './server/api';

const app = new Hono<{ Bindings: Env }>();

function hasExecutionContext(c: Context) {
  try {
    return Boolean(c.executionCtx);
  } catch {
    return false;
  }
}
const cloudflare = cf();
app.use((c, next) => (hasExecutionContext(c) ? cloudflare(c, next) : next()));

app.route('/api', api);

app.use(notFound());
app.use(actions());
app.use(middleware());
app.use(i18n());
app.use(pages());

export default app;
