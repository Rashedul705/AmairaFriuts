const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const { isStorefrontVisible } = require('../utils/storefront');
const AbandonedCart = require('../models/AbandonedCart');
const SuccessfulCustomer = require('../models/SuccessfulCustomer');
const AbandonedCustomer = require('../models/AbandonedCustomer');
const { protectAdmin, protectCustomer, optionalCustomer } = require('../middleware/auth');
const { escapeRegex, normalizePhone, isValidBdPhone, roundMoney } = require('../utils/helpers');
const {
  getOrCreateSettings,
  estimateItemWeightKg,
  computeShippingFee,
  applyCoupon,
  incrementCouponUsage,
  computeCodAmount,
  isRevenueOrder
} = require('../utils/pricing');

const VALID_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
const VALID_PAYMENT_STATUSES = ['pending', 'paid', 'partial', 'failed'];

const generateTrackingID = async () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const trackingID = `AM-${result}`;
    const existing = await Order.findOne({ order_number: trackingID });
    if (!existing) return trackingID;
  }
  return `AM-${Date.now().toString(36).toUpperCase()}`;
};

const productIsPurchasable = (product) => {
  if (!product) return false;
  if (product.is_available === false) return false;
  if (product.inStock === false) return false;
  return true;
};

const resolveLineItem = async (item) => {
  const productId = item.productId || item.product_id;
  const product = await Product.findById(productId);
  if (!product) {
    const error = new Error(`Product not found: ${productId}`);
    error.statusCode = 404;
    throw error;
  }
  if (!(await isStorefrontVisible(product))) {
    const error = new Error(`"${product.title}" is not available. Please remove it from your cart.`);
    error.statusCode = 400;
    error.code = 'NOT_AVAILABLE';
    throw error;
  }
  if (!productIsPurchasable(product)) {
    const error = new Error(`"${product.title}" is currently out of stock. Please remove it from your cart.`);
    error.statusCode = 400;
    error.code = 'OUT_OF_STOCK';
    throw error;
  }

  const quantity = Number(item.quantity);
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 50) {
    const error = new Error(`Invalid quantity for "${product.title}". Please refresh your cart.`);
    error.statusCode = 400;
    throw error;
  }

  if (Number(product.stock_kg) > 0 && quantity > Number(product.stock_kg)) {
    const error = new Error(`Only ${product.stock_kg} left for "${product.title}". Please update your cart.`);
    error.statusCode = 400;
    error.code = 'INSUFFICIENT_STOCK';
    throw error;
  }

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const requestedVariant = item.variant || item.variant_name || item.selectedVariant?.label || '';
  let itemPrice = Number(product.price_per_kg) || 0;
  let variantName = requestedVariant || 'Default';
  let matchedVariant = null;

  if (variants.length > 0) {
    matchedVariant = variants.find((v) => String(v.label) === String(requestedVariant));
    if (!matchedVariant) {
      const error = new Error(`The selected pack for "${product.title}" is no longer available. Please refresh your cart and choose a current option.`);
      error.statusCode = 409;
      error.code = 'STALE_VARIANT';
      throw error;
    }
    itemPrice = Number(matchedVariant.price) || 0;
    variantName = matchedVariant.label;
  }

  if (!Number.isFinite(itemPrice) || itemPrice < 0) {
    const error = new Error(`Unable to price "${product.title}". Please refresh your cart.`);
    error.statusCode = 400;
    throw error;
  }

  return {
    product,
    matchedVariant,
    quantity,
    itemPrice: roundMoney(itemPrice),
    variantName,
    subtotal: roundMoney(itemPrice * quantity),
    weightKg: estimateItemWeightKg(product, matchedVariant, quantity)
  };
};

