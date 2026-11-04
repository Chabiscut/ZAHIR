"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/products");
    const data = await res.json();
    setProducts(data.products || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function remove(id) {
    if (!confirm("Delete this product?")) return;
    await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    load();
  }

  if (loading) return <div className="state"><h3>Loading...</h3></div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1>Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary">+ New Product</Link>
      </div>
      {products.length === 0 ? (
        <div className="state"><h3>No products yet</h3><p>Create your first product.</p></div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--color-border)", textAlign: "left" }}>
              <th style={{ padding: 8 }}>Name</th>
              <th style={{ padding: 8 }}>Price</th>
              <th style={{ padding: 8 }}>Stock</th>
              <th style={{ padding: 8 }}>Published</th>
              <th style={{ padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                <td style={{ padding: 8 }}>{p.name}</td>
                <td style={{ padding: 8 }}>৳{p.price}</td>
                <td style={{ padding: 8 }}>{p.stock}</td>
                <td style={{ padding: 8 }}>{p.published ? "Yes" : "No"}</td>
                <td style={{ padding: 8 }}>
                  <Link href={`/admin/products/${p._id}/edit`} style={{ marginRight: 12 }}>Edit</Link>
                  <button onClick={() => remove(p._id)} style={{ color: "var(--color-danger)" }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
