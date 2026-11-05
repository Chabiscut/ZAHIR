"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";

const CartContext = createContext(null);

const STORAGE_KEY = "zahir_cart";

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, loaded]);

  const addItem = useCallback((product, variantSize = null, quantity = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product._id && (i.variantSize || null) === (variantSize || null)
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
        return copy;
      }
      return [
        ...prev,
        {
          productId: product._id,
          slug: product.slug,
          name: product.name,
          image: product.images?.[0]?.url || null,
          price: product.price,
          variantSize,
          quantity,
          stock: product.stock || 0,
        },
      ];
    });
  }, []);

  const updateQty = useCallback((productId, variantSize, quantity) => {
    setItems((prev) =>
      prev
        .map((i) =>
          i.productId === productId && (i.variantSize || null) === (variantSize || null)
            ? { ...i, quantity: Math.max(1, quantity) }
            : i
        )
    );
  }, []);

  const removeItem = useCallback((productId, variantSize) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && (i.variantSize || null) === (variantSize || null)))
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, removeItem, clear, subtotal, count, loaded }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
