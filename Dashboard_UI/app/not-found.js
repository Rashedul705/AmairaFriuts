import Link from 'next/link';

export const metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <section className="section-padding">
      <div className="container" style={{ maxWidth: '640px', textAlign: 'center' }}>
        <h1 style={{ color: 'var(--primary)', marginBottom: '0.75rem' }}>Page not found</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          This page is not available. You can return home or browse the shop.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/" className="btn btn-outline">Home</Link>
          <Link href="/shop" className="btn btn-primary">Shop</Link>
        </div>
      </div>
    </section>
  );
}
