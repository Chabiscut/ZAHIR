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
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null);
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
    setConfirmDeleteTarget(null);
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

      {error && <div className="alert alert-error py-2 text-sm mb-4" role="alert">{error}</div>}
      {notice && <div className="alert alert-info py-2 text-sm mb-4" role="status">{notice}</div>}

      {loading ? (
        <div className="admin-panel admin-empty-state flex items-center justify-center gap-2">
          <span className="loading loading-spinner loading-sm" />
          <strong>Loading products…</strong>
        </div>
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
                              onClick={() => setConfirmDeleteTarget(product)}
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

      {confirmDeleteTarget && (
        <dialog className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="delete-product-modal-title">
          <div className="modal-box">
            <h3 id="delete-product-modal-title" className="font-bold text-lg">
              {isModerator ? "Request product deletion" : "Delete product"}
            </h3>
            <p className="py-4 text-sm opacity-80">
              {isModerator
                ? `Submit a request to delete "${confirmDeleteTarget.name}"? It will stay live until an admin approves.`
                : `Are you sure you want to delete "${confirmDeleteTarget.name}"? This action cannot be undone.`}
            </p>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDeleteTarget(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-error btn-sm"
                onClick={() => remove(confirmDeleteTarget._id)}
              >
                {isModerator ? "Submit request" : "Delete"}
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button type="button" onClick={() => setConfirmDeleteTarget(null)}>close</button>
          </form>
        </dialog>
      )}
    </div>
  );
}
