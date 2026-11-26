"use client";

import { useCallback, useEffect, useState } from "react";

function formatDate(value) {
  return new Date(value).toLocaleString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ProductApprovalsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/product-approvals");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load approval requests.");
    setRequests(data.requests || []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/product-approvals")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load approval requests.");
        return data.requests || [];
      })
      .then((items) => {
        if (active) setRequests(items);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load approval requests.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function review(requestId, decision) {
    if (decision === "reject" && !window.confirm("Reject this proposed product change?")) return;
    setBusy(requestId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/product-approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: requestId, decision }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to review this request.");
      setNotice(decision === "approve" ? "Product change approved and applied." : "Product change rejected.");
      await load();
    } catch (reviewError) {
      setError(reviewError.message || "Unable to review this request.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">MODERATION</span>
          <h1>Product approvals</h1>
          <p>Review moderator proposals before they change the live catalogue.</p>
        </div>
      </div>

      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      {notice && <p className="admin-inline-notice" role="status">{notice}</p>}

      {loading ? (
        <div className="admin-panel admin-empty-state"><strong>Loading approval requests…</strong></div>
      ) : requests.length === 0 ? (
        <div className="admin-panel admin-empty-state">
          <span className="admin-empty-mark" aria-hidden="true">✓</span>
          <strong>No product changes awaiting review</strong>
          <p>New moderator proposals will appear here.</p>
        </div>
      ) : (
        <div className="approval-request-list">
          {requests.map((request) => (
            <article className="admin-panel approval-request-card" key={request._id}>
              <div className="approval-request-heading">
                <div>
                  <span className="admin-eyebrow">{request.action} request</span>
                  <h2>{request.productName}</h2>
                  <p>By {request.requestedBy?.name || request.requesterEmail} · {formatDate(request.createdAt)}</p>
                </div>
                <span className={`admin-pill approval-status-${request.status}`}>{request.status}</span>
              </div>
              {request.proposedProduct && (
                <details className="approval-proposal-details">
                  <summary>Review proposed product data</summary>
                  <pre>{JSON.stringify(request.proposedProduct, null, 2)}</pre>
                </details>
              )}
              {request.status === "pending" && (
                <div className="admin-form-actions">
                  <button
                    className="admin-button admin-button-primary"
                    onClick={() => review(request._id, "approve")}
                    disabled={Boolean(busy)}
                  >
                    {busy === request._id ? "Applying…" : "Approve & apply"}
                  </button>
                  <button
                    className="admin-button admin-button-danger"
                    onClick={() => review(request._id, "reject")}
                    disabled={Boolean(busy)}
                  >
                    Reject
                  </button>
                </div>
              )}
              {request.status === "processing" && <p className="approval-processing">This request is being reviewed.</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
