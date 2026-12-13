import { Hono } from 'hono';

export const api = new Hono<{ Bindings: Env }>();

api.get('/health', (c) => c.json({ ok: true }));
