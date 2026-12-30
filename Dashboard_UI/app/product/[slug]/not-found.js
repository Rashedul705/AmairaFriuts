export default function ProductNotFound() {
  return (
    <div className="container" style={{ textAlign: 'center', padding: '10rem 0' }}>
      <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>This product is not available</h2>
      <a href="/shop" className="btn btn-primary">Back to Shop</a>
    </div>
  );
}
