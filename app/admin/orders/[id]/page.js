"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function AdminOrderDetailPage() {
  const params = useParams();
  const id = params.id;
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/admin/orders/${id}`).then((r) => r.json()).then((d) => {
      setOrder(d.order);
      setStatus(d.order?.orderStatus || "");
      setPaymentStatus(d.order?.paymentStatus || "");
      setPaymentReference(d.order?.paymentReference || "");
      setLoading(false);
    });
  }, [id]);

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderStatus: status, paymentStatus, paymentReference }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed"); setSaving(false); return; }
    setOrder(data.order);
    setSaving(false);
  }

  async function cancel() {
    if (!confirm("Cancel this order and restore stock?")) return;
    setSaving(true);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderStatus: "cancelled", note: "Cancelled by admin" }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed"); setSaving(false); return; }
    setOrder(data.order);
    setStatus("cancelled");
    setSaving(false);
  }
  if (loading) return <div className="state"><h3>Loading...</h3></div>;
  if (!order) return <div className="state"><h3>Order not found</h3></div>;

  return (
    <div>
      <button onClick={() => router.back()} className="btn btn-outline" style={{ marginBottom: 16 }}>← Back</button>
      <h1>Order {order.orderNumber}</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
        <div style={{ border: "1px solid var(--color-border)", borderRadius: 8, padding: 16 }}>
          <h3>Customer</h3>
          <p>{order.shippingAddress?.fullName}</p>
          <p>{order.shippingAddress?.phone}</p>
          <p>{order.shippingAddress?.address}</p>
          <p>{order.shippingAddress?.district} {order.shippingAddress?.city}</p>
          {order.shippingAddress?.notes && <p>Notes: {order.shippingAddress.notes}</p>}
          {order.guestEmail && <p>Email: {order.guestEmail}</p>}
        </div>
        <div style={{ border: "1px solid var(--color-border)", borderRadius: 8, padding: 16 }}>
          <h3>Update</h3>
          <div className="form-group">
            <label>Order Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Payment Status</label>
            <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
              {["pending", "paid", "failed", "refunded"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Payment Reference</label>
            <input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} />
          </div>
          {error && <p style={{ color: "var(--color-danger)", marginBottom: 8 }}>{error}</p>}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            {order.orderStatus !== "cancelled" && (
              <button className="btn btn-outline" onClick={cancel} disabled={saving} style={{ color: "var(--color-danger)" }}>Cancel Order</button>
            )}
          </div>
        </div>
      </div>

      <h2 style={{ marginTop: 32 }}>Items</h2>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
        <thead>
          <tr style={{ borderBottom: "1px solid var(--color-border)", textAlign: "left" }}>
            <th style={{ padding: 8 }}>Product</th>
            <th style={{ padding: 8 }}>Size</th>
            <th style={{ padding: 8 }}>Qty</th>
            <th style={{ padding: 8 }}>Unit Price</th>
            <th style={{ padding: 8 }}>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((it, idx) => (
            <tr key={idx} style={{ borderBottom: "1px solid var(--color-border)" }}>
              <td style={{ padding: 8 }}>{it.productSnapshot?.name}</td>
              <td style={{ padding: 8 }}>{it.variantSize || "-"}</td>
              <td style={{ padding: 8 }}>{it.quantity}</td>
              <td style={{ padding: 8 }}>৳{it.unitPrice}</td>
              <td style={{ padding: 8 }}>৳{it.unitPrice * it.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 16, textAlign: "right" }}>
        <p>Subtotal: ৳{order.subtotal}</p>
        <p>Delivery: ৳{order.deliveryCharge}</p>
        <p style={{ fontWeight: 600, fontSize: "1.2rem" }}>Total: ৳{order.total}</p>
      </div>

      <h3 style={{ marginTop: 24 }}>Status History</h3>
      <ul style={{ marginTop: 8 }}>
        {(order.statusHistory || []).map((h, i) => (
          <li key={i} style={{ fontSize: "0.9rem", color: "var(--color-text-muted)" }}>
            {h.status} — {new Date(h.at).toLocaleString()} {h.note && `(${h.note})`}
          </li>
        ))}
      </ul>
    </div>
  );
}

