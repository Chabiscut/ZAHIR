"use client";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";

export default function AddToCart({ product }) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  function handle() {
    if (product.stock <= 0) return;
    addItem(product, null, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 16 }}>
      <input
        type="number"
        min={1}
        max={product.stock || 1}
        value={qty}
        onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
        style={{ width: 70, padding: "10px 12px", border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)" }}
      />
      <button className="btn btn-primary" onClick={handle} disabled={product.stock <= 0}>
        {product.stock <= 0 ? "Out of Stock" : added ? "Added!" : "Add to Cart"}
      </button>
    </div>
  );
}
