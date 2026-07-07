const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, index: true, uppercase: true, trim: true },
  type: { type: String, required: true, enum: ['Percentage', 'Fixed'] },
  amount: { type: Number, required: true },
  min_purchase: { type: Number, default: 0 },
  max_discount: { type: Number },
  expiry_date: { type: Date },
  usage_limit: { type: Number },
  usage_count: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

module.exports = mongoose.model('Coupon', couponSchema);
