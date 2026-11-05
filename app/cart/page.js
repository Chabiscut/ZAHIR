"use client";
import { useCart } from "@/contexts/CartContext";
import Link from "next/link";

export default function CartPage() {
  const { items, updateQty, removeItem, subtotal, count } = useCart();
  const delivery = subtotal >= 3000 ? 0 : 60;
  const total = subtotal + delivery;

  if (items.length === 0) {
    return (
      <div className="container section">
        <div className="state">
          <h3>Your cart is empty</h3>
          <p>Browse our fragrances and add your favorites.</p>
          <Link href="/shop" className="btn btn-primary" style={{ marginTop: 16 }}>Shop Now</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1>Shopping Cart</h1>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 32, marginTop: 24 }}>
        <div>
          {items.map((i) => (
            <div key={i.productId + (i.variantSize || "")} style={{ display: "flex", gap: 16, padding: 16, border: "1px solid var(--color-border)", borderRadius: 8, marginBottom: 12, alignItems: "center" }}>
              {i.image && <img src={i.image} alt={i.name} style={{ width: 80, height: 100, objectFit: "cover", borderRadius: 4 }} />}
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: "1.1rem" }}>{i.name}</h3>
                {i.variantSize && <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem" }}>Size: {i.variantSize}</p>}
                <p style={{ fontWeight: 600, color: "var(--color-gold-dark)" }}>৳{i.price}</p>
              </div>
              <input
                type="number"
                min={1}
                value={i.quantity}
                onChange={(e) => updateQty(i.productId, i.variantSize, Number(e.target.value) || 1)}
                style={{ width: 60, padding: "8px", border: "1px solid var(--color-border)", borderRadius: 4 }}
              />
              <div style={{ fontWeight: 600, minWidth: 80, textAlign: "right" }}>৳{i.price * i.quantity}</div>
              <button onClick={() => removeItem(i.productId, i.variantSize)} style={{ color: "var(--color-danger)" }}>Remove</button>
            </div>
          ))}
        </div>
        <div style={{ border: "1px solid var(--color-border)", borderRadius: 8, padding: 20, height: "fit-content" }}>
          <h2>Order Summary</h2>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}><span>Subtotal</span><span>৳{subtotal}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}><span>Delivery</span><span>{delivery === 0 ? "Free" : `৳${delivery}`}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontWeight: 600, fontSize: "1.2rem" }}><span>Total</span><span>৳{total}</span></div>
          <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginTop: 8 }}>Free delivery on orders over ৳3,000</p>
          <Link href="/checkout" className="btn btn-primary" style={{ width: "100%", marginTop: 16 }}>Proceed to Checkout</Link>
        </div>
      </div>
    </div>
  );
}
