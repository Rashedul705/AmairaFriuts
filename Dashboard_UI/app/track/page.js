'use client';

import { useState } from 'react';
import { formatDhakaDateTime, orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from '@/lib/orderDisplay';

const STATUS_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function TrackOrder() {
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const handleTrackSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);
    setError('');
    setOrders([]);

    try {
      const apiUrl = '';
      const res = await fetch(`${apiUrl}/api/orders/track/${encodeURIComponent(query.trim())}`, { credentials: 'include' });
      const data = await res.json();

      if (res.ok) {
        setOrders(data);
      } else {
        setError(data.message || 'No orders found matching the details');
      }
    } catch (err) {
      setError('Failed to connect to the server. Please check your connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusStepIndex = (status) => {
    return STATUS_STEPS.indexOf(status);
  };

  return (
    <section className="section-padding" style={{ minHeight: '80vh' }}>
      <div className="container" style={{ maxWidth: '800px' }}>
        <h1 className="text-center" style={{ marginBottom: '1rem' }}>Track Your Order</h1>
        <p className="text-center" style={{ color: 'var(--text-muted)', marginBottom: '3rem' }}>
          Enter your Order ID (e.g., AM-A1B2C) or the mobile phone number used during checkout.
        </p>

        {/* Tracking Search Form */}
        <div className="card" style={{ padding: '2rem', marginBottom: '3rem' }}>
          <form onSubmit={handleTrackSubmit} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '250px' }}>
              <input 
                type="text" 
                placeholder="Enter Order ID or Mobile Number" 
                className="form-control"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Searching...' : 'Track Status'}
            </button>
          </form>
        </div>

        {/* Search Results */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--primary)', fontWeight: '600' }}>
            Loading tracking information...
          </div>
        )}

        {searched && !loading && error && (
          <div style={{ 
            backgroundColor: '#ffebee', 
            border: '1px solid #ffcdd2', 
            color: '#c62828', 
            padding: '1.5rem', 
            borderRadius: '0.5rem', 
            textAlign: 'center' 
          }}>
            <p>{error}</p>
          </div>
        )}

        {searched && !loading && orders.length > 0 && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {orders.map((order) => {
              const statusNormalized = order.order_status ? (order.order_status.charAt(0).toUpperCase() + order.order_status.slice(1)) : 'Pending';
              const currentStep = getStatusStepIndex(statusNormalized);
              const isCancelled = order.order_status === 'cancelled';

              return (
                <div key={order._id} className="card" style={{ padding: '2rem', borderLeft: '5px solid var(--primary)' }}>
                  
                  {/* Order Header info */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Order ID</span>
                      <h3 style={{ margin: 0 }}>{order.order_number || order._id}</h3>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Date Placed</span>
                      <div style={{ fontWeight: '600' }}>{formatDhakaDateTime(order.created_at || order.createdAt)}</div>
                    </div>
                  </div>

                  {order.lookup === 'phone' ? (
                    <div style={{ display: 'grid', gap: '0.5rem' }}>
                      <div><strong>Status:</strong> {orderStatusLabel(order.order_status)}</div>
                      <div><strong>Items:</strong> {order.item_count || 0}</div>
                      <div><strong>Total:</strong> ৳ {order.total || 0}</div>
                    </div>
                  ) : (
                  <>
                  {/* Order Status Timeline (Stepper) */}
                  {!isCancelled ? (
                    <div style={{ marginBottom: '2.5rem', marginTop: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', marginBottom: '0.5rem' }}>
                        {/* Connecting Line */}
                        <div style={{ 
                          position: 'absolute', 
                          top: '50%', 
                          left: '5%', 
                          right: '5%', 
                          height: '4px', 
                          backgroundColor: '#e2e8f0', 
                          zIndex: 1, 
                          transform: 'translateY(-50%)' 
                        }}></div>
                        <div style={{ 
                          position: 'absolute', 
                          top: '50%', 
                          left: '5%', 
                          width: `${Math.max(0, currentStep) * 22.5}%`, 
                          height: '4px', 
                          backgroundColor: 'var(--primary)', 
                          zIndex: 2, 
                          transform: 'translateY(-50%)',
                          transition: 'width 0.5s ease-in-out'
                        }}></div>

                        {/* Step Nodes */}
                        {STATUS_STEPS.map((step, idx) => {
                          const isActive = idx <= currentStep;
                          return (
                            <div key={step} style={{ 
                              zIndex: 3, 
                              display: 'flex', 
                              flexDirection: 'column', 
                              alignItems: 'center',
                              width: '20%' 
                            }}>
                              <div style={{ 
                                width: '2rem', 
                                height: '2rem', 
                                borderRadius: '50%', 
                                backgroundColor: isActive ? 'var(--primary)' : '#e2e8f0', 
                                color: isActive ? '#ffffff' : 'var(--text-muted)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '700',
                                fontSize: '0.9rem',
                                border: '3px solid #ffffff',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                              }}>
                                {isActive ? '✓' : idx + 1}
                              </div>
                              <span style={{ 
                                fontSize: '0.75rem', 
                                fontWeight: '600', 
                                marginTop: '0.5rem',
                                color: isActive ? 'var(--primary)' : 'var(--text-muted)',
                                textAlign: 'center'
                              }}>
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div style={{ 
                      backgroundColor: '#ffebee', 
                      color: '#c62828', 
                      padding: '1rem', 
                      borderRadius: '0.5rem', 
                      fontWeight: '700', 
                      textAlign: 'center', 
                      marginBottom: '2rem' 
                    }}>
                      🛑 This order has been CANCELLED.
                    </div>
                  )}

                  {/* Order Details Body */}
                  <div className="grid grid-2" style={{ gap: '1.5rem', fontSize: '0.95rem' }}>
                    
                    {/* Items */}
                    <div>
                      <h4 style={{ marginBottom: '0.75rem' }}>Order Details</h4>
                      <div style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                        {order.items?.map((item, idx) => (
                          <div key={idx} style={{ marginBottom: '0.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>{item.product_name} {item.variant_name && <span style={{ color: 'var(--text-muted)' }}>({item.variant_name})</span>}</span>
                              <strong>x{item.quantity_kg}</strong>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                        <span>Subtotal:</span>
                        <strong>৳ {order.subtotal || 0}</strong>
                      </div>
                      {(order.discount_amount || 0) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                          <span>Discount:</span>
                          <strong>- ৳ {order.discount_amount}</strong>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                        <span>Shipping Fee:</span>
                        <strong>৳ {order.delivery_charge || 0}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', color: 'var(--primary)', fontSize: '1.1rem' }}>
                        <span>Total:</span>
                        <strong>৳ {order.total || 0}</strong>
                      </div>
                    </div>

                    {/* Customer */}
                    <div>
                      <h4 style={{ marginBottom: '0.75rem' }}>Delivery</h4>
                      <p style={{ marginBottom: '0.5rem' }}><strong>Customer Name:</strong> {order.customer_snapshot?.name || 'N/A'}</p>
                      <p style={{ marginBottom: '0.5rem' }}><strong>District:</strong> {order.customer_snapshot?.district || 'N/A'}</p>
                      <p style={{ color: 'var(--text-muted)' }}>
                        Payment: {paymentMethodLabel(order.payment_method)} · {paymentStatusLabel(order.payment_status)}
                      </p>
                    </div>

                  </div>
                  </>
                  )}

                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}
