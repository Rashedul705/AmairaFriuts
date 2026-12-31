'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DEFAULT_STORE_INFO, normalizeStoreInfo } from '@/lib/orderDisplay';
import { fetchStoreSettings } from '@/lib/store';

export default function Footer() {
  const pathname = usePathname();
  const currentYear = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', year: 'numeric' }).format(new Date());
  const [categories, setCategories] = useState([]);
  const [storeAddress, setStoreAddress] = useState(DEFAULT_STORE_INFO.address);

  useEffect(() => {
    fetchStoreSettings().then((settings) => {
      setStoreAddress(normalizeStoreInfo(settings.store).address);
    });
    fetch('/api/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) {
          setCategories(data.filter((category) => category.productCount == null || category.productCount > 0));
        }
      })
      .catch(() => {});
  }, []);

  if (pathname && pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ marginBottom: '1rem' }}>
              <img src="/logo.png" alt="Amaira Fruits" style={{ height: '40px', width: 'auto' }} />
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: '1.6', maxWidth: '350px' }}>
              Amaira Fruits (AF) is an Agritech Premium Fruit chain bringing fresh, safe, and handpicked quality fruits from the best orchards directly to your doorstep.
            </p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li><a href="/">Home</a></li>
              <li><a href="/shop">Fruits Shop</a></li>
              {categories.map((category) => (
                <li key={category.slug || category.name}>
                  <a href={`/shop?category=${encodeURIComponent(category.slug || category.name)}`}>{category.name}</a>
                </li>
              ))}
              <li><a href="/gift">Corporate Gifts</a></li>
              <li><a href="/about">About Us</a></li>
              <li><a href="/track">Track Order</a></li>
            </ul>
          </div>
          <div>
            <h4>Policies &amp; Trust</h4>
            <ul className="footer-links">
              <li><a href="/privacy-policy">Privacy Policy</a></li>
              <li><a href="/refund-policy">Refund &amp; Replacement Policy</a></li>
              <li><a href="/terms-and-conditions">Terms &amp; Conditions</a></li>
            </ul>
          </div>
          <div>
            <h4>Contact Info</h4>
            <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>📞 Phone: <a href="tel:+8801740414134" style={{ color: 'inherit' }}>+880 1740-414134</a></p>
            <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>✉️ Email: <a href="mailto:sales@amairafruits.com" style={{ color: 'inherit' }}>sales@amairafruits.com</a></p>
            <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>📍 Address: {storeAddress}</p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              <a href="https://www.facebook.com/amairafruits" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--primary)', textDecoration: 'underline' }}>
                Facebook Page
              </a>
              <a href="https://m.me/amairafruits" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--primary)', textDecoration: 'underline' }}>
                Messenger
              </a>
              <a href="https://wa.me/8801740414134" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', fontWeight: '600', color: '#25D366', textDecoration: 'underline' }}>
                WhatsApp
              </a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; {currentYear} Amaira Fruits. All rights reserved. Made for premium quality fruit delivery.</p>
        </div>
      </div>
    </footer>
  );
}
