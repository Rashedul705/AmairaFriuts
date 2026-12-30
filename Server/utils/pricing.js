const StoreSettings = require('../models/StoreSettings');
const Coupon = require('../models/Coupon');
const { roundMoney } = require('./helpers');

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
  'shariatpur'
]);

const getOrCreateSettings = async () => {
  let settings = await StoreSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await StoreSettings.create({ key: 'default' });
  }
  return settings;
};

const resolveShippingZone = (district) => {
  const value = String(district || '').trim().toLowerCase();
  if (!value) return 'outside';
  if (value === 'dhaka' || value.includes('dhaka')) return 'dhaka';
  if (SUB_DHAKA_DISTRICTS.has(value)) return 'sub';
  return 'outside';
};

const estimateItemWeightKg = (product, variant, quantity) => {
  const qty = Number(quantity) || 0;
  const label = String(variant?.label || '');
  const kgMatch = label.match(/(\d+(?:\.\d+)?)\s*kg/i);
  if (kgMatch) return Number(kgMatch[1]) * qty;
  const gmMatch = label.match(/(\d+(?:\.\d+)?)\s*(g|gm|gram)/i);
  if (gmMatch) return (Number(gmMatch[1]) / 1000) * qty;
  const base = Number(product?.weight_kg) > 0 ? Number(product.weight_kg) : 1;
  return base * qty;
};

const computeShippingFee = ({ settings, district, itemsTotal, freeDeliveryApplies, totalWeightKg }) => {
  const shipping = settings?.shipping || {};
  const threshold = Number(shipping.freeDeliveryThreshold) || 0;
  if (freeDeliveryApplies) return 0;
  if (threshold > 0 && itemsTotal >= threshold) return 0;

  const zone = resolveShippingZone(district);
  let fee = Number(shipping.outsideDhakaCharge);
  if (zone === 'dhaka') fee = Number(shipping.dhakaCharge);
  if (zone === 'sub') fee = Number(shipping.subDhakaCharge);
  if (!Number.isFinite(fee)) {
    fee = zone === 'dhaka' ? 80 : zone === 'sub' ? 110 : 150;
  }

  const extraPerKg = Number(shipping.weightExtraPerKg) || 0;
  if (extraPerKg > 0 && totalWeightKg > 1) {
    fee += extraPerKg * (totalWeightKg - 1);
  }
  return roundMoney(Math.max(0, fee));
};

const applyCoupon = async (couponCode, itemsTotal) => {
  if (!couponCode) {
    return { coupon: null, discountAmount: 0 };
  }

  const coupon = await Coupon.findOne({ code: String(couponCode).trim().toUpperCase() });
  if (!coupon || !coupon.active) {
    const error = new Error('Invalid or inactive coupon code');
    error.statusCode = 400;
    throw error;
  }
  if (coupon.expiry_date && new Date(coupon.expiry_date) < new Date()) {
    const error = new Error('This coupon has expired');
    error.statusCode = 400;
    throw error;
  }
  if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
    const error = new Error('This coupon has reached its usage limit');
    error.statusCode = 400;
    throw error;
  }
  if (coupon.min_purchase && itemsTotal < coupon.min_purchase) {
    const error = new Error(`Minimum order for this code is ৳ ${coupon.min_purchase}`);
    error.statusCode = 400;
    throw error;
  }

  let discountAmount = 0;
  if (coupon.type === 'Percentage') {
    discountAmount = Math.round(itemsTotal * (coupon.amount / 100));
    if (coupon.max_discount && discountAmount > coupon.max_discount) {
      discountAmount = coupon.max_discount;
    }
  } else {
    discountAmount = coupon.amount;
  }
  if (discountAmount > itemsTotal) discountAmount = itemsTotal;

  return { coupon, discountAmount: roundMoney(discountAmount) };
};

const incrementCouponUsage = async (coupon) => {
  if (!coupon) return;
  const filter = { _id: coupon._id, active: true };
  if (coupon.usage_limit) {
    filter.usage_count = { $lt: coupon.usage_limit };
  }
  const updated = await Coupon.findOneAndUpdate(filter, { $inc: { usage_count: 1 } }, { new: true });
  if (!updated) {
    const error = new Error('This coupon is no longer available');
    error.statusCode = 400;
    throw error;
  }
};

const computeCodAmount = (order) => {
  if (!order) return 0;
  if (order.payment_status === 'paid') return 0;
  const advance = Number(order.payment_details?.advance_amount) || 0;
  return roundMoney(Math.max(0, (Number(order.total) || 0) - advance));
};

const isRevenueOrder = (order) => {
  const status = String(order?.order_status || '').toLowerCase();
  return status !== 'cancelled' && status !== 'returned';
};

module.exports = {
  getOrCreateSettings,
  resolveShippingZone,
  estimateItemWeightKg,
  computeShippingFee,
  applyCoupon,
  incrementCouponUsage,
  computeCodAmount,
  isRevenueOrder
};
