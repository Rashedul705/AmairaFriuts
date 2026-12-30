const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  name_bn: { type: String, default: '', trim: true },
  slug: { type: String, required: true, unique: true, index: true, trim: true },
  sort_order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  image: { type: String, default: '' },
  emoji: { type: String, default: '' }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

categorySchema.index({ name: 1 });

module.exports = mongoose.model('Category', categorySchema);