const buildPricedOrder = async ({ items, district, couponCode }) => {
  if (!Array.isArray(items) || items.length === 0) {
    const error = new Error('Please provide at least one item');
    error.statusCode = 400;
    throw error;
  }

  const settings = await getOrCreateSettings();
  const orderItems = [];
  let itemsTotal = 0;
  let freeDeliveryApplies = false;
  let totalWeightKg = 0;

  for (const item of items) {
    const line = await resolveLineItem(item);
    if (line.product.freeDelivery) freeDeliveryApplies = true;
    itemsTotal += line.subtotal;
    totalWeightKg += line.weightKg;
    orderItems.push({
      product_id: line.product._id,
      product_name: line.product.title,
      variant_name: line.variantName,
      quantity_kg: line.quantity,
      price_per_kg: line.itemPrice,
      subtotal: line.subtotal
    });
  }

  itemsTotal = roundMoney(itemsTotal);
  const { coupon, discountAmount } = await applyCoupon(couponCode, itemsTotal);
  const shippingFee = computeShippingFee({
    settings,
    district,
    itemsTotal,
    freeDeliveryApplies,
    totalWeightKg
  });
  const totalAmount = roundMoney(Math.max(0, itemsTotal - discountAmount + shippingFee));

  return { settings, orderItems, itemsTotal, discountAmount, shippingFee, totalAmount, coupon };
};

const mapPaymentMethod = (paymentMethod) => {
  const value = String(paymentMethod || '').toLowerCase();
  if (value === 'bkash') return 'bkash';
  if (value === 'nagad') return 'nagad';
  return 'cash_on_delivery';
};

