import type { AstroCookies } from 'astro';

export function consumeBookingConfirmation(cookies: AstroCookies, path: string) {
  if (cookies.get('trial_booking_confirmed')?.value !== '1') return false;
  cookies.delete('trial_booking_confirmed', { path });
  return true;
}
