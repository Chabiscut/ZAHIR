"use client";

import { useCallback, useEffect, useState } from "react";

const STATUSES = ["pending", "approved", "rejected", "all"];

function formatDate(value) {
  return new Date(value).toLocaleString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ReviewsAdminPage() {
  const [status, setStatus] = useState("pending");
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadReviews = useCallback(async () => {
    const response = await fetch(`/api/admin/reviews?status=${status}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load reviews.");
    setReviews(data.reviews || []);
  }, [status]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/reviews?status=${status}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load reviews.");
        return data.reviews || [];
      })
      .then((items) => {
        if (active) setReviews(items);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load reviews.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [status]);

  async function moderate(reviewId, moderationStatus) {
    if (moderationStatus === "rejected" && !window.confirm("Hide this review from the storefront?")) return;
    setBusy(reviewId);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, moderationStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update review.");
      setNotice(moderationStatus === "approved" ? "Review published." : "Review hidden from the storefront.");
      await loadReviews();
    } catch (moderationError) {
      setError(moderationError.message || "Unable to update review.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">CUSTOMER EXPERIENCES</span>
          <h1>Review moderation</h1>
          <p>Approve verified-purchase reviews before they appear publicly.</p>
        </div>
      </div>

      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      {notice && <p className="admin-inline-notice" role="status">{notice}</p>}

      <div className="admin-filter-row" role="group" aria-label="Filter reviews by moderation status">
        {STATUSES.map((value) => (
          <button
            type="button"
            key={value}
            className={`admin-filter-button${status === value ? " is-active" : ""}`}
            aria-pressed={status === value}
            disabled={status === value}
            onClick={() => {
              setLoading(true);
              setError("");
              setStatus(value);
            }}
          >
            {value}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="admin-panel admin-empty-state"><strong>Loading reviews…</strong></div>
      ) : reviews.length === 0 ? (
        <div className="admin-panel admin-empty-state">
          <span className="admin-empty-mark" aria-hidden="true">✓</span>
          <strong>No {status === "all" ? "" : `${status} `}reviews</strong>
          <p>Verified customer reviews will appear here.</p>
        </div>
      ) : (
        <div className="approval-request-list">
          {reviews.map((review) => (
            <article className="admin-panel approval-request-card" key={review._id}>
              <div className="approval-request-heading">
                <div>
                  <span className="admin-eyebrow">{review.product?.name || "Deleted product"}</span>
                  <h2>{review.title || `${review.rating} / 5 stars`}</h2>
                  <p>{review.reviewerName} · {formatDate(review.createdAt)}</p>
                </div>
                <span className={`admin-pill approval-status-${review.moderationStatus}`}>{review.moderationStatus}</span>
              </div>
              <p className="admin-review-comment">{review.comment}</p>
              <div className="admin-form-actions">
                {review.moderationStatus !== "approved" && (
                  <button
                    type="button"
                    className="admin-button admin-button-primary"
                    onClick={() => moderate(review._id, "approved")}
                    disabled={Boolean(busy)}
                  >
                    {busy === review._id ? "Updating…" : "Approve & publish"}
                  </button>
                )}
                {review.moderationStatus !== "rejected" && (
                  <button
                    type="button"
                    className="admin-button admin-button-danger"
                    onClick={() => moderate(review._id, "rejected")}
                    disabled={Boolean(busy)}
                  >
                    {busy === review._id ? "Updating…" : "Reject / hide"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
