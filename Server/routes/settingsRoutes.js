const express = require('express');
const router = express.Router();
const StoreSettings = require('../models/StoreSettings');
const { protectAdmin } = require('../middleware/auth');

const getOrCreateSettings = async () => {
  let settings = await StoreSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await StoreSettings.create({ key: 'default' });
  }
  return settings;
};

// @desc    Get public store settings (shipping & payment config)
// @route   GET /api/settings
// @access  Public
router.get('/', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({
      shipping: settings.shipping,
      payment: settings.payment,
      store: {
        name: settings.store?.name || 'Amaira Fruits',
        address: settings.store?.address || 'Banani, Dhaka, Bangladesh',
        phone: settings.store?.phone || '01740414134',
        email: settings.store?.email || 'sales@amairafruits.com',
        website: settings.store?.website || 'amairafruits.com'
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get full admin store settings (including blacklistedPhones)
// @route   GET /api/settings/admin
// @access  Private (Admin)
router.get('/admin', protectAdmin, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update store settings
// @route   PUT /api/settings
// @access  Private (Admin)
router.put('/', protectAdmin, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const { shipping, payment, blacklistedPhones } = req.body;

    if (shipping) {
      settings.shipping = { ...settings.shipping.toObject(), ...shipping };
    }
    if (payment) {
      settings.payment = { ...settings.payment.toObject(), ...payment };
    }
    if (Array.isArray(blacklistedPhones)) {
      settings.blacklistedPhones = blacklistedPhones.map(p => String(p).trim()).filter(Boolean);
    }

    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
