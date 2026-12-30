import ShopClient from '@/components/ShopClient';

export const revalidate = 60;

export const metadata = {
  title: 'Fruits Shop — Fresh Mangoes, Dates & Seasonal Harvest',
  description: 'Order chemical-free Rajshahi & Chapainawabganj mangoes, dates, pickles, and fruit combos with fast delivery across Dhaka and Bangladesh.',
  alternates: {
    canonical: 'https://amairafruits.com/shop',
  },
};

async function getProducts() {
  try {
    const apiUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
    const res = await fetch(`${apiUrl}/api/products`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('Failed to SSR fetch products:', err.message);
    return [];
  }
}

export default async function ShopPage() {
  const products = await getProducts();
  return <ShopClient initialProducts={products} />;
}
