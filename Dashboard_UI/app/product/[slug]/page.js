import ProductDetailsClient from '@/components/ProductDetailsClient';

export const revalidate = 60;

async function getProduct(slug) {
  try {
    const apiUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
    const res = await fetch(`${apiUrl}/api/products/${slug}`, { next: { revalidate: 60 } });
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
    return (
      <div className="container" style={{ textAlign: 'center', padding: '10rem 0' }}>
        <h2 style={{ color: 'red', marginBottom: '1.5rem' }}>Product not found</h2>
        <a href="/" className="btn btn-primary">Return Home</a>
      </div>
    );
  }

  return <ProductDetailsClient initialProduct={product} />;
}
