const uid = new URLSearchParams(location.search).get('uid');
const key = 'flitt-test-order-active';
const validUid = typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid);

try {
  const rawOrder = localStorage.getItem(key);
  const order = rawOrder ? JSON.parse(rawOrder) as { order?: string; lang?: string } : null;
  if (validUid && order?.order) {
    localStorage.setItem(key + order.order, uid);
    const path = order.lang === 'ru' ? '/ru/buy/' : '/buy/';
    location.replace(path + '?bookingUid=' + encodeURIComponent(uid));
  }
} catch {
  // Keep the manual return link available if browser storage is unavailable.
}
