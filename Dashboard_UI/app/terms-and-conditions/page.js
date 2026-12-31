import { pageMetadata } from '@/lib/metadata';
import StoreAddressText from '@/components/StoreAddressText';

export const metadata = pageMetadata({
  title: 'Terms & Conditions',
  description: 'Terms and conditions for ordering fresh seasonal fruits from Amaira Fruits in Bangladesh.',
  path: '/terms-and-conditions',
});

export default function TermsAndConditionsPage() {
  return (
    <section className="section-padding">
      <div className="container" style={{ maxWidth: '850px' }}>
        <h1 style={{ marginBottom: '0.5rem', color: 'var(--primary)' }}>Terms &amp; Conditions</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.9rem' }}>
          Last updated: June 2026
        </p>

        <div className="card" style={{ padding: '2rem', lineHeight: '1.8' }}>
          <h3>1. General</h3>
          <p>
            By accessing or placing an order on <strong>amairafruits.com</strong>, you agree to these Terms &amp; Conditions. Amaira Fruits reserves the right to update these terms as needed.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>2. Product Availability &amp; Pricing</h3>
          <p>
            Fresh seasonal fruits depend on orchard harvests and weather conditions. Prices and availability may change without prior notice. If an ordered variety becomes unavailable after you order, we will contact you immediately to offer an alternative or a full refund.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>3. Delivery Zones &amp; Timelines</h3>
          <ul style={{ paddingLeft: '1.25rem' }}>
            <li><strong>Inside Dhaka:</strong> Standard delivery charge ৳80 (usually delivered within 24–48 hours after harvest dispatch).</li>
            <li><strong>Outside Dhaka:</strong> Standard delivery charge ৳150 (usually delivered within 2–4 working days via courier).</li>
            <li>Delivery timelines may vary slightly during peak Eid/seasonal rushes or adverse weather.</li>
          </ul>

          <h3 style={{ marginTop: '1.5rem' }}>4. Payments</h3>
          <p>
            We accept Cash on Delivery (COD), bKash (Send Money), and Nagad (Send Money). For large or outside-Dhaka perishable orders, we may request a partial advance payment to confirm dispatch.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>5. Contact</h3>
          <p>
            For any questions regarding these terms, reach us at{' '}
            <a href="mailto:sales@amairafruits.com" style={{ color: 'var(--primary)', fontWeight: '600' }}>sales@amairafruits.com</a>{' '}
            or <strong>+880 1740-414134</strong> (<StoreAddressText />).
          </p>
        </div>
      </div>
    </section>
  );
}
