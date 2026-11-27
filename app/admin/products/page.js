"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ADMIN_PERMISSIONS, hasAdminPermission } from "@/lib/adminPermissions";
import {
  getProductAvailableStock,
  hasLowStockInventory,
  LOW_STOCK_THRESHOLD,
} from "@/lib/storefrontTaxonomy";

function formatCurrency(amount) {
  return `৳${Number(amount || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

export default function AdminProductsPage() {
  const { data: session } = useSession();
  const canCreate = hasAdminPermission(session?.user?.role, ADMIN_PERMISSIONS.PRODUCTS_CREATE);
  const canUpdate = hasAdminPermission(session?.user?.role, ADMIN_PERMISSIONS.PRODUCTS_UPDATE);
  const canDelete = hasAdminPermission(session?.user?.role, ADMIN_PERMISSIONS.PRODUCTS_DELETE);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState("");
  const isModerator = session?.user?.role === "moderator";

  async function load() {
    try {
      const response = await fetch("/api/admin/products");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load products.");
      setProducts(data.products || []);
    } catch (loadError) {
      setError(loadError.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    fetch("/api/admin/products")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load products.");
        return data.products || [];
      })
      .then((items) => {
        if (active) setProducts(items);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  async function remove(id) {
    if (!confirm(isModerator
      ? "Submit a request to delete this product? It will stay live until an admin approves."
      : "Delete this product?")) return;
    setDeleting(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete product.");
      if (response.status === 202) {
        setNotice("Delete proposal submitted. The product will remain visible until an admin approves it.");
        return;
      }
      await load();
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete product.");
    } finally {
      setDeleting("");
    }
  }

  const filtered = products.filter((product) =>
    product.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const publishedCount = products.filter((product) => product.published).length;

  return (
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">CATALOGUE</span>
          <h1>Products</h1>
          <span className="admin-list-count">{products.length} total · {publishedCount} published</span>
        </div>
        {canCreate && <Link href="/admin/products/new" className="admin-button admin-button-primary">Add product <span aria-hidden="true">+</span></Link>}
      </div>

      <div className="admin-list-toolbar">
        <label className="admin-search">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.5" />
            <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            placeholder="Search products"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>

      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      {notice && <p className="admin-inline-notice" role="status">{notice}</p>}

      {loading ? (
        <div className="admin-panel admin-empty-state"><strong>Loading products…</strong></div>
      ) : filtered.length === 0 ? (
        <div className="admin-panel admin-empty-state">
          <span className="admin-empty-mark" aria-hidden="true">✦</span>
          <strong>{search ? "No matching products" : "Your catalogue is ready"}</strong>
          <p>{search ? "Try another product name." : "Add a product to start building your catalogue."}</p>
        </div>
      ) : (
        <div className="admin-panel admin-list-card">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Inventory</th>
                  <th>Visibility</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => {
                  const availableStock = getProductAvailableStock(product);
                  return (
                    <tr key={product._id}>
                      <td>
                        <span className="admin-product-name">{product.name}</span>
                        <small className="admin-product-category">{product.category || "Perfume"}</small>
                      </td>
                      <td className="admin-amount-cell">{formatCurrency(product.price)}</td>
                      <td className={hasLowStockInventory(product) ? "admin-stock-low" : ""}>
                        <span>{availableStock} {availableStock === 1 ? "unit" : "units"}</span>
                        {product.variants?.length > 0 && (
                          <small className="admin-inventory-breakdown" aria-label="Inventory by size">
                            {product.variants.map((variant) => (
                              <span key={variant.size} className={Number(variant.stock) <= LOW_STOCK_THRESHOLD ? "admin-stock-low" : ""}>
                                {variant.size}: {Math.max(0, Number(variant.stock) || 0)}
                              </span>
                            ))}
                          </small>
                        )}
                      </td>
                      <td>
                        <span className={`admin-pill ${product.published ? "product-live" : "product-draft"}`}>
                          {product.published ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td>
                        <div className="admin-product-actions">
                          {canUpdate && <Link className="admin-action-link" href={`/admin/products/${product._id}/edit`}>Edit</Link>}
                          {canDelete && (
                            <button
                              className="admin-action-delete"
                              onClick={() => remove(product._id)}
                              disabled={deleting === product._id}
                            >
                              {deleting === product._id ? "Submitting…" : isModerator ? "Request delete" : "Delete"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
