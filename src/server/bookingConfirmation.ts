import type { AstroCookies } from 'astro';
import { TRIAL_BOOKING_COOKIE } from '../config/booking';

export function consumeBookingConfirmation(cookies: AstroCookies, path: string) {
  if (cookies.get(TRIAL_BOOKING_COOKIE)?.value !== '1') return false;
  cookies.delete(TRIAL_BOOKING_COOKIE, { path });
  return true;
}
