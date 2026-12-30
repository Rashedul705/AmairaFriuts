import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'About Us',
  description: 'Learn about Amaira Fruits — bringing chemical-free, orchard-fresh mangoes and seasonal fruits directly from North Bengal to your doorstep.',
  path: '/about',
});

export default function About() {
  return (
    <section className="section-padding">
      <div className="container" style={{ maxWidth: '800px' }}>
        <h1 className="text-center" style={{ marginBottom: '2rem' }}>About Amaira Fruits</h1>
        <p style={{ fontSize: '1.1rem', lineHeight: '1.8', marginBottom: '1.5rem' }}>
          Welcome to <strong>Amaira Fruits</strong>, your trusted source for safe, fresh, and premium quality fruits. We are dedicated to providing you the very best of each seasonal harvest, with a focus on chemical-free ripening, direct farmer sourcing, and hygienic packaging.
        </p>
        <p style={{ fontSize: '1.1rem', lineHeight: '1.8', marginBottom: '1.5rem' }}>
          Founded in 2026, Amaira Fruits began with a simple mission in North Bengal: to connect families directly with trusted local orchards. Through careful orchard quality testing and hand-sorting, we bring the finest mangoes, dates, pickles, and curated gift boxes directly to your doorstep across Dhaka and Bangladesh.
        </p>
        <h2 style={{ marginTop: '3rem', marginBottom: '1rem' }}>Our Core Values</h2>
        <ul style={{ fontSize: '1.05rem', lineHeight: '1.8', paddingLeft: '1.5rem', marginBottom: '2rem' }}>
          <li><strong>Quality Sourcing:</strong> Handpicked at the peak of maturity from partner orchards.</li>
          <li><strong>Hygienic Handling:</strong> Cleaned, sorted, and packed using food-grade materials.</li>
          <li><strong>Customer Trust:</strong> Transparent pricing, Cash on Delivery, and a 24-hour freshness replacement guarantee.</li>
        </ul>
      </div>
    </section>
  );
}
