document.addEventListener('lesson-booked', () => {
  const prefix = document.documentElement.lang === 'ru' ? '/ru' : '';
  window.location.assign(prefix + '/booking-confirmed/');
}, { once: true });
