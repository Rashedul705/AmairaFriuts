const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://amairafruits.com';
const API_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

export default async function sitemap() {
  const staticRoutes = [
    '',
    '/shop',
    '/gift',
    '/about',
    '/contact',
    '/track',
    '/privacy-policy',
    '/refund-policy',
    '/terms-and-conditions',
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/shop' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : route === '/shop' ? 0.9 : 0.6,
  }));

  let productRoutes = [];
  try {
    const res = await fetch(`${API_URL}/api/products`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const products = await res.json();
      if (Array.isArray(products)) {
        productRoutes = products
          .filter((p) => p.slug && p.is_available !== false)
          .map((p) => ({
            url: `${SITE_URL}/product/${p.slug}`,
            lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
            changeFrequency: 'daily',
            priority: 0.85,
          }));
      }
    }
  } catch (err) {
    console.error('Sitemap product fetch failed:', err.message);
  }

  return [...staticRoutes, ...productRoutes];
}
