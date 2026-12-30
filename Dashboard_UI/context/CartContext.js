'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CartContext = createContext();

const itemPrice = (item) => (
  item.selectedVariant ? item.selectedVariant.price : (item.pricePerKg || item.price_per_kg || item.basePrice || 0)
);

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [cartNotice, setCartNotice] = useState('');
  const [cartToast, setCartToast] = useState(null);

  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (error) {
        console.error('Failed to parse cart from localStorage:', error);
      }
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('cart', JSON.stringify(cartItems));
    }
  }, [cartItems, isLoaded]);

  const refreshCartFromCatalog = useCallback(async () => {
    if (!isLoaded) return;
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      if (!res.ok) return;
      const products = await res.json();
      if (!Array.isArray(products)) return;
      const byId = new Map(products.map((p) => [String(p._id), p]));
      const notices = [];

      setCartItems((prev) => {
        const next = [];
        prev.forEach((item) => {
          const product = byId.get(String(item._id));
          if (!product) {
            notices.push(`${item.title || 'An item'} is no longer available and was removed.`);
            return;
          }
          if (product.inStock === false || product.is_available === false) {
            notices.push(`${product.title} is out of stock and was removed from your cart.`);
            return;
          }

          const variants = Array.isArray(product.variants) ? product.variants : [];
          let selectedVariant = item.selectedVariant || null;
          if (variants.length > 0) {
            const match = variants.find((v) => v.label === selectedVariant?.label);
            if (!match) {
              selectedVariant = variants[0];
              notices.push(`${product.title}: the previous pack is no longer available, so we switched to ${selectedVariant.label}.`);
            } else {
              selectedVariant = match;
            }
          } else {
            selectedVariant = null;
          }

          next.push({
            ...item,
            ...product,
            quantity: item.quantity,
            selectedVariant,
            cartItemId: `${product._id}_${selectedVariant ? selectedVariant.label : 'default'}`,
          });
        });
        return next;
      });

      if (notices.length > 0) {
        setCartNotice(notices.join(' '));
      }
    } catch (error) {
      console.error('Failed to refresh cart', error);
    }
  }, [isLoaded]);

  useEffect(() => {
    if (isLoaded) refreshCartFromCatalog();
  }, [isLoaded, refreshCartFromCatalog]);

  const addToCart = (product, selectedVariant = null) => {
    let variantToAdd = selectedVariant;
    if (!variantToAdd && product.variants && product.variants.length > 0) {
      variantToAdd = product.variants[0];
    }

    const priceToUse = variantToAdd ? variantToAdd.price : (product.pricePerKg || product.price_per_kg || product.basePrice);

    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({
        event: 'add_to_cart',
        ecommerce: {
          value: priceToUse,
          currency: 'BDT',
          items: [{
            item_id: product._id?._id || product._id,
            item_name: product.title,
            category: product.category,
            price: priceToUse,
            quantity: 1
          }]
        }
      });
    }

    setCartItems((prevItems) => {
      const existingItemIndex = prevItems.findIndex(
        (item) =>
          item._id === product._id &&
          (variantToAdd ? item.selectedVariant?.label === variantToAdd.label : true)
      );

      if (existingItemIndex > -1) {
        const updatedItems = [...prevItems];
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity: updatedItems[existingItemIndex].quantity + 1,
        };
        return updatedItems;
      }

      return [...prevItems, {
        ...product,
        quantity: 1,
        selectedVariant: variantToAdd,
        cartItemId: `${product._id}_${variantToAdd ? variantToAdd.label : 'default'}`
      }];
    });
  };

  const removeFromCart = (cartItemId) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.cartItemId !== cartItemId));
  };

  const updateQuantity = (cartItemId, newQuantity) => {
    if (newQuantity < 1) return;
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.cartItemId === cartItemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const updateVariant = (cartItemId, newVariant) => {
    setCartItems((prevItems) => {
      const itemToChange = prevItems.find((i) => i.cartItemId === cartItemId);
      if (!itemToChange) return prevItems;
      const newCartItemId = `${itemToChange._id}_${newVariant.label}`;
      const existingRowIndex = prevItems.findIndex((i) => i.cartItemId === newCartItemId && i.cartItemId !== cartItemId);

      if (existingRowIndex > -1) {
        const updatedItems = [...prevItems];
        updatedItems[existingRowIndex] = {
          ...updatedItems[existingRowIndex],
          quantity: updatedItems[existingRowIndex].quantity + itemToChange.quantity,
        };
        return updatedItems.filter((i) => i.cartItemId !== cartItemId);
      }

      return prevItems.map((item) =>
        item.cartItemId === cartItemId
          ? { ...item, selectedVariant: newVariant, cartItemId: newCartItemId }
          : item
      );
    });
  };

  const clearCart = () => {
    setCartItems([]);
    setCartNotice('');
  };

  const showCartToast = (message) => {
    setCartToast({ message, id: Date.now() });
  };

  const hideCartToast = () => setCartToast(null);

  const cartTotal = cartItems.reduce((total, item) => total + itemPrice(item) * item.quantity, 0);
  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateVariant,
        clearCart,
        cartTotal,
        cartCount,
        cartNotice,
        setCartNotice,
        cartToast,
        showCartToast,
        hideCartToast,
        refreshCartFromCatalog,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
