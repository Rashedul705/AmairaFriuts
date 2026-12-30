'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { useCart } from '@/context/CartContext';
import LiveCountdown from '@/components/LiveCountdown';

export default function ProductDetails() {
  const { slug } = useParams();
  const router = useRouter();
  const { addToCart } = useCart();
  
  const viewItemFired = useRef(false);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Checkout Form States
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    async function fetchProduct() {
      try {
        const apiUrl = '';
        const res = await fetch(`${apiUrl}/api/products/${slug}`, { cache: 'no-store', credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setProduct(data);
          if (data.variants && data.variants.length > 0) {
            setSelectedVariant(data.variants[0]);
          } else {
            const fallbackPrice = data.pricePerKg || data.price_per_kg || data.basePrice;
            setSelectedVariant({ label: "Regular Price per Kg", price: fallbackPrice });
          }

          const itemPrice = data.variants && data.variants.length > 0 ? data.variants[0].price : (data.pricePerKg || data.price_per_kg || data.basePrice);
          
          if (!viewItemFired.current) {
            viewItemFired.current = true;
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({ ecommerce: null });
            window.dataLayer.push({
              event: 'view_item',
              ecommerce: {
                value: itemPrice,
                currency: 'BDT',
                items: [{
                  item_id: data._id?._id || data._id,
                  item_name: data.title,
                  category: data.category,
                  price: itemPrice,
                  quantity: 1
                }]
              }
            });
          }
        } else {
          setError('Product not found');
        }
      } catch (err) {
        setError('Failed to load product details');
      } finally {
        setLoading(false);
      }
    }
    if (slug) {
      fetchProduct();
    }
  }, [slug]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '10rem 0', color: 'var(--primary)', fontWeight: '600' }}>
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '10rem 0' }}>
        <h2 style={{ color: 'red', marginBottom: '1.5rem' }}>{error || 'Product not found'}</h2>
        <a href="/" className="btn btn-primary">Return Home</a>
      </div>
    );
  }

  const fallbackPrice = product.pricePerKg || product.price_per_kg || product.basePrice;
  const unitPrice = selectedVariant ? selectedVariant.price : fallbackPrice;
  const subtotal = unitPrice * quantity;

  const handleAddToCart = () => {
    if (isProcessing) return;
    setIsProcessing(true);

    for (let i = 0; i < quantity; i++) {
      addToCart(product, selectedVariant); 
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: 'add_to_cart',
      ecommerce: {
        currency: 'BDT',
        value: unitPrice * quantity,
        items: [{
          item_id: product._id,
          item_name: product.title,
          item_category: product.category,
          price: unitPrice,
          quantity: quantity
        }]
      }
    });

    alert(`${quantity}x ${product.title} added to cart!`);
    setTimeout(() => setIsProcessing(false), 500);
  };

  const handleBuyNow = () => {
    if (isProcessing) return;
    setIsProcessing(true);

    for (let i = 0; i < quantity; i++) {
      addToCart(product, selectedVariant);
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: 'add_to_cart',
      ecommerce: {
        currency: 'BDT',
        value: unitPrice * quantity,
        items: [{
          item_id: product._id,
          item_name: product.title,
          item_category: product.category,
          price: unitPrice,
          quantity: quantity
        }]
      }
    });

    router.push('/checkout');
  };

  const images = product.images && product.images.length > 0 
    ? product.images 
    : ["https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=500"];
  const currentImageUrl = images[selectedImageIndex] || images[0];

  return (
    <section className="section-padding">
      <div className="container">
        <div className="detail-grid animate-slide-up">
          
          {/* Left Column: Gallery */}
          <div className="product-gallery" style={{ minWidth: 0, width: '100%' }}>
            <div className="product-img-wrapper" style={{ position: 'relative', borderRadius: '1rem', border: '1px solid var(--border-color)', marginBottom: '1rem', aspectRatio: '1 / 1', maxHeight: '450px', width: '100%', overflow: 'hidden' }}>
              {!product.inStock && (
                <span style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: '#dc3545', color: 'white', padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', zIndex: 10, letterSpacing: '0.5px' }}>Out of Stock</span>
              )}
              {product.freeDelivery && (
                <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: '#f39c12', color: 'white', padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', zIndex: 10, letterSpacing: '0.5px' }}>Free Delivery</span>
              )}
              <img src={currentImageUrl} alt={product.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>

            {/* Gallery Thumbnails */}
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                {images.map((img, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => setSelectedImageIndex(idx)}
                    style={{ 
                      width: '80px', 
                      height: '80px', 
                      borderRadius: '0.5rem', 
                      overflow: 'hidden', 
                      cursor: 'pointer',
                      border: selectedImageIndex === idx ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      flexShrink: 0,
                      opacity: selectedImageIndex === idx ? 1 : 0.6,
                      transition: 'all 0.2s ease-in-out'
                    }}
                  >
                    <img src={img} alt={`Thumbnail ${idx+1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Info & Checkout */}
          <div className="product-details" style={{ minWidth: 0, width: '100%' }}>
            <span className="badge badge-success" style={{ marginBottom: '0.5rem' }}>{product.category}</span>
            <h1 style={{ marginBottom: '1rem', fontSize: 'clamp(1.5rem, 4vw, 2.5rem)', lineHeight: '1.2', wordWrap: 'break-word', overflowWrap: 'break-word' }}>{product.title}</h1>
            
            <div className="product-prices" style={{ marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--primary)' }}>৳ {unitPrice}</span>
              {/* Expiry Date */}
              {product.price_expiry_date && (
                <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                  <LiveCountdown expiryDateString={product.price_expiry_date} />
                </div>
              )}

            </div>

            {/* Checkout Card - Moved immediately below the price for best mobile UX */}
            <div className="checkout-card" style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1.5rem', color: 'var(--primary)', marginBottom: '1.5rem', textAlign: 'center', borderBottom: '2px dashed var(--primary)', paddingBottom: '0.75rem' }}>
                Purchase Options
              </h2>
              
              {/* Variant Selection */}
              {product.variants && product.variants.length > 0 && (
                <div className="variant-selector" style={{ marginBottom: '1.5rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--primary)', display: 'block', marginBottom: '0.5rem' }}>Select Variant:</label>
                  {product.variants.map((v, i) => (
                    <div 
                      key={i}
                      className={`variant-option ${selectedVariant && selectedVariant.label === v.label ? 'selected' : ''}`}
                      onClick={() => setSelectedVariant(v)}
                      style={{ padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', backgroundColor: selectedVariant && selectedVariant.label === v.label ? 'var(--secondary)' : 'transparent' }}
                    >
                      <span style={{ fontWeight: selectedVariant && selectedVariant.label === v.label ? 'bold' : 'normal' }}>{v.label}</span>
                      <span style={{ fontWeight: 'bold' }}>৳ {v.price}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginBottom: '1.5rem' }}>
                <a 
                  href={`https://wa.me/8801740414134?text=I%20want%20to%20place%20a%20custom%20order%20for%20${encodeURIComponent(product.title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn" 
                  style={{ width: '100%', padding: '0.75rem', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backgroundColor: '#25D366', color: 'white', textDecoration: 'none', borderRadius: '0.5rem', fontWeight: '600' }}
                >
                  💬 Custom Order via WhatsApp
                </a>
              </div>

              {/* Quantity Selector */}
              <div className="form-group" style={{ marginBottom: '2rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Quantity:</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button 
                    type="button" 
                    onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                    className="btn btn-secondary" 
                    style={{ padding: '0.5rem 1.25rem', borderRadius: '0.25rem', fontSize: '1.25rem' }}
                  >
                    -
                  </button>
                  <input 
                    type="number" 
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="form-control" 
                    style={{ width: '5rem', textAlign: 'center', padding: '0.75rem', fontWeight: 'bold', fontSize: '1.1rem' }} 
                    min="1"
                  />
                  <button 
                    type="button" 
                    onClick={() => setQuantity(prev => prev + 1)}
                    className="btn btn-secondary" 
                    style={{ padding: '0.5rem 1.25rem', borderRadius: '0.25rem', fontSize: '1.25rem' }}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Pricing Breakdown */}
              <div style={{ 
                backgroundColor: 'var(--bg-main)', 
                padding: '1rem', 
                borderRadius: '0.5rem', 
                marginBottom: '1.5rem',
                border: '1px solid var(--border-color)',
                fontSize: '0.9rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700', fontSize: '1.25rem', color: 'var(--primary)' }}>
                  <span>Total Amount:</span>
                  <span>৳ {subtotal}</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {!product.inStock ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ padding: '0.85rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '0.5rem', textAlign: 'center', fontWeight: 'bold' }}>
                      Currently Out of Stock
                    </div>
                    <a
                      href={`https://wa.me/8801740414134?text=${encodeURIComponent(`Assalamu Alaikum! Please notify me / pre-order when "${product.title}" is back in stock.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn"
                      style={{ width: '100%', padding: '0.9rem', fontSize: '1rem', backgroundColor: '#25D366', color: '#fff', textAlign: 'center', textDecoration: 'none', borderRadius: '0.5rem', fontWeight: '700' }}
                    >
                      💬 Notify Me / Pre-order via WhatsApp
                    </a>
                  </div>
                ) : (
                  <>
                    <button 
                      disabled={isProcessing}
                      onClick={handleAddToCart}
                      className="btn btn-outline" 
                      style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', opacity: isProcessing ? 0.7 : 1 }}
                    >
                      {isProcessing ? 'Adding...' : 'Add to Cart'}
                    </button>
                    <button 
                      disabled={isProcessing}
                      onClick={handleBuyNow}
                      className="btn btn-primary" 
                      style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', opacity: isProcessing ? 0.7 : 1 }}
                    >
                      {isProcessing ? 'Processing...' : 'Buy Now'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Description & Notes */}
          <div className="product-description-container" style={{ minWidth: 0 }}>
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Product Description</h3>
              <p style={{ color: 'var(--text-main)', whiteSpace: 'pre-line', fontSize: '1rem', lineHeight: '1.7' }}>
                {product.description || "No description provided. Experience fresh harvest delivered under 24 hours."}
              </p>
            </div>

            <div style={{ marginTop: '2rem', backgroundColor: '#f1f5f9', padding: '1.5rem', borderRadius: '0.5rem' }}>
              <h4 style={{ marginBottom: '0.75rem', color: 'var(--primary)' }}>Delivery Charges &amp; Info:</h4>
              <ul style={{ fontSize: '0.9rem', color: 'var(--text-main)', paddingLeft: '1.25rem', lineHeight: '1.7' }}>
                <li><strong>Inside Dhaka:</strong> ৳ 80 (Delivery within 24–48 hours after harvest dispatch).</li>
                <li><strong>Outside Dhaka:</strong> ৳ 150 (Delivery within 2–4 working days nationwide via courier).</li>
                {product.freeDelivery && <li><strong>Special Offer:</strong> Free Delivery applies to this product!</li>}
                <li>Payment via Cash on Delivery (COD), bKash, or Nagad.</li>
                <li>Freshness &amp; weight guaranteed — see our <a href="/refund-policy" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Refund &amp; Replacement Policy</a>.</li>
              </ul>
            </div>
          </div>
          
        </div>
      </div>
    </section>
  );
}
