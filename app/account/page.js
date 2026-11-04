import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/account");

  await connectDB();
  const dbUser = await User.findOne({ email: session.user.email }).lean();
  const orders = dbUser ? await Order.find({ user: dbUser._id }).sort({ createdAt: -1 }).lean() : [];

  return (
    <div className="container section">
      <h1>My Account</h1>
      <div style={{ marginTop: 16, marginBottom: 32 }}>
        <p><strong>Name:</strong> {session.user.name}</p>
        <p><strong>Email:</strong> {session.user.email}</p>
        <p><strong>Role:</strong> {session.user.role}</p>
      </div>
      <h2>Order History</h2>
      {orders.length === 0 ? (
        <div className="state"><h3>No orders yet</h3></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
          {orders.map((o) => (
            <div key={o._id} style={{ border: "1px solid var(--color-border)", borderRadius: 8, padding: 16 }}>
              <p><strong>Order:</strong> {o.orderNumber}</p>
              <p><strong>Status:</strong> {o.orderStatus}</p>
              <p><strong>Payment:</strong> {o.paymentStatus}</p>
              <p><strong>Total:</strong> ৳{o.total}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
