'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DEFAULT_STORE_INFO, normalizeStoreInfo } from '@/lib/orderDisplay';
import { fetchStoreSettings } from '@/lib/store';

export default function Contact() {
  const [loading, setLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedData, setSubmittedData] = useState({ name: '', message: '' });
  const [storeInfo, setStoreInfo] = useState(DEFAULT_STORE_INFO);

  useEffect(() => {
    fetchStoreSettings().then((settings) => setStoreInfo(normalizeStoreInfo(settings.store)));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target);
    const data = {
      name: formData.get('name'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      message: formData.get('message')
    };

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setSubmittedData({ name: data.name, message: data.message });
        setIsSubmitted(true);
        e.target.reset();
      } else {
        alert("Failed to send message. Please try again.");
      }
    } catch (error) {
      console.error(error);
      alert("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section-padding">
      <div className="container" style={{ maxWidth: '800px' }}>
        <h1 className="text-center" style={{ marginBottom: '1rem' }}>Contact Us</h1>
        <p className="text-center" style={{ color: 'var(--text-muted)', marginBottom: '3rem' }}>
          Have a question about our fruits or deliveries? Get in touch with our team!
        </p>

        <div className="grid grid-2" style={{ gap: '3rem' }}>
          {/* Info */}
          <div>
            <h3 style={{ marginBottom: '1.5rem' }}>Office Address</h3>
            <p style={{ marginBottom: '1.5rem' }}>
              <strong>{storeInfo.name}</strong><br />
              {storeInfo.address}
            </p>
            <h3 style={{ marginBottom: '1rem' }}>Direct Support</h3>
            <p style={{ marginBottom: '0.5rem' }}>📞 Phone: <strong>+880 1740-414134</strong></p>
            <p style={{ marginBottom: '0.5rem' }}>✉️ Email: <strong>sales@amairafruits.com</strong></p>
            <p style={{ marginBottom: '1.5rem' }}>💬 WhatsApp: <strong>+880 1740-414134</strong></p>
          </div>

          {/* Form */}
          <div className="card" style={{ padding: '2rem' }}>
            {isSubmitted ? (
              <div style={{ textAlign: 'center' }}>
                <svg
                  style={{ width: '4rem', height: '4rem', color: '#2D5016', margin: '0 auto 1rem' }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <h3 style={{ color: '#2D5016', marginBottom: '0.5rem', fontSize: '1.5rem' }}>
                  Thank you, {submittedData.name}! We've received your message.
                </h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
                  Our team will get back to you within 24 hours. We appreciate your patience.
                </p>

                <div style={{ textAlign: 'left', backgroundColor: '#f9f9f9', padding: '1rem', borderRadius: '8px', marginBottom: '2rem', border: '1px solid #eee' }}>
                  <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 'bold' }}>Your Message</span>
                  <p style={{ margin: 0, fontStyle: 'italic', color: '#333' }}>"{submittedData.message}"</p>
                </div>

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginBottom: '2rem' }}>
                  <a
                    href="tel:+8801740414134"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                    style={{ flex: 1, padding: '0.75rem', backgroundColor: 'transparent', border: '1px solid #2D5016', color: '#2D5016' }}
                  >
                    Call Us &rarr;
                  </a>
                  <a
                    href="https://wa.me/8801740414134"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                    style={{ flex: 1, padding: '0.75rem', backgroundColor: '#25D366', borderColor: '#25D366', color: '#fff' }}
                  >
                    WhatsApp &rarr;
                  </a>
                </div>

                <Link href="/" className="btn" style={{ width: '100%', backgroundColor: '#2D5016', borderColor: '#2D5016', color: '#fff' }}>
                  Back to Home
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Your Name <span style={{ color: 'var(--primary)', marginLeft: '2px' }}>*</span></label>
                  <input type="text" name="name" className="form-control" placeholder="e.g. Rahat Rahman" required />
                </div>
                <div className="form-group">
                  <label>Phone Number <span style={{ color: 'var(--primary)', marginLeft: '2px' }}>*</span></label>
                  <input type="tel" name="phone" className="form-control" placeholder="e.g. +880 1740-414134" required />
                </div>
                <div className="form-group">
                  <label>Email Address (Optional)</label>
                  <input type="email" name="email" className="form-control" placeholder="e.g. name@email.com" />
                </div>
                <div className="form-group">
                  <label>Your Message <span style={{ color: 'var(--primary)', marginLeft: '2px' }}>*</span></label>
                  <textarea name="message" className="form-control" rows="4" placeholder="How can we help you?" required></textarea>
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                  {loading ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
