'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import { computeShippingFee, fetchStoreSettings, DEFAULT_SHIPPING } from '@/lib/store';

const DISTRICTS_BD = [
  "Bagerhat", "Bandarban", "Barguna", "Barisal", "Bhola", "Bogra", "Brahmanbaria",
  "Chandpur", "Chapainawabganj", "Chattogram", "Chuadanga", "Comilla", "Cox's Bazar",
  "Dhaka", "Dinajpur", "Faridpur", "Feni", "Gaibandha", "Gazipur", "Gopalganj",
  "Habiganj", "Jamalpur", "Jashore", "Jhalokati", "Jhenaidah", "Joypurhat",
  "Khagrachari", "Khulna", "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur",
  "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur", "Moulvibazar",
  "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi",
  "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh",
  "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur",
  "Satkhira", "Shariatpur", "Sherpur", "Sirajganj", "Sunamganj", "Sylhet",
  "Tangail", "Thakurgaon"
].sort();

export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, cartTotal, cartNotice } = useCart();

  const [formData, setFormData] = useState({
    customerName: '',
    phone: '',
    district: 'Dhaka',
    shippingAddress: ''
  });

  const [shipping, setShipping] = useState(DEFAULT_SHIPPING);
  const [shippingFee, setShippingFee] = useState(80);
  const hasTrackedCheckout = useRef(false);

  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  useEffect(() => {
    const savedData = localStorage.getItem('checkoutData');
    if (savedData) {
      const parsed = JSON.parse(savedData);
      setFormData(parsed);
      if (parsed.appliedCoupon) {
        setAppliedCoupon(parsed.appliedCoupon);
      }
    }
    fetchStoreSettings().then((settings) => setShipping(settings.shipping));
  }, []);

  useEffect(() => {
    if (!cartItems || cartItems.length === 0) return;
    setShippingFee(computeShippingFee({
      shipping,
      district: formData.district,
      cartItems,
      cartTotal,
    }));
  }, [formData.district, cartItems, cartTotal, shipping]);

  useEffect(() => {
    if (cartItems && cartItems.length > 0 && cartTotal > 0) {
      if (hasTrackedCheckout.current) return;
      hasTrackedCheckout.current = true;

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: 'begin_checkout',
        ecommerce: {
          currency: 'BDT',
          value: cartTotal - (appliedCoupon?.discountAmount || 0),
          items: cartItems.map(item => ({
            item_id: item._id?._id || item._id || item.slug,
            item_name: item.title,
            category: item.category,
            price: item.selectedVariant ? item.selectedVariant.price : (item.pricePerKg || item.price_per_kg || item.basePrice),
            quantity: item.quantity
          }))
        }
      });
    }
  }, [cartItems, cartTotal, appliedCoupon]);

  const handleApplyCoupon = async () => {
    if (!couponCodeInput.trim()) return;
    setIsApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCodeInput, cartTotal })
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.message || 'Invalid coupon');
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon({ code: data.code, discountAmount: data.discountAmount });
        setCouponCodeInput('');
      }
    } catch (err) {
      setCouponError('Error applying coupon. Please try again.');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="section-padding text-center">
        <div className="container">
          <h2>Your cart is empty</h2>
          <p style={{ marginTop: '1rem', marginBottom: '2rem' }}>Please add some items to your cart before checking out.</p>
          <Link href="/shop" className="btn btn-primary">Go to Shop</Link>
        </div>
      </div>
    );
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedPhone = formData.phone.replace(/[\s-]/g, '');
    if (!/^01[3-9]\d{8}$/.test(cleanedPhone)) {
      setPhoneError('Please enter a valid 11-digit Bangladesh mobile number (e.g. 017XXXXXXXX) / সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।');
      return;
    }
    setPhoneError('');
    setIsSubmitting(true);

    try {
      const itemsToLog = cartItems.map(item => ({
        productId: item._id,
        productTitle: item.title,
        variant: item.selectedVariant ? item.selectedVariant.label : '',
        quantity: item.quantity,
        price: item.selectedVariant ? item.selectedVariant.price : (item.pricePerKg || item.price_per_kg || item.basePrice)
      }));

      const res = await fetch('/api/orders/abandoned-carts', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          items: itemsToLog,
          cartTotal,
          shippingFee
        })
      });

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('abandonedCartId', data.abandonedCartId);
      }
    } catch (err) {
      console.error("Failed to log abandoned cart", err);
    }

    localStorage.setItem('checkoutData', JSON.stringify({ ...formData, appliedCoupon }));
    setIsSubmitting(false);
    router.push('/payment');
  };

  return (
    <div className="section-padding page-checkout">
      <div className="container">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>Secure Checkout</h2>
          <span style={{ color: 'var(--text-muted)' }}>&gt; Step 1: Shipping Details</span>
        </div>

        {cartNotice && (
          <div style={{ padding: '0.9rem 1rem', backgroundColor: '#fff7ed', color: '#9a3412', borderRadius: '0.5rem', marginBottom: '1rem' }}>
            {cartNotice}
          </div>
        )}

        <div className="cart-container">
          <div className="cart-items-list">
            <h3 style={{ marginBottom: '1.5rem' }}>Where should we deliver?</h3>
            <form id="checkout-form" onSubmit={handleSubmit}>
              <div className="checkout-form-grid">
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Full Name *</label>
                  <input
                    type="text"
                    name="customerName"
                    required
                    value={formData.customerName}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
                    placeholder="e.g. Rahim Uddin"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={(e) => {
                      handleInputChange(e);
                      if (phoneError) setPhoneError('');
                    }}
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: phoneError ? '1px solid #dc3545' : '1px solid var(--border-color)' }}
                    placeholder="e.g. 01712345678"
                  />
                  {phoneError && (
                    <p style={{ color: '#dc3545', fontSize: '0.8rem', marginTop: '0.35rem', marginBottom: 0 }}>{phoneError}</p>
                  )}
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>District/City *</label>
                <select
                  name="district"
                  value={formData.district}
                  onChange={handleInputChange}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
                >
                  {DISTRICTS_BD.map(zila => (
                    <option key={zila} value={zila}>
                      {zila}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Detailed Address *</label>
                <textarea
                  name="shippingAddress"
                  required
                  value={formData.shippingAddress}
                  onChange={handleInputChange}
                  rows="3"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
                  placeholder="House, Road, Block, Area..."
                />
              </div>
            </form>
          </div>

          <div style={{ alignSelf: 'start' }}>
            <div className="cart-summary">
              <h3>Order Summary</h3>

              <div style={{ marginBottom: '1.5rem' }}>
                {cartItems.map((item, idx) => {
                  const price = item.selectedVariant ? item.selectedVariant.price : (item.pricePerKg || item.price_per_kg || item.basePrice);
                  const itemLabel = item.selectedVariant ? `(${item.selectedVariant.label})` : '';
                  return (
                    <div key={item.cartItemId || idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem', gap: '0.75rem' }}>
                      <span>{item.title} {itemLabel} <span style={{ color: 'var(--text-muted)' }}>x{item.quantity}</span></span>
                      <span>৳ {price * item.quantity}</span>
                    </div>
                  );
                })}
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <span style={{ fontWeight: '600' }}>৳ {cartTotal}</span>
              </div>

              {appliedCoupon && (
                <div className="summary-row" style={{ color: 'var(--accent)' }}>
                  <span>
                    Discount ({appliedCoupon.code})
                    <button
                      onClick={removeCoupon}
                      style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', marginLeft: '0.5rem', fontSize: '0.8rem' }}
                      title="Remove coupon"
                    >✕</button>
                  </span>
                  <span style={{ fontWeight: '600' }}>- ৳ {appliedCoupon.discountAmount}</span>
                </div>
              )}

              <div className="summary-row">
                <span>Delivery Fee</span>
                <span style={{ color: 'var(--primary)', fontWeight: '600' }}>
                  {shippingFee === 0 ? 'Free' : `৳ ${shippingFee}`}
                </span>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <span>৳ {cartTotal - (appliedCoupon?.discountAmount || 0) + shippingFee}</span>
              </div>

              <div style={{ marginTop: '1.5rem', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.5rem', backgroundColor: 'var(--bg-main)' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 'bold' }}>Have a coupon code?</label>
                <div className="coupon-apply-row">
                  <input
                    type="text"
                    value={couponCodeInput}
                    onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    style={{ flex: 1, minWidth: 0, padding: '0.5rem', borderRadius: '0.25rem', border: '1px solid var(--border-color)', textTransform: 'uppercase' }}
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={isApplyingCoupon || !couponCodeInput.trim()}
                    className="btn btn-outline"
                    style={{ padding: '0.5rem 1rem' }}
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: '0.5rem', marginBottom: 0 }}>{couponError}</p>}
              </div>

              <button
                type="submit"
                form="checkout-form"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '1.5rem', padding: '0.85rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Loading...' : 'Continue to Payment'}
              </button>

              <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Need help with your order? <br/>
                <a
                  href="https://wa.me/8801740414134?text=I%20need%20help%20with%20my%20checkout"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#25D366', fontWeight: 'bold', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.5rem' }}
                >
                  Chat with us on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
