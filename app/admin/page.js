import Link from "next/link";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import {
  getProductAvailableStock,
  getProductLowStockVariants,
  hasLowStockInventory,
  LOW_STOCK_THRESHOLD,
} from "@/lib/storefrontTaxonomy";

const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

function formatCurrency(amount) {
  return `৳${Number(amount || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminDashboard() {
  await connectDB();

  const now = new Date();
  const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const chartEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const [productCount, orderCount, inventoryProducts, sales, monthlySales, statusCounts, recentOrders] =
    await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      Product.find({ published: true }).select("name stock variants").lean(),
      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Order.aggregate([
        {
          $match: {
            paymentStatus: "paid",
            createdAt: { $gte: chartStart, $lt: chartEnd },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            total: { $sum: "$total" },
          },
        },
      ]),
      Order.aggregate([{ $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select("orderNumber shippingAddress.fullName total paymentStatus orderStatus createdAt")
        .lean(),
    ]);

  const lowStockProducts = inventoryProducts
    .filter(hasLowStockInventory)
    .map((product) => ({ ...product, availableStock: getProductAvailableStock(product) }))
    .sort((a, b) => a.availableStock - b.availableStock);
  const lowStock = lowStockProducts.length;
  const statusTotals = Object.fromEntries(statusCounts.map(({ _id, count }) => [_id, count]));
  const salesByMonth = new Map(
    monthlySales.map(({ _id, total }) => [`${_id.year}-${_id.month}`, total])
  );
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}`;
    return {
      label: date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      total: salesByMonth.get(key) || 0,
    };
  });
  const maxMonthlySales = Math.max(...months.map(({ total }) => total), 0);
  const salesTotal = sales[0]?.total || 0;
  const attentionCount = (statusTotals.pending || 0) + lowStock;

  const metrics = [
    {
      label: "Paid revenue",
      value: formatCurrency(salesTotal),
      detail: "All-time completed payments",
      icon: "৳",
      tone: "gold",
    },
    {
      label: "Total orders",
      value: orderCount.toLocaleString("en-BD"),
      detail: `${(statusTotals.pending || 0).toLocaleString("en-BD")} awaiting action`,
      icon: "01",
      tone: "ink",
    },
    {
      label: "Products",
      value: productCount.toLocaleString("en-BD"),
      detail: `${lowStock.toLocaleString("en-BD")} low-stock published`,
      icon: "02",
      tone: "sage",
    },
    {
      label: "Needs attention",
      value: attentionCount.toLocaleString("en-BD"),
      detail: "Pending orders + low stock",
      icon: "!",
      tone: "rose",
    },
  ];

  return (
    <div className="admin-dashboard">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>Here&apos;s what&apos;s happening with your store.</p>
        </div>
        <div className="admin-heading-actions">
          <Link href="/admin/orders" className="admin-button admin-button-quiet">View orders</Link>
          <Link href="/admin/products/new" className="admin-button admin-button-primary">Add product <span aria-hidden="true">+</span></Link>
        </div>
      </div>

      <section className="admin-metrics" aria-label="Store metrics">
        {metrics.map((metric) => (
          <article className="admin-metric-card" key={metric.label}>
            <div className={`admin-metric-icon tone-${metric.tone}`} aria-hidden="true">{metric.icon}</div>
            <div className="admin-metric-copy">
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
              <small>{metric.detail}</small>
            </div>
          </article>
        ))}
      </section>

      <section className="admin-overview-grid">
        <article className="admin-panel admin-revenue-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">PERFORMANCE</span>
              <h2>Revenue over time</h2>
            </div>
            <span className="admin-panel-period">Last 6 months</span>
          </div>
          <div className="admin-chart-summary">
            <strong>{formatCurrency(months.reduce((sum, month) => sum + month.total, 0))}</strong>
            <span>Paid revenue in this period</span>
          </div>
          <div className="admin-bar-chart" role="img" aria-label="Paid revenue by month for the last six months">
            {months.map(({ label, total }) => {
              const height = maxMonthlySales ? Math.max(5, (total / maxMonthlySales) * 100) : 5;
              return (
                <div className="admin-chart-column" key={label + total}>
                  <span className="admin-chart-value">{total ? formatCurrency(total) : "—"}</span>
                  <div className="admin-chart-track">
                    <div className="admin-chart-bar" style={{ height: `${height}%` }} />
                  </div>
                  <span className="admin-chart-label">{label}</span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="admin-panel admin-pipeline-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">FULFILMENT</span>
              <h2>Order pipeline</h2>
            </div>
            <Link href="/admin/orders" className="admin-text-link">All orders <span aria-hidden="true">→</span></Link>
          </div>
          <div className="admin-pipeline-list">
            {orderStatuses.map((status) => (
              <div className="admin-pipeline-row" key={status}>
                <span className={`admin-status-dot status-${status}`} />
                <span>{status}</span>
                <strong>{(statusTotals[status] || 0).toLocaleString("en-BD")}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="admin-panel admin-inventory-panel">
        <div className="admin-panel-heading">
          <div>
            <span className="admin-eyebrow">INVENTORY ALERT</span>
            <h2>Stock at or below {LOW_STOCK_THRESHOLD} units</h2>
          </div>
          <Link href="/admin/products" className="admin-text-link">Manage products <span aria-hidden="true">→</span></Link>
        </div>
        {lowStockProducts.length ? (
          <div className="admin-inventory-list">
            {lowStockProducts.slice(0, 6).map((product) => {
              const lowStockVariants = getProductLowStockVariants(product);
              const inventoryDetail = product.variants?.length
                ? lowStockVariants.map((variant) => `${variant.size}: ${Math.max(0, Number(variant.stock) || 0)}`).join(" · ")
                : `${product.availableStock} units available`;
              const attentionLabel = product.variants?.length
                ? `${lowStockVariants.length} low-stock size${lowStockVariants.length === 1 ? "" : "s"}`
                : product.availableStock === 0 ? "Out of stock" : `${product.availableStock} left`;

              return (
                <Link className="admin-inventory-item" href={`/admin/products/${product._id}/edit`} key={product._id.toString()}>
                  <span className="admin-inventory-copy">
                    <strong>{product.name}</strong>
                    <small>{inventoryDetail}</small>
                  </span>
                  <span className={`admin-inventory-badge${product.availableStock === 0 ? " is-out" : ""}`}>{attentionLabel}</span>
                  <span className="admin-inventory-action">Update <span aria-hidden="true">→</span></span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="admin-inventory-empty">
            <strong>No stock alerts</strong>
            <p>Every published product has more than {LOW_STOCK_THRESHOLD} units in stock for each available size.</p>
          </div>
        )}
      </section>

      <section className="admin-panel admin-recent-panel">
        <div className="admin-panel-heading">
          <div>
            <span className="admin-eyebrow">LATEST ACTIVITY</span>
            <h2>Recent orders</h2>
          </div>
          <Link href="/admin/orders" className="admin-text-link">See all orders <span aria-hidden="true">→</span></Link>
        </div>
        {recentOrders.length ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="align-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id.toString()}>
                    <td><Link className="admin-order-number" href={`/admin/orders/${order._id}`}>{order.orderNumber}</Link></td>
                    <td>{order.shippingAddress?.fullName || "Guest customer"}</td>
                    <td className="admin-muted-cell">{formatDate(order.createdAt)}</td>
                    <td><span className={`admin-pill payment-${order.paymentStatus}`}>{order.paymentStatus}</span></td>
                    <td><span className={`admin-pill status-pill-${order.orderStatus}`}>{order.orderStatus}</span></td>
                    <td className="align-right admin-amount-cell">{formatCurrency(order.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty-state">
            <span className="admin-empty-mark" aria-hidden="true">✦</span>
            <strong>No orders yet</strong>
            <p>Your new orders will appear here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
