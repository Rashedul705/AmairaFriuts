export const API_BASE = '';

export const DEFAULT_SHIPPING = {
  dhakaCharge: 80,
  subDhakaCharge: 110,
  outsideDhakaCharge: 150,
  freeDeliveryThreshold: 0,
  weightExtraPerKg: 0,
  courierName: 'Steadfast',
};

export const DEFAULT_PAYMENT = {
  codEnabled: true,
  bkashEnabled: true,
  bkashNumber: '',
  nagadEnabled: true,
  nagadNumber: '',
  partialAdvanceEnabled: false,
  partialAdvanceAmount: 200,
};

const SUB_DHAKA_DISTRICTS = new Set([
  'gazipur',
  'narayanganj',
  'narsingdi',
  'manikganj',
  'munshiganj',
  'tangail',
  'kishoreganj',
  'faridpur',
  'madaripur',
  'gopalganj',
  'rajbari',
  'shariatpur',
]);

export function resolveShippingZone(district) {
  const value = String(district || '').trim().toLowerCase();
  if (!value) return 'outside';
  if (value === 'dhaka' || value.includes('dhaka')) return 'dhaka';
  if (SUB_DHAKA_DISTRICTS.has(value)) return 'sub';
  return 'outside';
}

export function estimateItemWeightKg(item) {
  const qty = Number(item.quantity) || 0;
  const label = String(item.selectedVariant?.label || '');
  const kgMatch = label.match(/(\d+(?:\.\d+)?)\s*kg/i);
  if (kgMatch) return Number(kgMatch[1]) * qty;
  const gmMatch = label.match(/(\d+(?:\.\d+)?)\s*(g|gm|gram)/i);
  if (gmMatch) return (Number(gmMatch[1]) / 1000) * qty;
  const base = Number(item.weight_kg) > 0 ? Number(item.weight_kg) : 1;
  return base * qty;
}

export function computeShippingFee({ shipping, district, cartItems, cartTotal }) {
  const config = { ...DEFAULT_SHIPPING, ...(shipping || {}) };
  const items = cartItems || [];
  const freeDeliveryApplies = items.some((item) => item.freeDelivery);
  const threshold = Number(config.freeDeliveryThreshold) || 0;
  if (freeDeliveryApplies) return 0;
  if (threshold > 0 && Number(cartTotal) >= threshold) return 0;

  const zone = resolveShippingZone(district);
  let fee = Number(config.outsideDhakaCharge);
  if (zone === 'dhaka') fee = Number(config.dhakaCharge);
  if (zone === 'sub') fee = Number(config.subDhakaCharge);
  if (!Number.isFinite(fee)) fee = zone === 'dhaka' ? 80 : zone === 'sub' ? 110 : 150;

  const extraPerKg = Number(config.weightExtraPerKg) || 0;
  const totalWeightKg = items.reduce((sum, item) => sum + estimateItemWeightKg(item), 0);
  if (extraPerKg > 0 && totalWeightKg > 1) {
    fee += extraPerKg * (totalWeightKg - 1);
  }
  return Math.max(0, Math.round(fee));
}

export function deliveryCopy(shipping) {
  const config = { ...DEFAULT_SHIPPING, ...(shipping || {}) };
  const threshold = Number(config.freeDeliveryThreshold) || 0;
  if (threshold > 0) {
    return `Delivery ৳${config.dhakaCharge} inside Dhaka, ৳${config.subDhakaCharge} nearby districts, ৳${config.outsideDhakaCharge} elsewhere. Free delivery on orders of ৳${threshold}+ and on selected products.`;
  }
  return `Delivery ৳${config.dhakaCharge} inside Dhaka, ৳${config.subDhakaCharge} nearby districts, and ৳${config.outsideDhakaCharge} outside Dhaka. Selected products include free delivery.`;
}

export async function fetchStoreSettings() {
  try {
    const res = await fetch('/api/settings', { cache: 'no-store' });
    if (!res.ok) return { shipping: DEFAULT_SHIPPING, payment: DEFAULT_PAYMENT, store: null };
    const data = await res.json();
    return {
      shipping: { ...DEFAULT_SHIPPING, ...(data.shipping || {}) },
      payment: { ...DEFAULT_PAYMENT, ...(data.payment || {}) },
      store: data.store || null,
    };
  } catch {
    return { shipping: DEFAULT_SHIPPING, payment: DEFAULT_PAYMENT, store: null };
  }
}

export async function fetchCategories() {
  try {
    const res = await fetch('/api/categories', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function categoryLabel(category) {
  if (!category) return '';
  if (typeof category === 'string') return category;
  return category.name_bn ? `${category.name}` : category.name;
}

export function categoriesWithProducts(categories, products) {
  if (!Array.isArray(products) || products.length === 0) return categories || [];
  const names = new Set(
    products
      .filter((product) => product && product.is_available !== false && product.category)
      .map((product) => String(product.category).trim().toLowerCase())
  );
  return (categories || []).filter((category) => names.has(String(category.name || '').trim().toLowerCase()));
}
