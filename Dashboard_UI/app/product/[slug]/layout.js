const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://amairafruits.com';
const API_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

async function getProduct(slug) {
  try {
    const res = await fetch(`${API_URL}/api/products/${slug}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return {
      title: 'Product Not Available',
      description: 'This product is not available on the Amaira Fruits storefront.',
    };
  }

  const firstVariant = product.variants && product.variants.length > 0 ? product.variants[0] : null;
  const price = firstVariant ? firstVariant.price : (product.pricePerKg || product.price_per_kg || product.basePrice || 0);
  const rawTitle = product.meta_title || `${product.title} — ৳${price}`;
  const title = String(rawTitle).replace(/\s*\|\s*Amaira Fruits\s*$/i, '');
  const description = product.meta_description || (product.description ? product.description.slice(0, 155) : `Order fresh ${product.title} online from Amaira Fruits with fast delivery across Bangladesh.`);
  const image = product.images && product.images.length > 0 ? product.images[0] : `${SITE_URL}/assets/hero-orchard.jpg`;
  const url = `${SITE_URL}/product/${product.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: product.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}

export default async function ProductLayout({ children, params }) {
  const { slug } = await params;
  const product = await getProduct(slug);

  let productJsonLd = null;
  if (product) {
    const firstVariant = product.variants && product.variants.length > 0 ? product.variants[0] : null;
    const price = firstVariant ? firstVariant.price : (product.pricePerKg || product.price_per_kg || product.basePrice || 0);
    productJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      image: product.images && product.images.length > 0 ? product.images : [`${SITE_URL}/assets/hero-orchard.jpg`],
      description: product.description || product.title,
      sku: product.sku || product.slug,
      brand: {
        '@type': 'Brand',
        name: 'Amaira Fruits',
      },
      offers: {
        '@type': 'Offer',
        url: `${SITE_URL}/product/${product.slug}`,
        priceCurrency: 'BDT',
        price: price,
        availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    };
  }

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
        />
      )}
      {children}
    </>
  );
}
