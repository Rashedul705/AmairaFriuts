import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Refund & Replacement Policy',
  description: 'Read Amaira Fruits perishable fruit replacement, damaged delivery, and refund policy for Dhaka and nationwide Bangladesh deliveries.',
  path: '/refund-policy',
});

export default function RefundPolicyPage() {
  return (
    <section className="section-padding">
      <div className="container" style={{ maxWidth: '850px' }}>
        <h1 style={{ marginBottom: '0.5rem', color: 'var(--primary)' }}>Refund &amp; Replacement Policy</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.9rem' }}>
          Freshness Guarantee for Perishable Fruit Deliveries in Bangladesh
        </p>

        <div className="card" style={{ padding: '2rem', lineHeight: '1.8' }}>
          <h3>1. Perishable Goods Freshness Guarantee</h3>
          <p>
            At Amaira Fruits, every crate of mangoes and seasonal fruits is hand-sorted and inspected before dispatch. Because fresh fruits are perishable agricultural products, we inspect deliveries carefully and offer a fair replacement or refund if your order arrives damaged or spoiled.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>2. When You Are Eligible for a Replacement or Refund</h3>
          <ul style={{ paddingLeft: '1.25rem' }}>
            <li><strong>Damaged or Crushed Fruits:</strong> If more than 10% of the crate arrives crushed, bruised, or rotten during transit.</li>
            <li><strong>Wrong Item or Weight Shortage:</strong> If you received the wrong fruit variety or a significantly lower weight than ordered.</li>
            <li><strong>Missed Delivery:</strong> If an advance-paid order cannot be delivered due to courier loss or our error.</li>
          </ul>

          <h3 style={{ marginTop: '1.5rem' }}>3. How to Claim (Within 24 Hours)</h3>
          <p>
            Please inspect your fruits upon delivery. To request a replacement or refund, contact us within <strong>24 hours of receiving your parcel</strong> with:
          </p>
          <ul style={{ paddingLeft: '1.25rem' }}>
            <li>Your Order ID (e.g. <code>AM-XXXXX</code>).</li>
            <li>Clear photos or a short unboxing video showing the damaged fruits.</li>
          </ul>
          <p>
            Send your claim via WhatsApp at <strong>+880 1740-414134</strong> or email{' '}
            <a href="mailto:sales@amairafruits.com" style={{ color: 'var(--primary)', fontWeight: '600' }}>sales@amairafruits.com</a>.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>4. Refund Timeline</h3>
          <p>
            Approved replacements are dispatched with the next harvest batch. Approved refunds for bKash, Nagad, or advance payments are processed within <strong>3–5 working days</strong> to the same mobile wallet number.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>5. Order Cancellation</h3>
          <p>
            You may cancel your order before it is packed and handed over to the courier by calling us at <strong>+880 1740-414134</strong>. Once fresh fruits are dispatched, cancellations cannot be accepted due to their perishable nature.
          </p>
        </div>
      </div>
    </section>
  );
}
