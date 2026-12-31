const express = require('express');
const router = express.Router();
const StoreSettings = require('../models/StoreSettings');
const { protectAdmin } = require('../middleware/auth');

const DEFAULT_STORE = {
  name: 'Amaira Fruits',
  address: 'Porsha, Naogaon, Rajshahi, Bangladesh',
  phone: '01740414134',
  email: 'sales@amairafruits.com',
  website: 'amairafruits.com'
};

const PREVIOUS_DEFAULT_ADDRESS = 'Banani, Dhaka, Bangladesh';
const STORE_FIELDS = ['name', 'address', 'phone', 'email', 'website'];

const publicStore = (store) => ({
  name: store?.name || DEFAULT_STORE.name,
  address: store?.address || DEFAULT_STORE.address,
  phone: store?.phone || DEFAULT_STORE.phone,
  email: store?.email || DEFAULT_STORE.email,
  website: store?.website || DEFAULT_STORE.website
});

const getOrCreateSettings = async () => {
  let settings = await StoreSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await StoreSettings.create({ key: 'default' });
  }

  const currentAddress = String(settings.store?.address || '').trim();
  if (!currentAddress || currentAddress === PREVIOUS_DEFAULT_ADDRESS) {
    settings.store = {
      ...publicStore(settings.store),
      address: DEFAULT_STORE.address
    };
    await settings.save();
  }

  return settings;
};

const validateStoreUpdate = (store) => {
  if (!store || typeof store !== 'object' || Array.isArray(store)) {
    return { error: 'Store information must be an object' };
  }

  const next = {};
  for (const field of STORE_FIELDS) {
    if (store[field] === undefined) continue;
    if (typeof store[field] !== 'string') {
      return { error: `${field} must be text` };
    }
    const value = store[field].trim();
    if (!value) {
      return { error: `${field} is required` };
    }
    if (value.length > 200) {
      return { error: `${field} is too long` };
    }
    next[field] = value;
  }

  if (Object.keys(next).length === 0) {
    return { error: 'Store information is required' };
  }
  if (next.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email)) {
    return { error: 'Enter a valid email address' };
  }
  if (next.phone && !/^[0-9+\-\s]{8,20}$/.test(next.phone)) {
    return { error: 'Enter a valid phone number' };
  }
  if (next.website) {
    next.website = next.website.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    if (!next.website || /\s/.test(next.website)) {
      return { error: 'Enter a valid website' };
    }
  }

  return { store: next };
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
      store: publicStore(settings.store)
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
    const { shipping, payment, blacklistedPhones, store } = req.body;

    if (shipping) {
      settings.shipping = { ...settings.shipping.toObject(), ...shipping };
    }
    if (payment) {
      settings.payment = { ...settings.payment.toObject(), ...payment };
    }
    if (Array.isArray(blacklistedPhones)) {
      settings.blacklistedPhones = blacklistedPhones.map(p => String(p).trim()).filter(Boolean);
    }
    if (store !== undefined) {
      const checked = validateStoreUpdate(store);
      if (checked.error) {
        return res.status(400).json({ message: checked.error });
      }
      settings.store = {
        ...publicStore(settings.store),
        ...checked.store
      };
    }

    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
