import { notFound } from 'next/navigation';
import ProductDetailsClient from '@/components/ProductDetailsClient';

export const dynamic = 'force-dynamic';

async function getProduct(slug) {
  try {
    const apiUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
    const res = await fetch(`${apiUrl}/api/products/${slug}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    notFound();
  }

  return <ProductDetailsClient initialProduct={product} />;
}
