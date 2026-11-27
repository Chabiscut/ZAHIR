"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ADMIN_PERMISSIONS, hasAdminPermission } from "@/lib/adminPermissions";

const PAYMENT_METHOD_LABELS = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  nagad: "Nagad",
  bank_transfer: "Bank Transfer",
  gateway: "Online payment",
};

export default function AdminOrderDetailPage() {
  const { data: session } = useSession();
  const canUpdateOrder = hasAdminPermission(session?.user?.role, ADMIN_PERMISSIONS.ORDERS_UPDATE);
  const canVerifyPayment = hasAdminPermission(session?.user?.role, ADMIN_PERMISSIONS.PAYMENTS_VERIFY);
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
    const updates = {};
    if (canUpdateOrder) updates.orderStatus = status;
    if (canVerifyPayment) {
      updates.paymentStatus = paymentStatus;
      updates.paymentReference = paymentReference;
    }
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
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
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">ORDER DETAILS</span>
          <h1>{order.orderNumber}</h1>
          <p>Placed {new Date(order.createdAt).toLocaleDateString("en-BD", { day: "2-digit", month: "long", year: "numeric" })}</p>
        </div>
        <button onClick={() => router.back()} className="admin-button admin-button-quiet" type="button">← Back to orders</button>
      </div>
      <div className="admin-detail-grid">
        <section className="admin-panel admin-detail-panel">
          <div className="admin-panel-heading">
            <div><span className="admin-eyebrow">DELIVERY</span><h2>Customer &amp; address</h2></div>
          </div>
          <div className="admin-customer-details">
            <strong>{order.shippingAddress?.fullName || "Guest customer"}</strong>
            {order.shippingAddress?.phone && <p>{order.shippingAddress.phone}</p>}
            {order.guestEmail && <p>{order.guestEmail}</p>}
            {order.shippingAddress?.address && <p>{order.shippingAddress.address}</p>}
            <p>{[order.shippingAddress?.district, order.shippingAddress?.city].filter(Boolean).join(", ")}</p>
            {order.shippingAddress?.notes && <p className="admin-customer-note">Note: {order.shippingAddress.notes}</p>}
          </div>
        </section>
        <section className="admin-panel admin-detail-panel">
          <div className="admin-panel-heading">
            <div><span className="admin-eyebrow">ORDER MANAGEMENT</span><h2>Update status</h2></div>
          </div>
          {canUpdateOrder && <div className="form-group">
            <label>Order Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>}
          {canVerifyPayment && <>
            <p className="admin-payment-method">
              Payment method: <strong>{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}</strong>
            </p>
            <div className="form-group">
              <label>Payment Status</label>
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                {["pending", "paid", "failed", "refunded"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Customer transaction reference</label>
              <input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} maxLength={100} />
              {order.paymentReferenceSubmittedAt && (
                <small className="admin-payment-submitted">
                  Submitted {new Date(order.paymentReferenceSubmittedAt).toLocaleString("en-BD")}
                </small>
              )}
              {["bkash", "nagad", "bank_transfer"].includes(order.paymentMethod) && (
                <small className="admin-payment-verification-note">
                  Verify the reference with the payment provider before marking this payment as paid.
                </small>
              )}
            </div>
          </>}
          {error && <p className="admin-inline-error" role="alert">{error}</p>}
          {(canUpdateOrder || canVerifyPayment) && <div className="admin-form-actions">
            <button className="admin-button admin-button-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save updates"}</button>
            {canUpdateOrder && order.orderStatus !== "cancelled" && (
              <button className="admin-button admin-button-danger" onClick={cancel} disabled={saving}>Cancel order</button>
            )}
          </div>}
        </section>
      </div>

      <section className="admin-panel admin-list-card admin-order-items">
        <div className="admin-panel-heading">
          <div><span className="admin-eyebrow">FULFILMENT</span><h2>Items ({order.items.length})</h2></div>
        </div>
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr><th>Product</th><th>Size</th><th>Qty</th><th>Unit price</th><th className="align-right">Subtotal</th></tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={index}>
                  <td className="admin-product-name">{item.productSnapshot?.name}</td>
                  <td>{item.variantSize || "—"}</td>
                  <td>{item.quantity}</td>
                  <td>৳{item.unitPrice}</td>
                  <td className="align-right admin-amount-cell">৳{item.unitPrice * item.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-order-total">
          <p><span>Subtotal</span><strong>৳{order.subtotal}</strong></p>
          {order.coupon && <p><span>Coupon ({order.coupon.code})</span><strong>−৳{order.discount}</strong></p>}
          {!order.coupon && order.discount > 0 && <p><span>Discount</span><strong>−৳{order.discount}</strong></p>}
          <p><span>Delivery</span><strong>৳{order.deliveryCharge}</strong></p>
          <p className="admin-order-grand-total"><span>Total</span><strong>৳{order.total}</strong></p>
        </div>
      </section>

      <section className="admin-panel admin-history-panel">
        <div className="admin-panel-heading">
          <div><span className="admin-eyebrow">ACTIVITY</span><h2>Status history</h2></div>
        </div>
        {(order.statusHistory || []).length ? (
          <ol className="admin-history-list">
            {order.statusHistory.map((entry, index) => (
              <li key={`${entry.status}-${entry.at}-${index}`}>
                <span className={`admin-status-dot status-${entry.status}`} />
                <div><strong>{entry.status}</strong><small>{new Date(entry.at).toLocaleString("en-BD")}{entry.note && ` · ${entry.note}`}</small></div>
              </li>
            ))}
          </ol>
        ) : <p className="admin-history-empty">No status changes recorded.</p>}
      </section>
    </div>
  );
}