const formatDhakaCsvDate = (value) => {
  if (!value) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date(value));
  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day} ${lookup.hour}:${lookup.minute}`;
};

const publicOrderView = (order) => ({
  _id: order._id,
  order_number: order.order_number,
  items: (order.items || []).map((item) => ({
    product_name: item.product_name,
    variant_name: item.variant_name,
    quantity_kg: item.quantity_kg,
    price_per_kg: item.price_per_kg,
    subtotal: item.subtotal,
    product_id: item.product_id
  })),
  subtotal: order.subtotal,
  delivery_charge: order.delivery_charge,
  discount_amount: order.discount_amount,
  coupon_code: order.coupon_code,
  total: order.total,
  payment_method: order.payment_method,
  payment_status: order.payment_status,
  payment_details: {
    advance_amount: order.payment_details?.advance_amount || 0
  },
  order_status: order.order_status,
  created_at: order.created_at,
  customer_snapshot: {
    name: order.customer_snapshot?.name,
    district: order.customer_snapshot?.district || order.customer_snapshot?.division
  },
  courier_info: order.courier_info ? {
    provider: order.courier_info.provider,
    tracking_code: order.courier_info.tracking_code,
    status: order.courier_info.status
  } : undefined
});

router.post('/quote', async (req, res) => {
  try {
    const priced = await buildPricedOrder({
      items: req.body.items,
      district: req.body.district,
      couponCode: req.body.couponCode
    });
    res.json({
      subtotal: priced.itemsTotal,
      discount_amount: priced.discountAmount,
      delivery_charge: priced.shippingFee,
      total: priced.totalAmount,
      coupon_code: priced.coupon ? priced.coupon.code : null
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, code: error.code });
  }
});

router.post('/', optionalCustomer, async (req, res) => {
  try {
    const {
      customerName,
      phone,
      district,
      shippingAddress,
      items,
      paymentMethod,
      paymentDetails,
      abandonedCartId,
      couponCode,
      notes,
      idempotencyKey
    } = req.body;

    if (!customerName || !phone || !district || !shippingAddress || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Please provide all required fields and at least one item' });
    }

    const cleanedPhone = normalizePhone(phone);
    if (!isValidBdPhone(cleanedPhone)) {
      return res.status(400).json({ message: 'Please enter a valid 11-digit Bangladesh mobile number' });
    }

    if (idempotencyKey) {
      const existing = await Order.findOne({ idempotency_key: String(idempotencyKey) });
      if (existing) {
        return res.status(200).json(existing);
      }
    }

    const recentDuplicate = await Order.findOne({
      'customer_snapshot.phone': cleanedPhone,
      created_at: { $gte: new Date(Date.now() - 90 * 1000) },
      order_status: 'pending'
    }).sort({ created_at: -1 });
    if (recentDuplicate) {
      const sameItems = JSON.stringify((recentDuplicate.items || []).map((i) => [String(i.product_id), i.variant_name, i.quantity_kg])) ===
        JSON.stringify(items.map((i) => [String(i.productId || i.product_id), i.variant || i.variant_name || '', Number(i.quantity)]));
      if (sameItems) {
        return res.status(200).json(recentDuplicate);
      }
    }

    const priced = await buildPricedOrder({ items, district, couponCode });
    const settings = priced.settings;
    const mappedPaymentMethod = mapPaymentMethod(paymentMethod);

    if (mappedPaymentMethod === 'cash_on_delivery' && settings.payment?.codEnabled === false) {
      return res.status(400).json({ message: 'Cash on delivery is currently unavailable' });
    }
    if (mappedPaymentMethod === 'bkash' && settings.payment?.bkashEnabled === false) {
      return res.status(400).json({ message: 'bKash payment is currently unavailable' });
    }
    if (mappedPaymentMethod === 'nagad' && settings.payment?.nagadEnabled === false) {
      return res.status(400).json({ message: 'Nagad payment is currently unavailable' });
    }

    const blacklisted = (settings.blacklistedPhones || []).map(normalizePhone);
    if (blacklisted.includes(cleanedPhone)) {
      return res.status(403).json({ message: 'This phone number cannot place orders. Please contact support.' });
    }

    if (mappedPaymentMethod === 'bkash' || mappedPaymentMethod === 'nagad') {
      const sender = normalizePhone(paymentDetails?.senderNumber);
      const trx = String(paymentDetails?.transactionId || '').trim();
      if (!isValidBdPhone(sender) || trx.length < 5) {
        return res.status(400).json({ message: 'Please provide a valid sender number and transaction ID' });
      }
    }

    let paymentStatus = 'pending';
    let advanceAmount = Number(paymentDetails?.advanceAmount) || 0;
    if (settings.payment?.partialAdvanceEnabled && mappedPaymentMethod === 'cash_on_delivery') {
      const requiredAdvance = Number(settings.payment.partialAdvanceAmount) || 0;
      if (requiredAdvance > 0 && advanceAmount < requiredAdvance) {
        return res.status(400).json({ message: `A partial advance of ৳ ${requiredAdvance} is required for cash on delivery orders` });
      }
      if (advanceAmount > 0) paymentStatus = 'partial';
    }

    const orderID = await generateTrackingID();
    const order = new Order({
      order_number: orderID,
      customer_id: req.customerUID || undefined,
      customer_snapshot: {
        name: String(customerName).trim(),
        phone: cleanedPhone,
        address: String(shippingAddress).trim(),
        district,
        division: district
      },
      items: priced.orderItems,
      subtotal: priced.itemsTotal,
      delivery_charge: priced.shippingFee,
      discount_amount: priced.discountAmount,
      coupon_code: priced.coupon ? priced.coupon.code : undefined,
      total: priced.totalAmount,
      payment_method: mappedPaymentMethod,
      payment_status: paymentStatus,
      payment_details: {
        sender_number: paymentDetails?.senderNumber ? normalizePhone(paymentDetails.senderNumber) : '',
        transaction_id: paymentDetails?.transactionId ? String(paymentDetails.transactionId).trim() : '',
        advance_amount: advanceAmount
      },
      notes: notes || undefined,
      order_status: 'pending',
      admin_seen: false,
      idempotency_key: idempotencyKey ? String(idempotencyKey) : undefined,
      source: 'website'
    });
    order.cod_amount = computeCodAmount(order);

    const savedOrder = await order.save();

    if (priced.coupon) {
      await incrementCouponUsage(priced.coupon);
    }

    if (abandonedCartId) {
      await AbandonedCart.findByIdAndUpdate(abandonedCartId, { status: 'Recovered' });
    }

    try {
      await SuccessfulCustomer.findOneAndUpdate(
        { phone: cleanedPhone },
        {
          $set: { name: customerName, district, shippingAddress, last_order_at: new Date() },
          $inc: { total_orders: 1, total_spent: priced.totalAmount },
          $setOnInsert: { first_order_at: new Date() }
        },
        { upsert: true, new: true }
      );
      await AbandonedCustomer.findOneAndDelete({ phone: cleanedPhone });
    } catch (err) {
      console.error('Error saving SuccessfulCustomer:', err);
    }

    res.status(201).json(savedOrder);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, code: error.code });
  }
});

router.get('/track/:query', async (req, res) => {
  try {
    const queryStr = String(req.params.query || '').trim();
    if (!queryStr) {
      return res.status(400).json({ message: 'Please provide an order ID or phone number' });
    }

    const looksLikeOrderId = /^AM-[A-Z0-9]+$/i.test(queryStr);
    const looksLikePhone = isValidBdPhone(queryStr);
    if (!looksLikeOrderId && !looksLikePhone) {
      return res.status(400).json({ message: 'Enter a valid Order ID (AM-XXXXX) or 11-digit mobile number' });
    }

    const orders = await Order.find(
      looksLikeOrderId
        ? { order_number: { $regex: new RegExp(`^${escapeRegex(queryStr)}$`, 'i') } }
        : { 'customer_snapshot.phone': normalizePhone(queryStr) }
    ).populate('items.product_id', 'title images slug').sort({ created_at: -1 }).limit(20);

    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: 'No orders found matching the tracking details' });
    }

    if (looksLikePhone) {
      return res.json(orders.map((order) => ({
        _id: order._id,
        order_number: order.order_number,
        order_status: order.order_status,
        created_at: order.created_at,
        total: order.total,
        item_count: (order.items || []).reduce((sum, item) => sum + (Number(item.quantity_kg) || 0), 0),
        lookup: 'phone'
      })));
    }

    res.json(orders.map(publicOrderView));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/my-orders', protectCustomer, async (req, res) => {
  try {
    const orders = await Order.find({ customer_id: req.customerUID })
      .populate('items.product_id', 'title images slug')
      .sort({ created_at: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/abandoned-carts', async (req, res) => {
  try {
    const { customerName, phone, district, shippingAddress, items, cartTotal, shippingFee } = req.body;
    const cleanedPhone = normalizePhone(phone);
    if (!customerName || !cleanedPhone) {
      return res.status(400).json({ message: 'Name and phone are required' });
    }

    let cart = await AbandonedCart.findOne({ phone: cleanedPhone, status: 'Abandoned' }).sort({ lastAttemptedAt: -1 });

    if (cart) {
      cart.customerName = customerName;
      cart.district = district;
      cart.shippingAddress = shippingAddress;
      cart.items = items;
      cart.cartTotal = cartTotal;
      cart.shippingFee = shippingFee;
      cart.lastAttemptedAt = Date.now();
      await cart.save();
    } else {
      cart = await AbandonedCart.create({
        customerName, phone: cleanedPhone, district, shippingAddress, items, cartTotal, shippingFee
      });
    }

    try {
      const existingSuccess = await SuccessfulCustomer.findOne({ phone: cleanedPhone });
      if (!existingSuccess) {
        await AbandonedCustomer.findOneAndUpdate(
          { phone: cleanedPhone },
          {
            $set: { name: customerName, district, shippingAddress, last_abandoned_at: Date.now() },
            $inc: { abandoned_cart_count: 1 }
          },
          { upsert: true, new: true }
        );
      }
    } catch (err) {
      console.error('Error saving AbandonedCustomer:', err);
    }

    res.status(201).json({ abandonedCartId: cart._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', protectAdmin, async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate('items.product_id', 'title images slug')
      .sort({ created_at: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/unseen-count', protectAdmin, async (req, res) => {
  try {
    const count = await Order.countDocuments({ admin_seen: { $ne: true }, order_status: { $nin: ['cancelled'] } });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/admin/mark-seen', protectAdmin, async (req, res) => {
  try {
    const result = await Order.updateMany({ admin_seen: { $ne: true } }, { $set: { admin_seen: true } });
    res.json({ success: true, modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/abandoned-carts', protectAdmin, async (req, res) => {
  try {
    const carts = await AbandonedCart.find({ status: 'Abandoned' }).sort({ lastAttemptedAt: -1 });
    res.json(carts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/admin/abandoned-carts/:id', protectAdmin, async (req, res) => {
  try {
    const deleted = await AbandonedCart.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Abandoned cart not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/admin/abandoned-carts', protectAdmin, async (req, res) => {
  try {
    const days = Number(req.query.olderThanDays);
    if (!Number.isFinite(days) || days < 1) {
      return res.status(400).json({ message: 'olderThanDays must be a number of at least 1' });
    }
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result = await AbandonedCart.deleteMany({
      status: 'Abandoned',
      lastAttemptedAt: { $lt: cutoff }
    });
    res.json({ success: true, deletedCount: result.deletedCount || 0 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/successful-customers', protectAdmin, async (req, res) => {
  try {
    const customers = await Order.aggregate([
      { $match: { order_status: { $nin: ['cancelled', 'returned', 'abandoned'] } } },
      { $group: {
          _id: '$customer_snapshot.phone',
          customerName: { $last: '$customer_snapshot.name' },
          phone: { $first: '$customer_snapshot.phone' },
          district: { $last: { $ifNull: ['$customer_snapshot.district', '$customer_snapshot.division'] } },
          shippingAddress: { $last: '$customer_snapshot.address' },
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$total' },
          lastOrderDate: { $max: '$created_at' }
      }},
      { $sort: { lastOrderDate: -1 } }
    ]);
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/reports', protectAdmin, async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ created_at: -1 });
    const validOrders = orders.filter(isRevenueOrder);
    const dailyMap = {};
    const monthlyMap = {};

    let collectedCod = 0;
    let pendingCod = 0;
    let paidOnline = 0;
    let grossSales = 0;
    let deliveredRevenue = 0;

    const dhakaDateKey = (value) => new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date(value || Date.now()));

    validOrders.forEach((order) => {
      const dayKey = dhakaDateKey(order.created_at || Date.now());
      const monthKey = dayKey.slice(0, 7);
      if (!dailyMap[dayKey]) dailyMap[dayKey] = { date: dayKey, orders: 0, sales: 0, delivered: 0 };
      if (!monthlyMap[monthKey]) monthlyMap[monthKey] = { month: monthKey, orders: 0, sales: 0, delivered: 0, deliveredRevenue: 0 };

      dailyMap[dayKey].orders += 1;
      dailyMap[dayKey].sales += Number(order.total) || 0;
      monthlyMap[monthKey].orders += 1;
      monthlyMap[monthKey].sales += Number(order.total) || 0;
      grossSales += Number(order.total) || 0;

      if (order.order_status === 'delivered') {
        dailyMap[dayKey].delivered += 1;
        monthlyMap[monthKey].delivered += 1;
        monthlyMap[monthKey].deliveredRevenue += Number(order.total) || 0;
        deliveredRevenue += Number(order.total) || 0;
      }

      const cod = computeCodAmount(order);
      if (order.payment_method === 'cash_on_delivery') {
        if (order.payment_status === 'paid' || order.order_status === 'delivered') {
          collectedCod += Number(order.total) || 0;
        } else {
          pendingCod += cod;
        }
      } else if (order.payment_status === 'paid') {
        paidOnline += Number(order.total) || 0;
      }
    });

    res.json({
      totals: {
        validOrders: validOrders.length,
        cancelledOrReturned: orders.length - validOrders.length,
        grossSales: roundMoney(grossSales),
        deliveredRevenue: roundMoney(deliveredRevenue),
        collectedCod: roundMoney(collectedCod),
        pendingCod: roundMoney(pendingCod),
        paidOnline: roundMoney(paidOnline)
      },
      daily: Object.values(dailyMap).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60),
      monthly: Object.values(monthlyMap).sort((a, b) => b.month.localeCompare(a.month))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/export.csv', protectAdmin, async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ created_at: -1 });
    const header = [
      'Order ID', 'Date', 'Customer', 'Phone', 'District', 'Address', 'Items',
      'Subtotal', 'Discount', 'Delivery', 'Total', 'Payment Method', 'Payment Status',
      'COD to Collect', 'Order Status', 'Coupon', 'Source'
    ];
    const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = orders.map((order) => [
      order.order_number,
      formatDhakaCsvDate(order.created_at),
      order.customer_snapshot?.name || '',
      order.customer_snapshot?.phone || '',
      order.customer_snapshot?.district || '',
      order.customer_snapshot?.address || '',
      (order.items || []).map((item) => `${item.product_name} (${item.variant_name}) x${item.quantity_kg}`).join('; '),
      order.subtotal,
      order.discount_amount || 0,
      order.delivery_charge,
      order.total,
      order.payment_method,
      order.payment_status,
      computeCodAmount(order),
      order.order_status,
      order.coupon_code || '',
      order.source || 'website'
    ].map(escapeCsv).join(','));

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="amaira-orders-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send([header.map(escapeCsv).join(','), ...rows].join('\n'));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/manual', protectAdmin, async (req, res) => {
  try {
    const {
      customerName, phone, district, shippingAddress, items,
      deliveryCharge, discountAmount, paymentMethod, paymentStatus,
      senderNumber, transactionId, advanceAmount, notes, internalNotes, source
    } = req.body;

    if (!customerName || !phone || !shippingAddress || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Customer name, phone, address, and at least one item are required' });
    }

    let subtotal = 0;
    const orderItems = items.map((item) => {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      const lineSub = roundMoney(qty * price);
      subtotal += lineSub;
      return {
        product_id: item.productId,
        product_name: item.productTitle || item.product_name || 'Product',
        variant_name: item.variant || item.variant_name || 'Default',
        quantity_kg: qty,
        price_per_kg: price,
        subtotal: lineSub
      };
    });

    const shippingFee = Number(deliveryCharge) || 0;
    const discount = Number(discountAmount) || 0;
    const total = roundMoney(Math.max(0, subtotal - discount + shippingFee));
    const orderID = await generateTrackingID();
    const mappedMethod = mapPaymentMethod(paymentMethod);

    const order = await Order.create({
      order_number: orderID,
      customer_snapshot: {
        name: customerName,
        phone: normalizePhone(phone),
        address: shippingAddress,
        district: district || 'Dhaka',
        division: district || 'Dhaka'
      },
      items: orderItems,
      subtotal: roundMoney(subtotal),
      delivery_charge: shippingFee,
      discount_amount: discount,
      total,
      payment_method: mappedMethod,
      payment_status: VALID_PAYMENT_STATUSES.includes(paymentStatus) ? paymentStatus : 'pending',
      payment_details: {
        sender_number: senderNumber || '',
        transaction_id: transactionId || '',
        advance_amount: Number(advanceAmount) || 0
      },
      order_status: 'confirmed',
      source: source || 'facebook_inbox',
      notes: notes || '',
      internal_notes: internalNotes || '',
      admin_seen: true,
      cod_amount: mappedMethod === 'cash_on_delivery' ? roundMoney(Math.max(0, total - (Number(advanceAmount) || 0))) : 0
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/admin/bulk-status', protectAdmin, async (req, res) => {
  try {
    const { orderIds, status } = req.body;
    if (!Array.isArray(orderIds) || orderIds.length === 0 || !status) {
      return res.status(400).json({ message: 'orderIds array and status are required' });
    }
    const nextStatus = String(status).toLowerCase();
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }
    const result = await Order.updateMany(
      { _id: { $in: orderIds } },
      { $set: { order_status: nextStatus } }
    );
    res.json({ success: true, modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/:id/status', protectAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const nextStatus = String(status || '').toLowerCase();
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.order_status = nextStatus;
    order.admin_seen = true;
    if (nextStatus === 'delivered' && order.payment_method === 'cash_on_delivery' && order.payment_status !== 'paid') {
      order.payment_status = 'paid';
    }
    order.cod_amount = computeCodAmount(order);
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/:id/admin', protectAdmin, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const { order_status, payment_status, internal_notes, notes, customer_snapshot, delivery_charge, discount_amount } = req.body;
    if (order_status) {
      const nextStatus = String(order_status).toLowerCase();
      if (!VALID_STATUSES.includes(nextStatus)) {
        return res.status(400).json({ message: 'Invalid order status' });
      }
      order.order_status = nextStatus;
    }
    if (payment_status) {
      if (!VALID_PAYMENT_STATUSES.includes(payment_status)) {
        return res.status(400).json({ message: 'Invalid payment status' });
      }
      order.payment_status = payment_status;
    }
    if (internal_notes !== undefined) order.internal_notes = internal_notes;
    if (notes !== undefined) order.notes = notes;
    if (customer_snapshot) {
      order.customer_snapshot = { ...order.customer_snapshot.toObject(), ...customer_snapshot };
    }
    if (delivery_charge !== undefined) order.delivery_charge = roundMoney(delivery_charge);
    if (discount_amount !== undefined) order.discount_amount = roundMoney(discount_amount);
    if (delivery_charge !== undefined || discount_amount !== undefined) {
      order.total = roundMoney(Math.max(0, (Number(order.subtotal) || 0) - (Number(order.discount_amount) || 0) + (Number(order.delivery_charge) || 0)));
    }
    order.admin_seen = true;
    order.cod_amount = computeCodAmount(order);

    const updated = await order.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/:id/courier/steadfast', protectAdmin, async (req, res) => {
  try {
    const apiKey = process.env.STEADFAST_API_KEY;
    const secretKey = process.env.STEADFAST_SECRET_KEY;
    if (!apiKey || !secretKey) {
      return res.status(400).json({
        message: 'Steadfast API credentials (STEADFAST_API_KEY and STEADFAST_SECRET_KEY) are not configured in Server/.env'
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (['cancelled', 'returned'].includes(order.order_status)) {
      return res.status(400).json({ message: 'Cannot dispatch a cancelled or returned order' });
    }

    const axios = require('axios');
    const payload = {
      invoice: order.order_number,
      recipient_name: order.customer_snapshot?.name || 'Customer',
      recipient_phone: order.customer_snapshot?.phone || '',
      recipient_address: `${order.customer_snapshot?.address || ''}, ${order.customer_snapshot?.district || order.customer_snapshot?.division || ''}`,
      cod_amount: computeCodAmount(order),
      note: order.notes || 'Handle with care - Fresh Fruits'
    };

    const sfRes = await axios.post('https://portal.packzy.com/api/v1/create_order', payload, {
      headers: {
        'Api-Key': apiKey,
        'Secret-Key': secretKey,
        'Content-Type': 'application/json'
      }
    });

    const consignment = sfRes.data?.consignment || {};
    order.courier_info = {
      provider: 'Steadfast',
      consignment_id: String(consignment.consignment_id || ''),
      tracking_code: String(consignment.tracking_code || ''),
      status: consignment.status || 'in_review',
      pushed_at: new Date()
    };
    if (order.order_status === 'pending' || order.order_status === 'confirmed') {
      order.order_status = 'shipped';
    }
    await order.save();

    res.json({ success: true, courier_info: order.courier_info, order });
  } catch (error) {
    res.status(500).json({ message: error.response?.data?.message || error.message });
  }
});

module.exports = router;
