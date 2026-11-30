"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const filters = ["all", "pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

function formatCurrency(amount) {
  return `৳${Number(amount || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/orders")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load orders.");
        if (active) setOrders(data.orders || []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const filtered = filter === "all" ? orders : orders.filter((order) => order.orderStatus === filter);

  if (loading) {
    return (
      <div className="admin-empty-state flex items-center justify-center gap-2">
        <span className="loading loading-spinner loading-sm" />
        <strong>Loading orders…</strong>
      </div>
    );
  }

  return (
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">FULFILMENT</span>
          <h1>Orders</h1>
          <span className="admin-list-count">{filtered.length} {filtered.length === 1 ? "order" : "orders"}{filter !== "all" ? ` · ${filter}` : " in your store"}</span>
        </div>
        <Link href="/admin/products" className="admin-button admin-button-quiet">Manage products <span aria-hidden="true">→</span></Link>
      </div>

      <div className="admin-filter-row" aria-label="Filter orders by status">
        {filters.map((status) => (
          <button
            key={status}
            className={`admin-filter-button${filter === status ? " is-active" : ""}`}
            onClick={() => setFilter(status)}
            aria-pressed={filter === status}
          >
            {status === "all" ? "All orders" : status}
          </button>
        ))}
      </div>

      {error ? (
        <div className="admin-panel admin-empty-state" role="alert">
          <strong>Orders couldn&apos;t be loaded</strong>
          <p>{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-panel admin-empty-state">
          <span className="admin-empty-mark" aria-hidden="true">✦</span>
          <strong>{filter === "all" ? "No orders yet" : `No ${filter} orders`}</strong>
          <p>New orders will appear here when customers check out.</p>
        </div>
      ) : (
        <div className="admin-panel admin-list-card">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order._id}>
                    <td><Link className="admin-order-number" href={`/admin/orders/${order._id}`}>{order.orderNumber}</Link></td>
                    <td>{order.shippingAddress?.fullName || "Guest customer"}</td>
                    <td className="admin-amount-cell">{formatCurrency(order.total)}</td>
                    <td><span className={`admin-pill payment-${order.paymentStatus}`}>{order.paymentStatus}</span></td>
                    <td><span className={`admin-pill status-pill-${order.orderStatus}`}>{order.orderStatus}</span></td>
                    <td className="admin-muted-cell">{new Date(order.createdAt).toLocaleDateString("en-BD", { day: "2-digit", month: "short", year: "numeric" })}</td>
                    <td><Link className="admin-action-link" href={`/admin/orders/${order._id}`}>Details <span aria-hidden="true">→</span></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
