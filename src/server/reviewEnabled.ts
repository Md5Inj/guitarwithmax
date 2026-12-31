import { env } from 'cloudflare:workers';
import { localTest } from '../lib/review';

export function reviewEnabled(host: string) {
  return Boolean(env.FEEDBACK && (localTest(host) || (env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY)));
}
