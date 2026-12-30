const express = require('express');
const router = express.Router();
const Coupon = require('../models/Coupon');
const { protectAdmin } = require('../middleware/auth');

// @desc    Validate a coupon code
// @route   POST /api/coupons/validate
// @access  Public
router.post('/validate', async (req, res) => {
  try {
    const { code, cartTotal } = req.body;
    
    if (!code) {
      return res.status(400).json({ message: 'Coupon code is required' });
    }

    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });

    if (!coupon) {
      return res.status(404).json({ message: 'Invalid coupon code' });
    }

    if (!coupon.active) {
      return res.status(400).json({ message: 'This coupon is no longer active' });
    }

    if (coupon.expiry_date && new Date(coupon.expiry_date) < new Date()) {
      return res.status(400).json({ message: 'This coupon has expired' });
    }

    if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
      return res.status(400).json({ message: 'This coupon has reached its usage limit' });
    }

    if (coupon.min_purchase && cartTotal < coupon.min_purchase) {
      return res.status(400).json({ message: `Minimum order for this code is ৳ ${coupon.min_purchase}` });
    }

    let discountAmount = 0;
    if (coupon.type === 'Percentage') {
      discountAmount = Math.round(cartTotal * (coupon.amount / 100));
      if (coupon.max_discount && discountAmount > coupon.max_discount) {
        discountAmount = coupon.max_discount;
      }
    } else {
      discountAmount = coupon.amount;
    }

    // Never let discount exceed subtotal
    if (discountAmount > cartTotal) {
      discountAmount = cartTotal;
    }

    res.json({
      code: coupon.code,
      discountAmount: discountAmount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all coupons
// @route   GET /api/coupons
// @access  Private (Admin)
router.get('/', protectAdmin, async (req, res) => {
  try {
    const coupons = await Coupon.find({}).sort({ created_at: -1 });
    const now = new Date();
    const enriched = coupons.map((c) => {
      const obj = c.toObject();
      const isExpired = Boolean(obj.expiry_date && new Date(obj.expiry_date) < now);
      return {
        ...obj,
        isExpired,
        active: isExpired ? false : obj.active
      };
    });
    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Create a new coupon
// @route   POST /api/coupons
// @access  Private (Admin)
router.post('/', protectAdmin, async (req, res) => {
  try {
    const { code, type, amount, min_purchase, max_discount, expiry_date, usage_limit, active } = req.body;
    
    if (!code || !type || amount === undefined) {
      return res.status(400).json({ message: 'Code, type, and amount are required' });
    }

    const existing = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (existing) {
      return res.status(400).json({ message: 'Coupon code already exists' });
    }

    const coupon = new Coupon({
      code: code.trim().toUpperCase(),
      type,
      amount,
      min_purchase: min_purchase || 0,
      max_discount: max_discount || null,
      expiry_date: expiry_date || null,
      usage_limit: usage_limit || null,
      active: active !== undefined ? active : true
    });

    const savedCoupon = await coupon.save();
    res.status(201).json(savedCoupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update a coupon
// @route   PUT /api/coupons/:id
// @access  Private (Admin)
router.put('/:id', protectAdmin, async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }

    const { code, type, amount, min_purchase, max_discount, expiry_date, usage_limit, active } = req.body;

    if (code) {
      // Check if new code conflicts
      const upperCode = code.trim().toUpperCase();
      if (upperCode !== coupon.code) {
        const existing = await Coupon.findOne({ code: upperCode });
        if (existing) {
          return res.status(400).json({ message: 'Coupon code already exists' });
        }
        coupon.code = upperCode;
      }
    }

    if (type !== undefined) coupon.type = type;
    if (amount !== undefined) coupon.amount = amount;
    if (min_purchase !== undefined) coupon.min_purchase = min_purchase;
    if (max_discount !== undefined) coupon.max_discount = max_discount || null;
    if (expiry_date !== undefined) coupon.expiry_date = expiry_date || null;
    if (usage_limit !== undefined) coupon.usage_limit = usage_limit || null;
    if (active !== undefined) coupon.active = active;

    const updatedCoupon = await coupon.save();
    res.json(updatedCoupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Delete a coupon
// @route   DELETE /api/coupons/:id
// @access  Private (Admin)
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }
    await Coupon.deleteOne({ _id: req.params.id });
    res.json({ message: 'Coupon removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
