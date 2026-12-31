export const DEFAULT_STORE_INFO = {
  name: 'Amaira Fruits',
  address: 'Porsha, Naogaon, Rajshahi, Bangladesh',
  phone: '01740414134',
  email: 'sales@amairafruits.com',
  website: 'amairafruits.com',
};

const PAYMENT_METHOD_LABELS = {
  cash_on_delivery: 'Cash on Delivery (COD)',
  cod: 'Cash on Delivery (COD)',
  bkash: 'bKash',
  nagad: 'Nagad',
};

const PAYMENT_STATUS_LABELS = {
  pending: 'Pending',
  paid: 'Paid',
  partial: 'Partial',
  failed: 'Failed',
};

const ORDER_STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
};

function titleCaseFallback(value) {
  return String(value || '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function paymentMethodLabel(method) {
  const key = String(method || '').trim().toLowerCase();
  if (!key) return PAYMENT_METHOD_LABELS.cash_on_delivery;
  return PAYMENT_METHOD_LABELS[key] || titleCaseFallback(method);
}

export function paymentStatusLabel(status) {
  const key = String(status || 'pending').trim().toLowerCase();
  return PAYMENT_STATUS_LABELS[key] || titleCaseFallback(status || 'pending');
}

export function orderStatusLabel(status) {
  const key = String(status || 'pending').trim().toLowerCase();
  return ORDER_STATUS_LABELS[key] || titleCaseFallback(status || 'pending');
}

export function formatAddress(parts = {}) {
  const source = parts || {};
  const values = [
    source.address || source.shippingAddress,
    source.district || source.division,
  ]
    .map((value) => String(value || '').trim())
    .filter(Boolean);
  return values.join(', ');
}

export function dhakaDateKey(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatDhakaDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const period = String(lookup.dayPeriod || '').toUpperCase();
  return `${lookup.day} ${lookup.month} ${lookup.year}, ${lookup.hour}:${lookup.minute} ${period}`;
}

export function deliveryChargeLabel(amount) {
  const charge = Number(amount) || 0;
  return charge === 0 ? 'Free' : `৳${charge}`;
}

export function isUnpaidCod(order) {
  const method = String(order?.payment_method || order?.paymentMethod || '').toLowerCase();
  const status = String(order?.payment_status || order?.paymentStatus || 'pending').toLowerCase();
  return (method === 'cash_on_delivery' || method === 'cod' || !method) && status !== 'paid';
}

export function amountDueCod(order) {
  const codAmount = Number(order?.cod_amount);
  if (Number.isFinite(codAmount) && codAmount > 0) return codAmount;
  return Number(order?.total ?? order?.totalAmount) || 0;
}

export function normalizeStoreInfo(store) {
  return { ...DEFAULT_STORE_INFO, ...(store || {}) };
}
