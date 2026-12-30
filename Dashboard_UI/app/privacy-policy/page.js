import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Privacy Policy',
  description: 'Learn how Amaira Fruits collects, uses, and protects your personal information when you order fresh orchard fruits in Bangladesh.',
  path: '/privacy-policy',
});

export default function PrivacyPolicyPage() {
  return (
    <section className="section-padding">
      <div className="container" style={{ maxWidth: '850px' }}>
        <h1 style={{ marginBottom: '0.5rem', color: 'var(--primary)' }}>Privacy Policy</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.9rem' }}>
          Last updated: June 2026
        </p>

        <div className="card" style={{ padding: '2rem', lineHeight: '1.8' }}>
          <h3>1. Information We Collect</h3>
          <p>
            When you place an order or contact Amaira Fruits, we collect only the information necessary to deliver your fresh fruits safely: your name, Bangladesh mobile number, delivery address, district, and order details. If you pay via bKash or Nagad, we also store the sender number and Transaction ID to verify your payment.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>2. How We Use Your Information</h3>
          <ul style={{ paddingLeft: '1.25rem' }}>
            <li>To confirm, pack, and deliver your fruit orders via our delivery team or courier partners (such as Steadfast or Pathao).</li>
            <li>To contact you via phone, SMS, or WhatsApp regarding delivery updates or order verification.</li>
            <li>To improve our store experience and provide customer support.</li>
          </ul>

          <h3 style={{ marginTop: '1.5rem' }}>3. Data Sharing &amp; Security</h3>
          <p>
            We never sell or rent your personal data to third parties. We only share your delivery name, phone number, and address with our trusted courier partners solely for the purpose of delivering your order.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>4. Cookies &amp; Analytics</h3>
          <p>
            We use cookies and analytics tools (including Google Tag Manager and Meta Pixel) to keep your shopping cart active, measure store performance, and show relevant seasonal fruit offers.
          </p>

          <h3 style={{ marginTop: '1.5rem' }}>5. Contact Us</h3>
          <p>
            If you have any questions about this Privacy Policy or wish to request deletion of your data, please contact us at{' '}
            <a href="mailto:sales@amairafruits.com" style={{ color: 'var(--primary)', fontWeight: '600' }}>sales@amairafruits.com</a>{' '}
            or call <strong>+880 1740-414134</strong>.
          </p>
        </div>
      </div>
    </section>
  );
}
