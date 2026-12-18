import { TRIAL_BOOKING_COOKIE } from '../config/booking';

document.addEventListener('lesson-booked', () => {
  const prefix = document.documentElement.lang === 'ru' ? '/ru' : '';
  const path = prefix + '/booking-confirmed/';
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = TRIAL_BOOKING_COOKIE + '=1; Path=' + path + '; Max-Age=60; SameSite=Lax' + secure;
  window.location.assign(path);
}, { once: true });
