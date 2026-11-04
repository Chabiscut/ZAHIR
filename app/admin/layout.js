import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function AdminLayout({ children }) {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/admin");
  if (session.user.role !== "admin") redirect("/");

  return (
    <div className="container section">
      <div style={{ display: "flex", gap: 24, marginBottom: 24, flexWrap: "wrap" }}>
        <Link href="/admin" className="btn btn-outline">Dashboard</Link>
        <Link href="/admin/products" className="btn btn-outline">Products</Link>
        <Link href="/admin/orders" className="btn btn-outline">Orders</Link>
      </div>
      {children}
    </div>
  );
}
