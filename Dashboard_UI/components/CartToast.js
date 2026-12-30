'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';

export default function CartToast() {
  const { cartToast, hideCartToast } = useCart();

  useEffect(() => {
    if (!cartToast) return undefined;
    const timer = setTimeout(() => hideCartToast(), 4500);
    return () => clearTimeout(timer);
  }, [cartToast, hideCartToast]);

  if (!cartToast) return null;

  return (
    <div className="cart-toast" role="status" aria-live="polite">
      <span>{cartToast.message}</span>
      <Link href="/cart" onClick={hideCartToast}>View Cart</Link>
      <button type="button" aria-label="Dismiss cart message" onClick={hideCartToast}>×</button>
    </div>
  );
}
