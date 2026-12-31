const mongoose = require('mongoose');

const storeSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  shipping: {
    dhakaCharge: { type: Number, default: 80 },
    subDhakaCharge: { type: Number, default: 110 },
    outsideDhakaCharge: { type: Number, default: 150 },
    freeDeliveryThreshold: { type: Number, default: 0 },
    weightExtraPerKg: { type: Number, default: 0 },
    courierName: { type: String, default: 'Steadfast' }
  },
  payment: {
    codEnabled: { type: Boolean, default: true },
    bkashEnabled: { type: Boolean, default: true },
    bkashNumber: { type: String, default: '01740-414134' },
    nagadEnabled: { type: Boolean, default: true },
    nagadNumber: { type: String, default: '01740-414134' },
    partialAdvanceEnabled: { type: Boolean, default: false },
    partialAdvanceAmount: { type: Number, default: 200 }
  },
  store: {
    name: { type: String, default: 'Amaira Fruits' },
    address: { type: String, default: 'Porsha, Naogaon, Rajshahi, Bangladesh' },
    phone: { type: String, default: '01740414134' },
    email: { type: String, default: 'sales@amairafruits.com' },
    website: { type: String, default: 'amairafruits.com' }
  },
  blacklistedPhones: [{ type: String }]
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

module.exports = mongoose.model('StoreSettings', storeSettingsSchema);
