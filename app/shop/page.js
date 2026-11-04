"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function ShopPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [collection, setCollection] = useState("all");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (collection !== "all") params.set("collection", collection);
    params.set("sort", sort);
    fetch(`/api/products?${params.toString()}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setProducts(data.products || []);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError("Failed to load products.");
      })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [q, collection, sort]);

  return (
    <div className="container section">
      <div className="section-title">
        <h2>Shop Fragrances</h2>
        <p>Browse our collection of premium perfumes.</p>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 32 }}>
        <input
          placeholder="Search by name..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1, minWidth: 200, padding: "10px 12px", border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)" }}
        />
        <select value={collection} onChange={(e) => setCollection(e.target.value)} style={{ padding: "10px 12px", border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)" }}>
          <option value="all">All collections</option>
          <option value="new">New arrivals</option>
          <option value="bestsellers">Bestsellers</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ padding: "10px 12px", border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)" }}>
          <option value="newest">Newest</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {loading && <div className="state"><h3>Loading...</h3></div>}
      {error && <div className="state"><h3>Error</h3><p>{error}</p></div>}
      {!loading && !error && products.length === 0 && (
        <div className="state">
          <h3>No products found</h3>
          <p>Try a different search or check back soon.</p>
        </div>
      )}
      {!loading && !error && products.length > 0 && (
        <div className="grid grid-4">
          {products.map((p) => (
            <Link key={p._id} href={`/products/${p.slug}`} className="product-card">
              <div className="product-card-image">
                {p.images && p.images[0] ? (
                  <img src={p.images[0].url} alt={p.name} />
                ) : (
                  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-muted)" }}>No image</div>
                )}
              </div>
              <div className="product-card-body">
                <div className="product-card-name">{p.name}</div>
                <div className="product-card-meta">{p.fragranceFamily || p.category}</div>
                <div className="product-card-price">৳{p.price}</div>
                {p.stock <= 0 && <span className="badge">Out of stock</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
