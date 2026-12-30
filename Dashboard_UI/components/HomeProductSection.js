'use client';

import { useState, useEffect, useMemo } from 'react';
import ProductCard from '@/components/ProductCard';
import { categoriesWithProducts } from '@/lib/store';

const FALLBACK_CATEGORIES = [
  { name: 'Combo Package', name_bn: 'কম্বো প্যাকেজ', emoji: '🧺' },
  { name: 'Mango (আম)', name_bn: 'আম', emoji: '🥭' },
  { name: 'Dates (খেজুর)', name_bn: 'খেজুর', emoji: '🌴' },
  { name: 'Pickle (আচার)', name_bn: 'আচার', emoji: '🫙' },
  { name: 'Fresh Fruits', name_bn: 'তাজা ফল', emoji: '🍇' },
];

export default function HomeProductSection({ initialProducts, initialCategories = [] }) {
  const sortProducts = (prods) => {
    return [...prods].sort((a, b) => {
      const stockA = !!a.inStock;
      const stockB = !!b.inStock;
      if (stockA !== stockB) return stockA ? -1 : 1;
      const tA = new Date(a.created_at || a.createdAt || 0).getTime() || 0;
      const tB = new Date(b.created_at || b.createdAt || 0).getTime() || 0;
      return tB - tA;
    });
  };

  const [products, setProducts] = useState(sortProducts(initialProducts || []));
  const [categories, setCategories] = useState(initialCategories);
  const [filteredProducts, setFilteredProducts] = useState(sortProducts(initialProducts || []));
  const [activeCategory, setActiveCategory] = useState('All Products');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (categories.length > 0) return;
    fetch('/api/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setCategories(data);
      })
      .catch(() => {});
  }, [categories.length]);

  const categoryTabs = useMemo(() => {
    const source = categories.length > 0 ? categories : FALLBACK_CATEGORIES;
    return [{ name: 'All Products', name_bn: 'সকল পণ্য', emoji: '🍇' }, ...categoriesWithProducts(source, products)];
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

    setFilteredProducts(sortProducts(filtered));
  }, [products, activeCategory, searchQuery]);

  const handleCategoryClick = (category) => {
    setActiveCategory(category);
  };

  const handleCategoryShortcutClick = (category) => {
    setActiveCategory(category);
    const el = document.getElementById('shop');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <div className="container" style={{ position: 'relative', zIndex: 10 }}>
        <div className="floating-categories-box">
          <div className="category-shortcut-grid">
            {categoryTabs.map((category) => (
              <div
                key={category.name}
                className="category-shortcut-card"
                onClick={() => handleCategoryShortcutClick(category.name)}
              >
                <span className="category-shortcut-emoji">{category.emoji || '🍇'}</span>
                <span className="category-shortcut-title">{category.name === 'All Products' ? 'All Products' : (category.name.split(' (')[0] || category.name)}</span>
                <span className="category-shortcut-sub">{category.name_bn || category.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section id="shop" className="section-padding" style={{ paddingTop: '7rem' }}>
        <div className="container">
          <div className="text-center" style={{ marginBottom: '2.5rem' }}>
            <span style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Shop the harvest</span>
            <h2 style={{ fontSize: '2.5rem', marginTop: '0.5rem', marginBottom: '0.75rem' }}>Our Fruit Collection</h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto' }}>
              Hand-picked from our registered gardens. Delivery charges depend on your district, and selected products include free delivery.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem' }}>
              <div style={{ height: '3px', width: '4rem', backgroundColor: 'var(--accent)', borderRadius: '2px' }}></div>
            </div>
          </div>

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
                  style={{
                    position: 'absolute',
                    right: '1.25rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    padding: '0.2rem'
                  }}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="category-container" style={{ marginBottom: '2.5rem' }}>
            {categoryTabs.map((category) => (
              <button
                key={category.name}
                className={`category-tab ${activeCategory === category.name ? 'active' : ''}`}
                onClick={() => handleCategoryClick(category.name)}
              >
                {category.name}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', border: '1px dashed var(--border-color)', borderRadius: '1rem' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>No products found matching your criteria.</p>
              <button className="btn btn-primary" onClick={() => { handleCategoryClick('All Products'); setSearchQuery(''); }}>
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="products-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
