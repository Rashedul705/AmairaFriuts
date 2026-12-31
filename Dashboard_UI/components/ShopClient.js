'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import { categoriesWithProducts } from '@/lib/store';

export default function ShopClient({ initialProducts = [], initialCategories = [] }) {
  const [products] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [filteredProducts, setFilteredProducts] = useState(initialProducts);
  const searchParams = useSearchParams();
  const requestedCategory = searchParams.get('category') || 'All Products';
  const matchedCategory = initialCategories.find((category) => {
    const query = requestedCategory.trim().toLowerCase();
    return String(category.slug || '').toLowerCase() === query || String(category.name || '').toLowerCase() === query;
  });
  const [activeCategory, setActiveCategory] = useState(matchedCategory?.name || (requestedCategory === 'All Products' ? 'All Products' : requestedCategory));
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const applyCategoryQuery = (list) => {
      const query = (searchParams.get('category') || '').trim().toLowerCase();
      if (!query) return;
      const match = list.find((category) => String(category.slug || '').toLowerCase() === query || String(category.name || '').toLowerCase() === query);
      if (match?.name) setActiveCategory(match.name);
    };

    if (categories.length > 0) {
      applyCategoryQuery(categories);
      return;
    }
    fetch('/api/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCategories(data);
          applyCategoryQuery(data);
        }
      })
      .catch(() => {});
  }, [categories, searchParams]);

  const categoryTabs = useMemo(() => {
    const names = categoriesWithProducts(categories, products).map((c) => c.name).filter(Boolean);
    return ['All Products', ...names];
  }, [categories, products]);

  useEffect(() => {
    let filtered = [...products];

    if (activeCategory !== 'All Products') {
      filtered = filtered.filter((p) => (p.category || '').toLowerCase() === activeCategory.toLowerCase());
    }

    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((p) =>
        (p.title || '').toLowerCase().includes(query) ||
        (p.description && p.description.toLowerCase().includes(query)) ||
        (p.category && p.category.toLowerCase().includes(query))
      );
    }

    filtered.sort((a, b) => {
      const stockA = !!a.inStock;
      const stockB = !!b.inStock;
      if (stockA !== stockB) return stockA ? -1 : 1;
      const tA = new Date(a.created_at || a.createdAt || 0).getTime() || 0;
      const tB = new Date(b.created_at || b.createdAt || 0).getTime() || 0;
      return tB - tA;
    });

    setFilteredProducts(filtered);
  }, [products, activeCategory, searchQuery]);

  return (
    <section className="section-padding" style={{ minHeight: '80vh' }}>
      <div className="container">
        <h1 className="text-center" style={{ marginBottom: '0.5rem' }}>Fresh Fruit Collection</h1>
        <p className="text-center" style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Explore our range of chemical-free, handpicked fruits and seasonal packages.
        </p>

        <div className="search-container">
          <div className="search-input-wrapper">
            <span className="search-icon-inside">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search fresh fruits..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="search-clear-btn"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="category-pills">
          {categoryTabs.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`pill ${activeCategory === category ? 'active' : ''}`}
            >
              {category}
            </button>
          ))}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center" style={{ padding: '4rem 0', color: 'var(--text-muted)' }}>
            <p>No products found matching your selection.</p>
          </div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((product) => (
              <ProductCard key={product._id || product.slug} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
