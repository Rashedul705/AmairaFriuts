const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const { protectAdmin } = require('../middleware/auth');
const { uniqueSlug } = require('../utils/seedCategories');
const { generateSlug } = require('../utils/helpers');
const { clearProductCache } = require('../utils/storefront');

const serialize = (category) => ({
  _id: category._id,
  id: category._id,
  name: category.name,
  name_bn: category.name_bn || '',
  slug: category.slug,
  sort_order: category.sort_order || 0,
  active: category.active !== false,
  image: category.image || '',
  emoji: category.emoji || ''
});

router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ active: true }).sort({ sort_order: 1, name: 1 });
    const counts = await Product.aggregate([
      { $match: { is_available: { $ne: false }, category: { $nin: [null, ''] } } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map((row) => [row._id, row.count]));
    const visible = categories
      .map((category) => ({ ...serialize(category), productCount: countMap.get(category.name) || 0 }))
      .filter((category) => category.productCount > 0);
    res.json(visible);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin', protectAdmin, async (req, res) => {
  try {
    const categories = await Category.find({}).sort({ sort_order: 1, name: 1 });
    const withCounts = await Promise.all(categories.map(async (category) => {
      const productCount = await Product.countDocuments({ category: category.name });
      return { ...serialize(category), productCount };
    }));
    res.json(withCounts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', protectAdmin, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const existingName = await Category.findOne({ name });
    if (existingName) {
      return res.status(400).json({ message: 'A category with this name already exists' });
    }

    const slug = await uniqueSlug(req.body.slug || name);
    const maxSort = await Category.findOne({}).sort({ sort_order: -1 });
    const category = await Category.create({
      name,
      name_bn: String(req.body.name_bn || '').trim(),
      slug,
      sort_order: req.body.sort_order !== undefined ? Number(req.body.sort_order) : ((maxSort?.sort_order || 0) + 10),
      active: req.body.active !== undefined ? Boolean(req.body.active) : true,
      image: String(req.body.image || '').trim(),
      emoji: String(req.body.emoji || '').trim()
    });

    clearProductCache();
    res.status(201).json(serialize(category));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/reorder', protectAdmin, async (req, res) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ message: 'items array is required' });
    }
    await Promise.all(items.map((item, index) => {
      if (!item.id && !item._id) return null;
      return Category.findByIdAndUpdate(item.id || item._id, {
        sort_order: item.sort_order !== undefined ? Number(item.sort_order) : (index + 1) * 10
      });
    }));
    clearProductCache();
    const categories = await Category.find({}).sort({ sort_order: 1, name: 1 });
    res.json(categories.map(serialize));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', protectAdmin, async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const previousName = category.name;
    if (req.body.name !== undefined) {
      const name = String(req.body.name || '').trim();
      if (!name) {
        return res.status(400).json({ message: 'Category name is required' });
      }
      const clash = await Category.findOne({ name, _id: { $ne: category._id } });
      if (clash) {
        return res.status(400).json({ message: 'A category with this name already exists' });
      }
      category.name = name;
    }
    if (req.body.name_bn !== undefined) category.name_bn = String(req.body.name_bn || '').trim();
    if (req.body.slug !== undefined) {
      category.slug = await uniqueSlug(req.body.slug || category.name, category._id);
    } else if (req.body.name !== undefined && generateSlug(previousName) === category.slug) {
      category.slug = await uniqueSlug(category.name, category._id);
    }
    if (req.body.sort_order !== undefined) category.sort_order = Number(req.body.sort_order) || 0;
    if (req.body.active !== undefined) category.active = Boolean(req.body.active);
    if (req.body.image !== undefined) category.image = String(req.body.image || '').trim();
    if (req.body.emoji !== undefined) category.emoji = String(req.body.emoji || '').trim();

    await category.save();

    if (previousName !== category.name) {
      await Product.updateMany({ category: previousName }, { $set: { category: category.name } });
    }

    clearProductCache();
    res.json(serialize(category));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/:id/active', protectAdmin, async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    category.active = req.body.active !== undefined ? Boolean(req.body.active) : !category.active;
    await category.save();
    clearProductCache();
    res.json(serialize(category));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    const inUse = await Product.countDocuments({ category: category.name });
    if (inUse > 0) {
      return res.status(400).json({
        message: `Cannot delete "${category.name}" because ${inUse} product(s) still use it. Reassign those products or deactivate the category instead.`
      });
    }
    await Category.deleteOne({ _id: category._id });
    clearProductCache();
    res.json({ message: 'Category removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
