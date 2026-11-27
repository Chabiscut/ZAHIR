"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { productUrl } from "@/lib/productUrl";

const EMPTY_REVIEW = { rating: 5, title: "", comment: "" };

function formatReviewDate(value) {
  return new Date(value).toLocaleDateString("en-BD", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ratingStars(rating) {
  return `${"★".repeat(rating)}${"☆".repeat(5 - rating)}`;
}

export default function ProductReviews({ product }) {
  const { data: session, status: sessionStatus } = useSession();
  const [reviewState, setReviewState] = useState({ key: "", data: null, error: "" });
  const [form, setForm] = useState(EMPTY_REVIEW);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const endpoint = `/api/products/${encodeURIComponent(product.slug)}/reviews`;
  const requestKey = `${endpoint}:${sessionStatus}:${session?.user?.id || ""}:${refreshKey}`;
  const isCurrentState = reviewState.key === requestKey;
  const data = isCurrentState ? reviewState.data : null;
  const loading = !isCurrentState;
  const loadError = isCurrentState ? reviewState.error : "";

  useEffect(() => {
    const controller = new AbortController();

    fetch(endpoint, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || result.error) throw new Error(result.error || "Failed to load reviews.");
        return result;
      })
      .then((result) => setReviewState({ key: requestKey, data: result, error: "" }))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setReviewState({ key: requestKey, data: null, error: error.message || "Failed to load reviews." });
        }
      });

    return () => controller.abort();
  }, [endpoint, requestKey]);

  async function submitReview(event) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    setSuccess("");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok || result.error) throw new Error(result.error || "Failed to submit your review.");

      setForm(EMPTY_REVIEW);
      setSuccess("Thanks for sharing your experience. Your review will appear after moderator approval.");
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setSubmitError(error.message || "Failed to submit your review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="pdp-reviews" aria-labelledby="pdp-reviews-title">
      <div className="pdp-reviews-heading">
        <div>
          <span className="pdp-section-kicker">CUSTOMER EXPERIENCES</span>
          <h2 id="pdp-reviews-title">Fragrance reviews</h2>
        </div>
        {data && (
          <div className="pdp-review-summary">
            <strong>{data.reviewCount ? data.averageRating.toFixed(1) : "—"}</strong>
            <span role="img" aria-label={`${data.reviewCount ? data.averageRating : 0} out of 5 stars`} className="pdp-review-stars">
              {ratingStars(Math.round(data.averageRating))}
            </span>
            <small>{data.reviewCount} {data.reviewCount === 1 ? "review" : "reviews"}</small>
          </div>
        )}
      </div>

      {loading && <p className="pdp-review-state" role="status">Loading reviews…</p>}
      {loadError && <p className="pdp-review-error" role="alert">{loadError}</p>}

      {data && data.reviews.length === 0 && <p className="pdp-review-state">No reviews yet.</p>}

      {data?.reviews?.length > 0 && (
        <div className="pdp-review-list">
          {data.reviews.map((review) => (
            <article className="pdp-review-card" key={review._id}>
              <div className="pdp-review-meta">
                <div>
                  <strong>{review.reviewerName}</strong>
                  <span className="pdp-review-verified">Verified purchase</span>
                </div>
                <time dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>
              </div>
              <span role="img" className="pdp-review-card-stars" aria-label={`${review.rating} out of 5 stars`}>{ratingStars(review.rating)}</span>
              {review.title && <h3>{review.title}</h3>}
              <p>{review.comment}</p>
            </article>
          ))}
        </div>
      )}

      {data?.userReviewStatus === "pending" && !success && <p className="pdp-review-notice" role="status">Your review is awaiting moderator approval.</p>}
      {data?.userReviewStatus === "approved" && !success && <p className="pdp-review-notice" role="status">You’ve already reviewed this fragrance. Thank you!</p>}
      {data?.userReviewStatus === "rejected" && !success && <p className="pdp-review-error" role="status">Your review was not approved for publication. Contact support if you have questions.</p>}
      {success && <p className="pdp-review-notice" role="status">{success}</p>}
      {data && !data.hasReviewed && !data.canReview && sessionStatus === "unauthenticated" && (
        <p className="pdp-review-access">
          <Link href={`/login?callbackUrl=${encodeURIComponent(productUrl(product))}`}>Sign in</Link> with the account used for your order to leave a verified review.
        </p>
      )}
      {data && !data.hasReviewed && !data.canReview && sessionStatus === "authenticated" && (
        <p className="pdp-review-access">You can review this fragrance after an order containing it has been marked delivered.</p>
      )}

      {data?.canReview && (
        <form className="pdp-review-form" onSubmit={submitReview}>
          <h3>Share your experience</h3>
          <fieldset className="pdp-review-rating">
            <legend>Your rating</legend>
            <div role="group" aria-label="Choose a rating">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  type="button"
                  key={rating}
                  className={rating <= form.rating ? "is-filled" : ""}
                  aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
                  aria-pressed={form.rating === rating}
                  onClick={() => setForm((previous) => ({ ...previous, rating }))}
                >
                  {rating <= form.rating ? "★" : "☆"}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            Review title <span>(optional)</span>
            <input maxLength={80} value={form.title} onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))} />
          </label>
          <label>
            Your review
            <textarea required minLength={3} maxLength={1200} rows={4} value={form.comment} onChange={(event) => setForm((previous) => ({ ...previous, comment: event.target.value }))} />
          </label>
          {submitError && <p className="pdp-review-error" role="alert">{submitError}</p>}
          <button type="submit" className="pdp-review-submit" disabled={submitting}>
            {submitting ? "Submitting…" : "Submit review"}
          </button>
        </form>
      )}
    </section>
  );
}
