'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import Link from 'next/link';

const BKASH_NUMBER = process.env.NEXT_PUBLIC_BKASH_NUMBER || '01740-414134';
const NAGAD_NUMBER = process.env.NEXT_PUBLIC_NAGAD_NUMBER || '01740-414134';
const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

export default function PaymentPage() {
  const router = useRouter();
  const { cartItems, cartTotal, clearCart } = useCart();
  const [formData, setFormData] = useState(null);
  const [shippingFee, setShippingFee] = useState(80);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const savedData = localStorage.getItem('checkoutData');
    if (!savedData) {
      router.push('/checkout');
      return;
    }
    const parsedData = JSON.parse(savedData);
    setFormData(parsedData);
  }, [router]);

  useEffect(() => {
    if (formData && cartItems && cartItems.length > 0) {
      let fee = formData.district.toLowerCase() === 'dhaka' ? 80 : 150;
      const hasFreeDelivery = cartItems.some(item => item.freeDelivery);
      if (hasFreeDelivery) fee = 0;
      setShippingFee(fee);
    }
  }, [cartItems, formData]);

  if (!formData || !cartItems || cartItems.length === 0) {
    return (
      <div className="section-padding text-center">
        <p>Loading payment details...</p>
      </div>
    );
  }

  const discountAmount = formData.appliedCoupon?.discountAmount || 0;
  const finalTotal = cartTotal - discountAmount + shippingFee;

  const handlePlaceOrder = async () => {
    setError('');

    if (paymentMethod === 'bKash' || paymentMethod === 'Nagad') {
      const cleanedSender = senderNumber.replace(/[\s-]/g, '');
      if (!BD_PHONE_REGEX.test(cleanedSender)) {
        setError(`Please enter a valid 11-digit Bangladesh ${paymentMethod} sender number (e.g. 017XXXXXXXX).`);
        return;
      }
      if (!transactionId.trim() || transactionId.trim().length < 5) {
        setError(`Please enter the ${paymentMethod} Transaction ID (TrxID).`);
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const apiUrl = '';

      const orderItems = cartItems.map(item => ({
        productId: item._id,
        productTitle: item.title,
        variant: item.selectedVariant ? item.selectedVariant.label : item.category,
        quantity: item.quantity,
        price: item.selectedVariant ? item.selectedVariant.price : (item.pricePerKg || item.price_per_kg || item.basePrice)
      }));

      const res = await fetch(`${apiUrl}/api/orders`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          paymentMethod,
          paymentDetails: (paymentMethod === 'bKash' || paymentMethod === 'Nagad') ? {
            senderNumber: senderNumber.replace(/[\s-]/g, ''),
            transactionId: transactionId.trim()
          } : undefined,
          items: orderItems,
          abandonedCartId: localStorage.getItem('abandonedCartId') || undefined,
          couponCode: formData.appliedCoupon ? formData.appliedCoupon.code : undefined
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to place order');
      }

      clearCart();
      localStorage.removeItem('checkoutData');
      localStorage.removeItem('abandonedCartId');
      router.push(`/order-success?orderID=${data.order_number}`);
    } catch (err) {
      setError(err.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="section-padding">
      <div className="container">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem', gap: '1rem' }}>
          <h2 style={{ margin: 0 }}>Secure Checkout</h2>
          <span style={{ color: 'var(--text-muted)' }}>&gt; Step 2: Payment</span>
        </div>

        {error && (
          <div style={{ padding: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '0.5rem', marginBottom: '2rem' }}>
            {error}
          </div>
        )}

        <div className="cart-container">
          <div className="cart-items-list">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>Select Payment Method</h3>
              <Link href="/checkout" style={{ fontSize: '0.85rem', color: 'var(--primary)', textDecoration: 'underline' }}>
                Edit Shipping Info
              </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Cash on Delivery */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1.5rem',
                  border: paymentMethod === 'COD' ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  backgroundColor: paymentMethod === 'COD' ? 'var(--secondary)' : 'transparent',
                  cursor: 'pointer',
                  transition: 'var(--transition-fast)'
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === 'COD'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  style={{ width: '20px', height: '20px' }}
                />
                <div>
                  <strong style={{ display: 'block', fontSize: '1.1rem' }}>Cash on Delivery (COD)</strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Pay conveniently in cash when your fresh fruits arrive.</span>
                </div>
              </label>

              {/* bKash Send Money */}
              <div
                style={{
                  border: paymentMethod === 'bKash' ? '2px solid #e2136e' : '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  backgroundColor: paymentMethod === 'bKash' ? '#fdf2f6' : 'transparent',
                  transition: 'var(--transition-fast)',
                  overflow: 'hidden'
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.5rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="bKash"
                    checked={paymentMethod === 'bKash'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    style={{ width: '20px', height: '20px' }}
                  />
                  <div style={{ flex: 1 }}>
                    <strong style={{ display: 'block', fontSize: '1.1rem', color: '#e2136e' }}>bKash (Send Money)</strong>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Send ৳ {finalTotal} via bKash and enter your Transaction ID below.</span>
                  </div>
                  <div style={{ fontWeight: 'bold', color: '#e2136e', fontSize: '1.25rem' }}>bKash</div>
                </label>

                {paymentMethod === 'bKash' && (
                  <div style={{ padding: '0 1.5rem 1.5rem 1.5rem', borderTop: '1px solid #f5c6d8' }}>
                    <div style={{ backgroundColor: '#fff', padding: '1rem', borderRadius: '0.5rem', marginTop: '1rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600', color: '#e2136e' }}>How to pay with bKash:</p>
                      <ol style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: '1.6' }}>
                        <li>Open your bKash app or dial <strong>*247#</strong> and select <strong>Send Money</strong>.</li>
                        <li>Send <strong>৳ {finalTotal}</strong> to bKash Personal Number: <strong style={{ color: '#e2136e' }}>{BKASH_NUMBER}</strong></li>
                        <li>Enter your bKash number and the <strong>Transaction ID (TrxID)</strong> below.</li>
                      </ol>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.35rem' }}>Your bKash Number *</label>
                        <input
                          type="tel"
                          className="form-control"
                          placeholder="017XXXXXXXX"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.35rem' }}>bKash Transaction ID (TrxID) *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. 9G7H2K1L8M"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Nagad Send Money */}
              <div
                style={{
                  border: paymentMethod === 'Nagad' ? '2px solid #f15a24' : '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  backgroundColor: paymentMethod === 'Nagad' ? '#fff5f0' : 'transparent',
                  transition: 'var(--transition-fast)',
                  overflow: 'hidden'
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.5rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="Nagad"
                    checked={paymentMethod === 'Nagad'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    style={{ width: '20px', height: '20px' }}
                  />
                  <div style={{ flex: 1 }}>
                    <strong style={{ display: 'block', fontSize: '1.1rem', color: '#f15a24' }}>Nagad (Send Money)</strong>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Send ৳ {finalTotal} via Nagad and enter your Transaction ID below.</span>
                  </div>
                  <div style={{ fontWeight: 'bold', color: '#f15a24', fontSize: '1.25rem' }}>Nagad</div>
                </label>

                {paymentMethod === 'Nagad' && (
                  <div style={{ padding: '0 1.5rem 1.5rem 1.5rem', borderTop: '1px solid #ffd8c7' }}>
                    <div style={{ backgroundColor: '#fff', padding: '1rem', borderRadius: '0.5rem', marginTop: '1rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600', color: '#f15a24' }}>How to pay with Nagad:</p>
                      <ol style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: '1.6' }}>
                        <li>Open your Nagad app or dial <strong>*167#</strong> and select <strong>Send Money</strong>.</li>
                        <li>Send <strong>৳ {finalTotal}</strong> to Nagad Personal Number: <strong style={{ color: '#f15a24' }}>{NAGAD_NUMBER}</strong></li>
                        <li>Enter your Nagad number and the <strong>Transaction ID (TrxID)</strong> below.</li>
                      </ol>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.35rem' }}>Your Nagad Number *</label>
                        <input
                          type="tel"
                          className="form-control"
                          placeholder="017XXXXXXXX"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.35rem' }}>Nagad Transaction ID (TrxID) *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. 72AB9C1D"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#fcfaf1', borderRadius: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <strong>Delivering to:</strong> {formData.customerName} - {formData.phone}<br />
              {formData.shippingAddress}, {formData.district}
            </div>
          </div>

          <div style={{ alignSelf: 'start' }}>
            <div className="cart-summary">
              <h3>Final Review</h3>

              <div style={{ marginBottom: '1.5rem' }}>
                {cartItems.map((item, idx) => {
                  const itemPrice = item.selectedVariant ? item.selectedVariant.price : (item.pricePerKg || item.price_per_kg || item.basePrice);
                  const itemLabel = item.selectedVariant ? `(${item.selectedVariant.label})` : '';
                  return (
                    <div key={item.cartItemId || idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                      <span>{item.title} {itemLabel} <span style={{ color: 'var(--text-muted)' }}>x{item.quantity}</span></span>
                      <span>৳ {itemPrice * item.quantity}</span>
                    </div>
                  );
                })}
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <span style={{ fontWeight: '600' }}>৳ {cartTotal}</span>
              </div>

              {formData.appliedCoupon && (
                <div className="summary-row" style={{ color: 'var(--accent)' }}>
                  <span>Discount ({formData.appliedCoupon.code})</span>
                  <span style={{ fontWeight: '600' }}>- ৳ {formData.appliedCoupon.discountAmount}</span>
                </div>
              )}

              <div className="summary-row">
                <span>Delivery Fee</span>
                <span style={{ color: 'var(--primary)', fontWeight: '600' }}>
                  {shippingFee === 0 ? 'Free' : `৳ ${shippingFee}`}
                </span>
              </div>
              <div className="summary-total" style={{ borderTop: '2px solid var(--border-color)', paddingTop: '1rem', marginTop: '1rem' }}>
                <span>Total to Pay</span>
                <span style={{ fontSize: '1.5rem' }}>৳ {finalTotal}</span>
              </div>

              <button
                onClick={handlePlaceOrder}
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '1.5rem', padding: '1rem', fontSize: '1.1rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Processing Order...' : 'Place Order Now'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
