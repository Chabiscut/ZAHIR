"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/admin/orders").then((r) => r.json()).then((d) => {
      setOrders(d.orders || []);
      setLoading(false);
    });
  }, []);

  const filtered = filter === "all" ? orders : orders.filter((o) => o.orderStatus === filter);

  if (loading) return <div className="state"><h3>Loading...</h3></div>;

  return (
    <div>
      <h1>Orders</h1>
      <div style={{ margin: "16px 0", display: "flex", gap: 8, flexWrap: "wrap" }}>
        {["all", "pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map((s) => (
          <button key={s} className="btn btn-outline" onClick={() => setFilter(s)} style={{ padding: "6px 12px", fontSize: "0.8rem", background: filter === s ? "var(--color-text)" : undefined, color: filter === s ? "var(--color-bg)" : undefined }}>
            {s}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="state"><h3>No orders</h3></div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--color-border)", textAlign: "left" }}>
              <th style={{ padding: 8 }}>Order #</th>
              <th style={{ padding: 8 }}>Customer</th>
              <th style={{ padding: 8 }}>Total</th>
              <th style={{ padding: 8 }}>Payment</th>
              <th style={{ padding: 8 }}>Status</th>
              <th style={{ padding: 8 }}>Date</th>
              <th style={{ padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o._id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                <td style={{ padding: 8 }}>{o.orderNumber}</td>
                <td style={{ padding: 8 }}>{o.shippingAddress?.fullName}</td>
                <td style={{ padding: 8 }}>৳{o.total}</td>
                <td style={{ padding: 8 }}>{o.paymentStatus}</td>
                <td style={{ padding: 8 }}>{o.orderStatus}</td>
                <td style={{ padding: 8, fontSize: "0.85rem" }}>{new Date(o.createdAt).toLocaleDateString()}</td>
                <td style={{ padding: 8 }}><Link href={`/admin/orders/${o._id}`}>View</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
