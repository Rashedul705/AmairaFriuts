const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

// Simple in-memory cache
const cache = {
  data: {},
  timestamp: {}
};
const CACHE_DURATION = 60 * 1000; // 60 seconds

const clearCache = () => {
  cache.data = {};
  cache.timestamp = {};
};

// Helper to generate slug from title
const generateSlug = (title) => {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove non-word characters
    .replace(/[\s_-]+/g, '-') // Replace spaces/underscores with dashes
    .replace(/^-+|-+$/g, ''); // Trim dashes
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const cacheKey = `products_${category || 'all'}`;
    
    if (cache.data[cacheKey] && (Date.now() - cache.timestamp[cacheKey]) < CACHE_DURATION) {
      return res.json(cache.data[cacheKey]);
    }

    let query = {};
    if (category && category !== 'All Products') {
      // Direct comparison or regex comparison for flexibility
      query.category = { $regex: new RegExp(`^${category}$`, 'i') };
    }
    const products = await Product.find(query).sort({ created_at: -1 });
    
    cache.data[cacheKey] = products;
    cache.timestamp[cacheKey] = Date.now();
    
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
    
    if (cache.data[cacheKey] && (Date.now() - cache.timestamp[cacheKey]) < CACHE_DURATION) {
      return res.json(cache.data[cacheKey]);
    }

    const product = await Product.findOne({ slug });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    cache.data[cacheKey] = product;
    cache.timestamp[cacheKey] = Date.now();
    
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Create a product
// @route   POST /api/products
// @access  Private (Admin)
router.post('/', protect, async (req, res) => {
  try {
    clearCache();
    const {
      title, description, pricePerKg, daysLeftForPrice, images, category, variants,
      inStock, stockQuantity, freeDelivery, sku, weightKg, compareAtPrice, slug: customSlug,
      metaTitle, metaDescription
    } = req.body;

    if (!title || !pricePerKg || !category) {
      return res.status(400).json({ message: 'Please provide title, pricePerKg, and category' });
    }

    let slug = customSlug ? generateSlug(customSlug) : generateSlug(title);
    const existing = await Product.findOne({ slug });
    if (existing) {
      slug = `${slug}-${Math.floor(Math.random() * 10000)}`;
    }

    const product = new Product({
      name: title,
      title,
      slug,
      description,
      meta_title: metaTitle || '',
      meta_description: metaDescription || '',
      sku: sku || '',
      weight_kg: weightKg !== undefined ? Number(weightKg) : 1,
      compare_at_price: compareAtPrice !== undefined && compareAtPrice !== '' ? Number(compareAtPrice) : undefined,
      price_per_kg: pricePerKg,
      price_validity_days: daysLeftForPrice,
      price_updated_at: Date.now(),
      images: images || [],
      category,
      variants: variants || [],
      inStock: inStock !== undefined ? inStock : true,
      stock_kg: stockQuantity !== undefined ? Number(stockQuantity) : 0,
      freeDelivery: freeDelivery !== undefined ? freeDelivery : false,
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private (Admin)
router.put('/:id', protect, async (req, res) => {
  try {
    clearCache();
    const {
      title, description, pricePerKg, daysLeftForPrice, images, category, variants,
      inStock, stockQuantity, freeDelivery, sku, weightKg, compareAtPrice, slug: customSlug,
      metaTitle, metaDescription
    } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (customSlug && customSlug.trim() !== product.slug) {
      let newSlug = generateSlug(customSlug);
      const existing = await Product.findOne({ slug: newSlug });
      product.slug = (existing && existing._id.toString() !== product._id.toString())
        ? `${newSlug}-${Math.floor(Math.random() * 10000)}`
        : newSlug;
    } else if (title && title !== product.title) {
      let newSlug = generateSlug(title);
      const existing = await Product.findOne({ slug: newSlug });
      if (existing && existing._id.toString() !== product._id.toString()) {
        product.slug = `${newSlug}-${Math.floor(Math.random() * 10000)}`;
      } else {
        product.slug = newSlug;
      }
    }

    product.name = title || product.name;
    product.title = title || product.title;
    product.description = description !== undefined ? description : product.description;
    if (metaTitle !== undefined) product.meta_title = metaTitle;
    if (metaDescription !== undefined) product.meta_description = metaDescription;
    if (sku !== undefined) product.sku = sku;
    if (weightKg !== undefined) product.weight_kg = Number(weightKg) || 1;
    if (compareAtPrice !== undefined) product.compare_at_price = compareAtPrice !== '' ? Number(compareAtPrice) : undefined;
    product.price_per_kg = pricePerKg !== undefined ? pricePerKg : product.price_per_kg;
    if (daysLeftForPrice !== undefined && daysLeftForPrice !== product.daysLeftForPrice) {
      product.price_validity_days = daysLeftForPrice;
      product.price_updated_at = Date.now();
    }
    product.images = images || product.images;
    product.category = category || product.category;
    product.variants = variants || product.variants;
    product.inStock = inStock !== undefined ? inStock : product.inStock;
    product.stock_kg = stockQuantity !== undefined ? Number(stockQuantity) : product.stock_kg;
    product.freeDelivery = freeDelivery !== undefined ? freeDelivery : product.freeDelivery;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private (Admin)
router.delete('/:id', protect, async (req, res) => {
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
router.post('/seed', async (req, res) => {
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
