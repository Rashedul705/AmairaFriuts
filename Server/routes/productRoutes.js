const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const { protectAdmin } = require('../middleware/auth');
const { generateSlug } = require('../utils/helpers');
const {
  clearProductCache,
  getCached,
  setCached,
  storefrontProductQuery,
  isStorefrontVisible
} = require('../utils/storefront');

const clearCache = clearProductCache;

const uniqueProductSlug = async (base, excludeId = null) => {
  const root = generateSlug(base) || `product-${Date.now()}`;
  let slug = root;
  let attempt = 0;
  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Product.findOne(query);
    if (!existing) return slug;
    attempt += 1;
    slug = `${root}-${attempt}`;
  }
};

const assertActiveCategory = async (categoryName, { allowInactiveName } = {}) => {
  const name = String(categoryName || '').trim();
  if (!name) {
    const error = new Error('Please provide a category');
    error.statusCode = 400;
    throw error;
  }
  const category = await Category.findOne({ name });
  if (!category) {
    const error = new Error(`Unknown category "${name}". Create it in Admin → Categories first.`);
    error.statusCode = 400;
    throw error;
  }
  if (category.active === false && category.name !== allowInactiveName) {
    const error = new Error(`Category "${name}" is inactive. Choose an active category.`);
    error.statusCode = 400;
    throw error;
  }
  return category.name;
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const cacheKey = `products_${category || 'all'}`;
    const cached = getCached(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const query = await storefrontProductQuery(category);
    const products = await Product.find(query).sort({ created_at: -1 });
    setCached(cacheKey, products);
    res.json(products);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
});

