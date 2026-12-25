// Cart Context — manages shopping cart with localStorage persistence

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CartContext = createContext();
export const useCart = () => useContext(CartContext);

const getStock = (product) => {
  if (product?.stock === undefined || product?.stock === null) return null;
  const num = Number(product.stock);
  return Number.isNaN(num) ? null : num;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    const stored = localStorage.getItem('cart');
    return stored ? JSON.parse(stored) : [];
  });

  // Save cart to localStorage on every change
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = useCallback((product) => {
    const stock = getStock(product);
    if (stock !== null && stock <= 0) return false;

    let added = false;
    setCartItems((prev) => {
      const exists = prev.find((item) => item.id === product.id);
      if (exists) {
        if (stock !== null && exists.quantity >= stock) {
          return prev.map((item) =>
            item.id === product.id
              ? { ...item, stock, lowStockThreshold: product.lowStockThreshold ?? item.lowStockThreshold }
              : item
          );
        }
        added = true;
        return prev.map((item) =>
          item.id === product.id
            ? {
                ...item,
                price: product.price ?? item.price,
                stock: stock ?? item.stock,
                lowStockThreshold: product.lowStockThreshold ?? item.lowStockThreshold,
                quantity: item.quantity + 1,
              }
            : item
        );
      }
      added = true;
      return [...prev, { ...product, quantity: 1 }];
    });
    return added;
  }, []);

  const removeFromCart = useCallback((id) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const stock = getStock(item);
        const clamped = stock !== null ? Math.min(quantity, Math.max(0, stock)) : quantity;
        return clamped <= 0 ? item : { ...item, quantity: clamped };
      })
    );
  }, []);

  const syncCartProducts = useCallback((products) => {
    if (!Array.isArray(products) || products.length === 0) return;
    const byId = new Map(products.map((p) => [p.id || p._id, p]));
    setCartItems((prev) =>
      prev.map((item) => {
        const fresh = byId.get(item.id || item._id);
        if (!fresh) return item;
        return {
          ...item,
          name: fresh.name,
          price: fresh.price,
          image: fresh.image,
          stock: fresh.stock,
          lowStockThreshold: fresh.lowStockThreshold,
        };
      })
    );
  }, []);

  const clearCart = useCallback(() => setCartItems([]), []);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        syncCartProducts,
        clearCart,
        cartCount,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
