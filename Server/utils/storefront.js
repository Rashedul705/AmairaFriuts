const Category = require('../models/Category');
const { escapeRegex } = require('./helpers');

const productCache = {
  data: {},
  timestamp: {}
};
const CACHE_DURATION = 60 * 1000;

const clearProductCache = () => {
  productCache.data = {};
  productCache.timestamp = {};
};

const getCached = (key) => {
  if (productCache.data[key] && (Date.now() - productCache.timestamp[key]) < CACHE_DURATION) {
    return productCache.data[key];
  }
  return null;
};

const setCached = (key, value) => {
  productCache.data[key] = value;
  productCache.timestamp[key] = Date.now();
};

async function getActiveCategoryNames() {
  const categories = await Category.find({ active: { $ne: false } }).select('name');
  return categories.map((category) => category.name).filter(Boolean);
}

async function storefrontProductQuery(category) {
  const activeNames = await getActiveCategoryNames();
  const query = {
    is_available: { $ne: false },
    category: { $in: activeNames }
  };

  if (category && category !== 'All Products') {
    query.$and = [
      { category: { $regex: new RegExp(`^${escapeRegex(category)}$`, 'i') } },
      { category: { $in: activeNames } }
    ];
    delete query.category;
  }

  return query;
}

async function isStorefrontVisible(product) {
  if (!product || product.is_available === false || !product.category) return false;
  const category = await Category.findOne({ name: product.category, active: { $ne: false } }).select('_id');
  return Boolean(category);
}

module.exports = {
  clearProductCache,
  getCached,
  setCached,
  getActiveCategoryNames,
  storefrontProductQuery,
  isStorefrontVisible
};