// @desc    Get all products for admin, including hidden ones
// @route   GET /api/products/admin
// @access  Private (Admin)
router.get('/admin', protectAdmin, async (req, res) => {
  try {
    const products = await Product.find({}).sort({ created_at: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get single product by slug
// @route   GET /api/products/:slug
// @access  Public
router.get('/:slug', async (req, res) => {
  try {
    const slug = req.params.slug;
    const cacheKey = `product_${slug}`;
    const cached = getCached(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const product = await Product.findOne({ slug });
    if (!product || !(await isStorefrontVisible(product))) {
      return res.status(404).json({ message: 'Product not found' });
    }

    setCached(cacheKey, product);
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Create a product
// @route   POST /api/products
// @access  Private (Admin)
router.post('/', protectAdmin, async (req, res) => {
  try {
    clearCache();
    const {
      title, description, pricePerKg, daysLeftForPrice, images, category, variants,
      inStock, stockQuantity, freeDelivery, sku, weightKg, compareAtPrice, slug: customSlug,
      metaTitle, metaDescription, meta_title, meta_description, stock_kg, price_validity_days,
      is_available
    } = req.body;

    if (!title || !pricePerKg || !category) {
      return res.status(400).json({ message: 'Please provide title, pricePerKg, and category' });
    }

    const resolvedCategory = await assertActiveCategory(category);

    const slug = await uniqueProductSlug(customSlug || title);

    const product = new Product({
      name: title,
      title,
      slug,
      description,
      meta_title: metaTitle || meta_title || '',
      meta_description: metaDescription || meta_description || '',
      sku: sku || '',
      weight_kg: weightKg !== undefined ? Number(weightKg) : 1,
      compare_at_price: compareAtPrice !== undefined && compareAtPrice !== '' ? Number(compareAtPrice) : undefined,
      price_per_kg: pricePerKg,
      price_validity_days: price_validity_days !== undefined ? price_validity_days : daysLeftForPrice,
      price_updated_at: Date.now(),
      images: images || [],
      category: resolvedCategory,
      variants: variants || [],
      inStock: inStock !== undefined ? inStock : true,
      stock_kg: stockQuantity !== undefined ? Number(stockQuantity) : (stock_kg !== undefined ? Number(stock_kg) : 0),
      freeDelivery: freeDelivery !== undefined ? freeDelivery : false,
      is_available: is_available !== undefined ? Boolean(is_available) : true,
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private (Admin)
router.put('/:id', protectAdmin, async (req, res) => {
  try {
    clearCache();
    const {
      title, description, pricePerKg, daysLeftForPrice, images, category, variants,
      inStock, stockQuantity, freeDelivery, sku, weightKg, compareAtPrice, slug: customSlug,
      metaTitle, metaDescription, meta_title, meta_description, stock_kg, price_validity_days,
      is_available
    } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Keep the existing public URL unless the admin explicitly sends a different slug.
    if (customSlug !== undefined && String(customSlug).trim() !== '') {
      const requestedSlug = generateSlug(customSlug);
      if (requestedSlug && requestedSlug !== product.slug) {
        product.slug = await uniqueProductSlug(requestedSlug, product._id);
      }
    }

    product.name = title || product.name;
    product.title = title || product.title;
    product.description = description !== undefined ? description : product.description;
    if (metaTitle !== undefined || meta_title !== undefined) product.meta_title = metaTitle !== undefined ? metaTitle : meta_title;
    if (metaDescription !== undefined || meta_description !== undefined) product.meta_description = metaDescription !== undefined ? metaDescription : meta_description;
    if (sku !== undefined) product.sku = sku;
    if (weightKg !== undefined) product.weight_kg = Number(weightKg) || 1;
    if (compareAtPrice !== undefined) product.compare_at_price = compareAtPrice !== '' ? Number(compareAtPrice) : undefined;
    const previousPrice = product.price_per_kg;
    product.price_per_kg = pricePerKg !== undefined ? pricePerKg : product.price_per_kg;
    const nextValidity = price_validity_days !== undefined ? price_validity_days : daysLeftForPrice;
    if (nextValidity !== undefined && Number(nextValidity) !== Number(product.price_validity_days)) {
      product.price_validity_days = nextValidity === '' || nextValidity === null ? undefined : Number(nextValidity);
      product.price_updated_at = Date.now();
    } else if (pricePerKg !== undefined && Number(pricePerKg) !== Number(previousPrice)) {
      product.price_updated_at = Date.now();
    }
    product.images = images || product.images;
    if (category) {
      product.category = await assertActiveCategory(category, { allowInactiveName: product.category });
    }
    product.variants = variants || product.variants;
    product.inStock = inStock !== undefined ? inStock : product.inStock;
    if (stockQuantity !== undefined) product.stock_kg = Number(stockQuantity);
    else if (stock_kg !== undefined) product.stock_kg = Number(stock_kg);
    product.freeDelivery = freeDelivery !== undefined ? freeDelivery : product.freeDelivery;
    if (is_available !== undefined) product.is_available = Boolean(is_available);

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private (Admin)
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    clearCache();
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    await Product.deleteOne({ _id: req.params.id });
    res.json({ message: 'Product removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Seed sample products
// @route   POST /api/products/seed
// @access  Public
router.post('/seed', protectAdmin, async (req, res) => {
  try {
    const count = await Product.countDocuments();
    if (count > 0) {
      return res.status(400).json({ message: 'Database is already seeded' });
    }

    const sampleProducts = [
      {
        title: "Premium Haribhanga & Amropali Combo (5 Kg)",
        slug: "haribhanga-amropali-combo-5kg",
        description: "Harvested fresh from Rajshahi. Combination of sweet, fiberless Haribhanga and juicy, fragrant Amropali mangoes.",
        pricePerKg: 750,
        daysLeftForPrice: 5,
        images: ["https://images.unsplash.com/photo-1553279768-865429fa0078?w=500"],
        category: "Combo Package",
        inStock: true,
        freeDelivery: true,
        variants: [
          { label: "5 Kg Package", price: 750 },
          { label: "10 Kg Package", price: 1450 }
        ]
      },
      {
        title: "Rajshahi Fazli Mango Premium (10 Kg)",
        slug: "rajshahi-fazli-10kg",
        description: "Huge-sized, sweet Fazli mangoes straight from the tree. Safe and naturally ripened.",
        pricePerKg: 1250,
        daysLeftForPrice: 2,
        images: ["https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?w=500"],
        category: "Mango (আম)",
        inStock: true,
        freeDelivery: false,
        variants: [
          { label: "10 Kg Package", price: 1250 },
          { label: "20 Kg Package", price: 2400 }
        ]
      },
      {
        title: "Premium Medjool Dates (1 Kg Box)",
        slug: "medjool-dates-1kg",
        description: "Rich, soft, and extra-sweet imported Medjool dates. Great for daily energy.",
        pricePerKg: 850,
        daysLeftForPrice: 10,
        images: ["https://images.unsplash.com/photo-1569870499742-763d0974da37?w=500"],
        category: "Dates (খেজুর)",
        inStock: true,
        freeDelivery: false,
        variants: [
          { label: "1 Kg Box", price: 850 },
          { label: "2 Kg Package", price: 1650 }
        ]
      },
      {
        title: "Homemade Sweet & Sour Mango Pickle",
        slug: "mango-pickle-400g",
        description: "Prepared in mustard oil with aromatic spices. No preservatives added. Net weight: 400g.",
        pricePerKg: 280,
        daysLeftForPrice: 3,
        images: ["https://images.unsplash.com/photo-1589135233689-d91d9cc7d8ff?w=500"],
        category: "Pickle (আচার)",
        inStock: true,
        freeDelivery: false,
        variants: [
          { label: "400g Jar", price: 280 },
          { label: "1 Kg Premium Jar", price: 650 }
        ]
      },
      {
        title: "Premium Khurma Dates (1 Kg)",
        slug: "khurma-dates-1kg",
        description: "High quality Khurma dates, rich in iron and nutrients. Handpacked under strict hygiene standards.",
        pricePerKg: 450,
        daysLeftForPrice: 7,
        images: ["https://images.unsplash.com/photo-1569870499742-763d0974da37?w=500"],
        category: "Dates (খেজুর)",
        inStock: true,
        freeDelivery: false,
        variants: [
          { label: "1 Kg Package", price: 450 },
          { label: "2 Kg Package", price: 880 }
        ]
      },
      {
        title: "Himsagar Mango Rajshahi (5 Kg)",
        slug: "himsagar-mango-5kg",
        description: "The king of mangoes - Himsagar. Known for its pleasant aroma, sweet taste, and fiberless pulp.",
        pricePerKg: 650,
        daysLeftForPrice: 15,
        images: ["https://images.unsplash.com/photo-1553279768-865429fa0078?w=500"],
        category: "Mango (আম)",
        inStock: true,
        freeDelivery: false,
        variants: [
          { label: "5 Kg Package", price: 650 },
          { label: "10 Kg Package", price: 1250 }
        ]
      }
    ];

    const seeded = await Product.insertMany(sampleProducts);
    res.status(201).json(seeded);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
