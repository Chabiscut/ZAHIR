"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ADMIN_PERMISSIONS, hasAdminPermission } from "@/lib/adminPermissions";

const EMPTY_FORM = { code: "", type: "percent", value: "", active: true };

function formatDiscount(coupon) {
  return coupon.type === "percent" ? `${coupon.value}% off` : `৳${coupon.value} off`;
}

export default function AdminCouponsPage() {
  const { data: session } = useSession();
  const canManage = hasAdminPermission(session?.user?.role, ADMIN_PERMISSIONS.COUPONS_MANAGE);
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadCoupons() {
    const response = await fetch("/api/admin/coupons");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load coupons.");
    setCoupons(data.coupons || []);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/coupons")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load coupons.");
        if (active) setCoupons(data.coupons || []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load coupons.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId("");
  }

  async function saveCoupon(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(editingId ? `/api/admin/coupons/${editingId}` : "/api/admin/coupons", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, value: Number(form.value) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save coupon.");
      await loadCoupons();
      setNotice(editingId ? "Coupon updated." : "Coupon created.");
      resetForm();
    } catch (saveError) {
      setError(saveError.message || "Unable to save coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(coupon) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/coupons/${coupon._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !coupon.active }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update coupon.");
      setCoupons((current) => current.map((item) => item._id === coupon._id ? data.coupon : item));
      setNotice(`${coupon.code} ${coupon.active ? "deactivated" : "activated"}.`);
    } catch (toggleError) {
      setError(toggleError.message || "Unable to update coupon.");
    }
  }

  async function deleteCoupon(coupon) {
    if (!window.confirm(`Delete ${coupon.code}? Existing orders will keep their saved discount.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/coupons/${coupon._id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete coupon.");
      setCoupons((current) => current.filter((item) => item._id !== coupon._id));
      if (editingId === coupon._id) resetForm();
      setNotice(`${coupon.code} deleted.`);
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete coupon.");
    }
  }

  function editCoupon(coupon) {
    setEditingId(coupon._id);
    setForm({ code: coupon.code, type: coupon.type, value: String(coupon.value), active: coupon.active });
    setError("");
    setNotice("");
  }

  return (
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">MARKETING</span>
          <h1>Coupons</h1>
          <span className="admin-list-count">{coupons.length} {coupons.length === 1 ? "coupon" : "coupons"}</span>
        </div>
      </div>

      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      {notice && <p className="admin-inline-notice" role="status">{notice}</p>}

      {canManage && (
        <form className="admin-panel admin-form-panel coupon-admin-form" onSubmit={saveCoupon}>
          <div className="admin-form-section">
            <h2>{editingId ? `Edit ${form.code}` : "Create a coupon"}</h2>
            <div className="admin-form-grid">
              <div className="form-group">
                <label htmlFor="coupon-code">Code</label>
                <input
                  id="coupon-code"
                  value={form.code}
                  onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))}
                  maxLength={32}
                  pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="coupon-type">Discount type</label>
                <select
                  id="coupon-type"
                  value={form.type}
                  onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
                >
                  <option value="percent">Percentage</option>
                  <option value="fixed">Fixed amount (৳)</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="coupon-value">{form.type === "percent" ? "Percentage off" : "Amount off (৳)"}</label>
                <input
                  id="coupon-value"
                  type="number"
                  min="1"
                  max={form.type === "percent" ? "100" : "1000000"}
                  step="1"
                  value={form.value}
                  onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))}
                  required
                />
              </div>
              <label className="coupon-active-control">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                />
                Active and available at checkout
              </label>
            </div>
            <div className="admin-form-actions">
              <button className="admin-button admin-button-primary" type="submit" disabled={saving}>
                {saving ? "Saving…" : editingId ? "Save changes" : "Create coupon"}
              </button>
              {editingId && <button className="admin-button admin-button-quiet" type="button" onClick={resetForm}>Cancel edit</button>}
            </div>
            <p className="coupon-admin-help">Codes apply to the merchandise subtotal before delivery. Percentage discounts are capped at 100%; no usage limit or expiry is set.</p>
          </div>
        </form>
      )}

      {loading ? (
        <div className="admin-panel admin-empty-state"><strong>Loading coupons…</strong></div>
      ) : coupons.length === 0 ? (
        <div className="admin-panel admin-empty-state">
          <strong>No coupons yet</strong>
          <p>Create a coupon above to let customers apply a discount at checkout.</p>
        </div>
      ) : (
        <div className="admin-panel admin-list-card">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr><th>Code</th><th>Discount</th><th>Status</th>{canManage && <th aria-label="Actions" />}</tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon._id}>
                    <td className="admin-product-name">{coupon.code}</td>
                    <td>{formatDiscount(coupon)}</td>
                    <td><span className={`admin-pill ${coupon.active ? "product-live" : "product-draft"}`}>{coupon.active ? "Active" : "Inactive"}</span></td>
                    {canManage && (
                      <td>
                        <div className="admin-product-actions">
                          <button className="admin-action-link" type="button" onClick={() => editCoupon(coupon)}>Edit</button>
                          <button className="admin-action-link" type="button" onClick={() => toggleActive(coupon)}>{coupon.active ? "Deactivate" : "Activate"}</button>
                          <button className="admin-action-delete" type="button" onClick={() => deleteCoupon(coupon)}>Delete</button>
                        </div>
                      </td>
                    )}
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
