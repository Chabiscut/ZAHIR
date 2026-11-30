"use client";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";

export default function AddToCart({ product, quantity = 1, variant = null }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const stock = variant?.stock ?? product?.stock ?? 0;

  if (!product) return null;

  function handle() {
    if (stock <= 0) return;
    addItem(product, variant?.size || null, quantity, variant);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div className="pdp-cart-actions">
      <button
        className={`btn w-full ${stock <= 0 ? "btn-disabled" : added ? "btn-success" : "btn-primary"}`}
        onClick={handle}
        disabled={stock <= 0}
      >
        {stock <= 0 ? "Out of stock" : added ? "✓ Added to bag" : "Add to bag"}
      </button>
      {added && <Link className="pdp-view-cart btn btn-ghost btn-sm mt-1" href="/cart">View bag <span aria-hidden="true">→</span></Link>}
    </div>
  );
}
