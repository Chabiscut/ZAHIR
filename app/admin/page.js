import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";

export default async function AdminDashboard() {
  await connectDB();
  const [productCount, orderCount, pendingOrders, deliveredOrders] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: "pending" }),
    Order.countDocuments({ orderStatus: "delivered" }),
  ]);
  const salesAgg = await Order.aggregate([
    { $match: { paymentStatus: "paid" } },
    { $group: { _id: null, total: { $sum: "$total" } } },
  ]);
  const salesTotal = salesAgg[0]?.total || 0;
  const lowStock = await Product.countDocuments({ stock: { $lte: 5 }, published: true });

  return (
    <div>
      <h1>Admin Dashboard</h1>
      <div className="grid grid-4" style={{ marginTop: 24 }}>
        <div className="feature-card"><h3>Products</h3><p style={{ fontSize: "2rem", fontWeight: 600 }}>{productCount}</p></div>
        <div className="feature-card"><h3>Orders</h3><p style={{ fontSize: "2rem", fontWeight: 600 }}>{orderCount}</p></div>
        <div className="feature-card"><h3>Pending</h3><p style={{ fontSize: "2rem", fontWeight: 600 }}>{pendingOrders}</p></div>
        <div className="feature-card"><h3>Delivered</h3><p style={{ fontSize: "2rem", fontWeight: 600 }}>{deliveredOrders}</p></div>
      </div>
      <div className="grid grid-2" style={{ marginTop: 24 }}>
        <div className="feature-card"><h3>Paid Sales Total</h3><p style={{ fontSize: "2rem", fontWeight: 600 }}>৳{salesTotal}</p></div>
        <div className="feature-card"><h3>Low Stock Alerts (≤5)</h3><p style={{ fontSize: "2rem", fontWeight: 600 }}>{lowStock}</p></div>
      </div>
    </div>
  );
}
