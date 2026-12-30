import { Suspense } from 'react';
import ShopClient from '@/components/ShopClient';
import { pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Fruits Shop — Fresh Mangoes, Dried Mango & Black Garlic',
  description: 'Order chemical-free Rajshahi and Chapainawabganj mangoes, dried mango, and black garlic with fast delivery across Dhaka and Bangladesh.',
  path: '/shop',
});

async function getJson(path) {
  try {
    const apiUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
    const res = await fetch(`${apiUrl}${path}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('Failed to SSR fetch', path, err.message);
    return [];
  }
}

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    getJson('/api/products'),
    getJson('/api/categories'),
  ]);
  return (
    <Suspense fallback={<div className="section-padding text-center">Loading shop...</div>}>
      <ShopClient initialProducts={products} initialCategories={categories} />
    </Suspense>
  );
}
