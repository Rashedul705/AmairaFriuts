const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const AbandonedCart = require('../models/AbandonedCart');
const SuccessfulCustomer = require('../models/SuccessfulCustomer');
const AbandonedCustomer = require('../models/AbandonedCustomer');
const Coupon = require('../models/Coupon');
const { protect } = require('../middleware/auth');

// Helper to generate unique human-readable tracking ID
const generateTrackingID = async () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let isUnique = false;
  let trackingID = '';

  while (!isUnique) {
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    trackingID = `AM-${result}`;
    
    const existing = await Order.findOne({ orderID: trackingID });
    if (!existing) {
      isUnique = true;
    }
  }

  return trackingID;
};

// @desc    Place a new order
// @route   POST /api/orders
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { 
      customerName, 
      phone, 
      district, 
      shippingAddress, 
      items, 
      paymentMethod,
      paymentDetails,
      customerUID,
      abandonedCartId,
      couponCode,
      notes
    } = req.body;

    if (!customerName || !phone || !district || !shippingAddress || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Please provide all required fields and at least one item' });
    }

    let itemsTotal = 0;
    const orderItems = [];
    let freeDeliveryApplies = false;

    // Process each item
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }

      // Determine price of the variant
      let itemPrice = product.pricePerKg || product.price_per_kg || product.basePrice || 0;
      const selectedVariant = product.variants?.find(v => v.label === item.variant);
      if (selectedVariant) {
        itemPrice = selectedVariant.price;
      }

      if (product.freeDelivery) {
        freeDeliveryApplies = true;
      }

      itemsTotal += (itemPrice * item.quantity);
      
      orderItems.push({
        product_id: product._id,
        product_name: product.title,
        variant_name: item.variant || 'Default',
        quantity_kg: item.quantity,
        price_per_kg: itemPrice,
        subtotal: (itemPrice * item.quantity)
      });
    }

    // Determine shipping fee based on district
    // e.g. Dhaka: 80, Others: 150. If any product specifies free delivery, it's 0.
    let shippingFee = 150;
    if (freeDeliveryApplies) {
      shippingFee = 0;
    } else {
      const isDhaka = district.toLowerCase().includes('dhaka');
      shippingFee = isDhaka ? 80 : 150;
    }

    let discountAmount = 0;
    let appliedCoupon = null;
    
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase() });
      if (coupon && coupon.active) {
        let isValid = true;
        if (coupon.expiry_date && new Date(coupon.expiry_date) < new Date()) isValid = false;
        if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) isValid = false;
        if (coupon.min_purchase && itemsTotal < coupon.min_purchase) isValid = false;
        
        if (isValid) {
          appliedCoupon = coupon;
          if (coupon.type === 'Percentage') {
            discountAmount = Math.round(itemsTotal * (coupon.amount / 100));
            if (coupon.max_discount && discountAmount > coupon.max_discount) {
              discountAmount = coupon.max_discount;
            }
          } else {
            discountAmount = coupon.amount;
          }
          if (discountAmount > itemsTotal) {
            discountAmount = itemsTotal;
          }
        }
      }
    }

    const totalAmount = itemsTotal - discountAmount + shippingFee;

    const orderID = await generateTrackingID();

    let mappedPaymentMethod = 'cash_on_delivery';
    if (paymentMethod === 'bKash' || paymentMethod === 'bkash') mappedPaymentMethod = 'bkash';
    if (paymentMethod === 'Nagad' || paymentMethod === 'nagad') mappedPaymentMethod = 'nagad';

    const order = new Order({
      order_number: orderID,
      customer_id: customerUID || undefined,
      customer_snapshot: {
        name: customerName,
        phone: phone,
        address: shippingAddress,
        district: district,
        division: district
      },
      items: orderItems,
      subtotal: itemsTotal,
      delivery_charge: shippingFee,
      discount_amount: discountAmount,
      coupon_code: appliedCoupon ? appliedCoupon.code : undefined,
      total: totalAmount,
      payment_method: mappedPaymentMethod,
      payment_status: 'pending',
      payment_details: paymentDetails ? {
        sender_number: paymentDetails.senderNumber || '',
        transaction_id: paymentDetails.transactionId || '',
        advance_amount: Number(paymentDetails.advanceAmount) || 0
      } : undefined,
      notes: notes || undefined,
      order_status: 'pending'
    });

    const savedOrder = await order.save();
    
    if (appliedCoupon) {
      await Coupon.findByIdAndUpdate(appliedCoupon._id, { $inc: { usage_count: 1 } });
    }
    
    if (abandonedCartId) {
      await AbandonedCart.findByIdAndUpdate(abandonedCartId, { status: 'Recovered' });
    }

    // Save/Update in SuccessfulCustomer section
    try {
      await SuccessfulCustomer.findOneAndUpdate(
        { phone },
        { 
          $set: { name: customerName, district, shippingAddress, last_order_at: new Date() },
          $inc: { total_orders: 1, total_spent: totalAmount },
          $setOnInsert: { first_order_at: new Date() }
        },
        { upsert: true, new: true }
      );

      // Ensure they are removed from AbandonedCustomer since they are now successful
      await AbandonedCustomer.findOneAndDelete({ phone });
    } catch (err) {
      console.error('Error saving SuccessfulCustomer:', err);
    }

    res.status(201).json(savedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Track order by OrderID or Phone
// @route   GET /api/orders/track/:query
// @access  Public
router.get('/track/:query', async (req, res) => {
  try {
    const queryStr = req.params.query.trim();
    // Allow tracking by OrderID (e.g. AM-XXXXX) or exact Phone number
    const orders = await Order.find({
      $or: [
        { order_number: { $regex: new RegExp(`^${queryStr}$`, 'i') } },
        { 'customer_snapshot.phone': queryStr }
      ]
    }).populate('items.product_id', 'title images slug').sort({ created_at: -1 });

    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: 'No orders found matching the tracking details' });
    }

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private (Admin)
router.get('/', protect, async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate('items.product_id', 'title images slug')
      .sort({ created_at: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update order status
// @route   PATCH /api/orders/:id/status
// @access  Private (Admin)
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status || !['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].includes(status.toLowerCase())) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.order_status = status.toLowerCase();
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get logged in customer's order history
// @route   GET /api/orders/my-orders
// @access  Private (Customer)
router.get('/my-orders', protect, async (req, res) => {
  try {
    const orders = await Order.find({ customer_id: req.adminId })
      .populate('items.product_id', 'title images slug')
      .sort({ created_at: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Log an abandoned cart
// @route   POST /api/orders/abandoned-carts
// @access  Public
router.post('/abandoned-carts', async (req, res) => {
  try {
    const { customerName, phone, district, shippingAddress, items, cartTotal, shippingFee } = req.body;
    
    let cart = await AbandonedCart.findOne({ phone, status: 'Abandoned' }).sort({ lastAttemptedAt: -1 });
    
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
        customerName, phone, district, shippingAddress, items, cartTotal, shippingFee
      });
    }

    // Save/Update in AbandonedCustomer section (only if they are NOT a successful customer)
    try {
      const existingSuccess = await SuccessfulCustomer.findOne({ phone });
      if (!existingSuccess) {
        await AbandonedCustomer.findOneAndUpdate(
          { phone },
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

// @desc    Get all abandoned carts
// @route   GET /api/orders/admin/abandoned-carts
// @access  Private (Admin)
router.get('/admin/abandoned-carts', protect, async (req, res) => {
  try {
    const carts = await AbandonedCart.find({ status: 'Abandoned' }).sort({ lastAttemptedAt: -1 });
    res.json(carts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get aggregated successful customers from orders
// @route   GET /api/orders/admin/successful-customers
// @access  Private (Admin)
router.get('/admin/successful-customers', protect, async (req, res) => {
  try {
    const customers = await Order.aggregate([
      { $match: { order_status: { $nin: ['cancelled', 'abandoned'] } } },
      { $group: {
          _id: "$customer_snapshot.phone",
          customerName: { $last: "$customer_snapshot.name" },
          phone: { $first: "$customer_snapshot.phone" },
          district: { $last: { $ifNull: ["$customer_snapshot.district", "$customer_snapshot.division"] } },
          shippingAddress: { $last: "$customer_snapshot.address" },
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: "$total" },
          lastOrderDate: { $max: "$created_at" }
      }},
      { $sort: { lastOrderDate: -1 } }
    ]);
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Create a manual order from Admin (Facebook inbox / Phone orders)
// @route   POST /api/orders/admin/manual
// @access  Private (Admin)
router.post('/admin/manual', protect, async (req, res) => {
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
    const orderItems = items.map(item => {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      const lineSub = qty * price;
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
    const total = Math.max(0, subtotal - discount + shippingFee);
    const orderID = await generateTrackingID();

    let mappedMethod = 'cash_on_delivery';
    if (paymentMethod === 'bKash' || paymentMethod === 'bkash') mappedMethod = 'bkash';
    if (paymentMethod === 'Nagad' || paymentMethod === 'nagad') mappedMethod = 'nagad';

    const order = await Order.create({
      order_number: orderID,
      customer_snapshot: {
        name: customerName,
        phone,
        address: shippingAddress,
        district: district || 'Dhaka',
        division: district || 'Dhaka'
      },
      items: orderItems,
      subtotal,
      delivery_charge: shippingFee,
      discount_amount: discount,
      total,
      payment_method: mappedMethod,
      payment_status: paymentStatus || 'pending',
      payment_details: {
        sender_number: senderNumber || '',
        transaction_id: transactionId || '',
        advance_amount: Number(advanceAmount) || 0
      },
      order_status: 'confirmed',
      source: source || 'facebook_inbox',
      notes: notes || '',
      internal_notes: internalNotes || ''
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update order details (status, payment_status, internal_notes, customer)
// @route   PATCH /api/orders/:id/admin
// @access  Private (Admin)
router.patch('/:id/admin', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const { order_status, payment_status, internal_notes, notes, customer_snapshot } = req.body;
    if (order_status) order.order_status = order_status;
    if (payment_status) order.payment_status = payment_status;
    if (internal_notes !== undefined) order.internal_notes = internal_notes;
    if (notes !== undefined) order.notes = notes;
    if (customer_snapshot) {
      order.customer_snapshot = { ...order.customer_snapshot.toObject(), ...customer_snapshot };
    }

    const updated = await order.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Bulk update order statuses
// @route   PATCH /api/orders/admin/bulk-status
// @access  Private (Admin)
router.patch('/admin/bulk-status', protect, async (req, res) => {
  try {
    const { orderIds, status } = req.body;
    if (!Array.isArray(orderIds) || orderIds.length === 0 || !status) {
      return res.status(400).json({ message: 'orderIds array and status are required' });
    }
    const result = await Order.updateMany(
      { _id: { $in: orderIds } },
      { $set: { order_status: status } }
    );
    res.json({ success: true, modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Push confirmed order to Steadfast Courier (server-side API credentials from .env)
// @route   POST /api/orders/:id/courier/steadfast
// @access  Private (Admin)
router.post('/:id/courier/steadfast', protect, async (req, res) => {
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

    const axios = require('axios');
    const codAmount = order.payment_status === 'paid'
      ? 0
      : Math.max(0, order.total - (order.payment_details?.advance_amount || 0));

    const payload = {
      invoice: order.order_number,
      recipient_name: order.customer_snapshot?.name || 'Customer',
      recipient_phone: order.customer_snapshot?.phone || '',
      recipient_address: `${order.customer_snapshot?.address || ''}, ${order.customer_snapshot?.district || order.customer_snapshot?.division || ''}`,
      cod_amount: codAmount,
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
