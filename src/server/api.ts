import { Hono } from 'hono';
import { createBooking, listBookingSlots } from './calBooking';

export const api = new Hono<{ Bindings: Env }>();

api.get('/health', (c) => c.json({ ok: true }));
api.get('/booking/slots', (c) => listBookingSlots(c.req.raw));
api.post('/booking', (c) => createBooking(c.req.raw));
