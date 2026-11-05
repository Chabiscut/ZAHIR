"use client";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

function makeKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "k-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const router = useRouter();
  const delivery = subtotal >= 3000 ? 0 : 60;
  const total = subtotal + delivery;

  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", address: "", district: "", city: "", notes: "",
    paymentMethod: "cod",
  });
  const [key] = useState(makeKey);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function update(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const payload = {
      clientOrderId: key,
      customer: {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        address: form.address,
        district: form.district,
        city: form.city,
      },
      items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, variantSize: i.variantSize, name: i.name })),
      paymentMethod: form.paymentMethod,
      notes: form.notes,
    };
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed to place order"); setSubmitting(false); return; }
    clear();
    router.push(`/order-success?order=${data.order.orderNumber}`);
  }

  if (items.length === 0) {
    return (
      <div className="container section">
        <div className="state"><h3>Your cart is empty</h3><Link href="/shop" className="btn btn-primary" style={{ marginTop: 16 }}>Shop Now</Link></div>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1>Checkout</h1>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 32, marginTop: 24 }}>
        <form onSubmit={submit}>
          <div className="form-group"><label>Full Name</label><input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required /></div>
          <div className="form-group"><label>Email (optional)</label><input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} /></div>
          <div className="form-group"><label>Phone</label><input value={form.phone} onChange={(e) => update("phone", e.target.value)} required /></div>
          <div className="form-group"><label>Delivery Address</label><textarea rows={3} value={form.address} onChange={(e) => update("address", e.target.value)} required /></div>
          <div className="form-group"><label>District / City</label><input value={form.district} onChange={(e) => update("district", e.target.value)} required /></div>
          <div className="form-group"><label>Area (optional)</label><input value={form.city} onChange={(e) => update("city", e.target.value)} /></div>
          <div className="form-group"><label>Order Notes (optional)</label><textarea rows={2} value={form.notes} onChange={(e) => update("notes", e.target.value)} /></div>
          <div className="form-group">
            <label>Payment Method</label>
            <select value={form.paymentMethod} onChange={(e) => update("paymentMethod", e.target.value)}>
              <option value="cod">Cash on Delivery</option>
              <option value="bkash">bKash (manual)</option>
              <option value="nagad">Nagad (manual)</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
          {form.paymentMethod !== "cod" && (
            <div style={{ background: "var(--color-bg-2)", padding: 12, borderRadius: 8, marginBottom: 16, fontSize: "0.9rem" }}>
              <p>Manual payment instructions will be provided after order placement. Please transfer the exact total and share the transaction ID. Never share PIN/OTP.</p>
            </div>
          )}
          {error && <p style={{ color: "var(--color-danger)", marginBottom: 12 }}>{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: "100%" }}>
            {submitting ? "Placing order..." : "Place Order"}
          </button>
        </form>
        <div style={{ border: "1px solid var(--color-border)", borderRadius: 8, padding: 20, height: "fit-content" }}>
          <h2>Order Summary</h2>
          {items.map((i) => (
            <div key={i.productId + (i.variantSize || "")} style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: "0.9rem" }}>
              <span>{i.name} × {i.quantity}</span>
              <span>৳{i.price * i.quantity}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}><span>Subtotal</span><span>৳{subtotal}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}><span>Delivery</span><span>{delivery === 0 ? "Free" : `৳${delivery}`}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontWeight: 600, fontSize: "1.2rem" }}><span>Total</span><span>৳{total}</span></div>
        </div>
      </div>
    </div>
  );
}
