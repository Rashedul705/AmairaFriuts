const Category = require('../models/Category');
const Product = require('../models/Product');
const { generateSlug } = require('./helpers');

const DEFAULT_CATEGORIES = [
  { name: 'Combo Package', name_bn: 'কম্বো প্যাকেজ', slug: 'combo-package', sort_order: 10, emoji: '🧺' },
  { name: 'Mango (আম)', name_bn: 'আম', slug: 'mango', sort_order: 20, emoji: '🥭' },
  { name: 'Dates (খেজুর)', name_bn: 'খেজুর', slug: 'dates', sort_order: 30, emoji: '🌴' },
  { name: 'Pickle (আচার)', name_bn: 'আচার', slug: 'pickle', sort_order: 40, emoji: '🫙' },
  { name: 'Fresh Fruits', name_bn: 'তাজা ফল', slug: 'fresh-fruits', sort_order: 50, emoji: '🍇' },
  { name: 'Dried Mango (শুকনো আম)', name_bn: 'শুকনো আম', slug: 'dried-mango', sort_order: 60, emoji: '🥭' },
  { name: 'Black Garlic (ব্ল্যাক গার্লিক)', name_bn: 'ব্ল্যাক গার্লিক', slug: 'black-garlic', sort_order: 70, emoji: '🧄' }
];

const uniqueSlug = async (base, excludeId = null) => {
  let slug = generateSlug(base) || `category-${Date.now()}`;
  let attempt = 0;
  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Category.findOne(query);
    if (!existing) return slug;
    attempt += 1;
    slug = `${generateSlug(base) || 'category'}-${attempt}`;
  }
};

const seedCategories = async () => {
  for (const item of DEFAULT_CATEGORIES) {
    const existing = await Category.findOne({
      $or: [{ slug: item.slug }, { name: item.name }]
    });
    if (!existing) {
      await Category.create({ ...item, active: true });
    }
  }

  const productCategories = await Product.distinct('category');
  let nextSort = 80;
  for (const raw of productCategories) {
    const name = String(raw || '').trim();
    if (!name) continue;
    const existing = await Category.findOne({ name });
    if (!existing) {
      const slug = await uniqueSlug(name);
      await Category.create({
        name,
        name_bn: '',
        slug,
        sort_order: nextSort,
        active: true
      });
      nextSort += 10;
    }
  }
};

module.exports = { seedCategories, uniqueSlug, DEFAULT_CATEGORIES };
