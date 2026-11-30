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

      {loading && (
        <div className="flex items-center gap-2 py-4 text-sm opacity-60" role="status">
          <span className="loading loading-spinner loading-sm" /> Loading reviews…
        </div>
      )}
      {loadError && (
        <div className="alert alert-error py-2 text-sm mt-2" role="alert">{loadError}</div>
      )}

      {data && data.reviews.length === 0 && (
        <p className="pdp-review-state opacity-60">No reviews yet. Be the first to share your experience.</p>
      )}

      {data?.reviews?.length > 0 && (
        <div className="pdp-review-list">
          {data.reviews.map((review) => (
            <article className="pdp-review-card card bg-base-100 border border-base-200 shadow-sm mb-4" key={review._id}>
              <div className="card-body py-4 gap-2">
                <div className="pdp-review-meta flex justify-between items-start">
                  <div>
                    <strong>{review.reviewerName}</strong>
                    <span className="badge badge-success badge-xs ml-2">Verified</span>
                  </div>
                  <time className="text-xs opacity-50" dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>
                </div>
                <span role="img" className="pdp-review-card-stars text-warning" aria-label={`${review.rating} out of 5 stars`}>{ratingStars(review.rating)}</span>
                {review.title && <h3 className="font-semibold text-sm">{review.title}</h3>}
                <p className="text-sm opacity-80">{review.comment}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      {data?.userReviewStatus === "pending" && !success && (
        <div className="alert alert-warning py-2 text-sm mt-2" role="status">Your review is awaiting moderator approval.</div>
      )}
      {data?.userReviewStatus === "approved" && !success && (
        <div className="alert alert-success py-2 text-sm mt-2" role="status">You’ve already reviewed this fragrance. Thank you!</div>
      )}
      {data?.userReviewStatus === "rejected" && !success && (
        <div className="alert alert-error py-2 text-sm mt-2" role="status">Your review was not approved for publication. Contact support if you have questions.</div>
      )}
      {success && <div className="alert alert-success py-2 text-sm mt-2" role="status">{success}</div>}
      {data && !data.hasReviewed && !data.canReview && sessionStatus === "unauthenticated" && (
        <p className="pdp-review-access text-sm opacity-70 mt-2">
          <Link href={`/login?callbackUrl=${encodeURIComponent(productUrl(product))}`} className="underline">Sign in</Link> with the account used for your order to leave a verified review.
        </p>
      )}
      {data && !data.hasReviewed && !data.canReview && sessionStatus === "authenticated" && (
        <p className="pdp-review-access text-sm opacity-70 mt-2">You can review this fragrance after an order containing it has been marked delivered.</p>
      )}

      {data?.canReview && (
        <div className="card bg-base-100 border border-base-200 shadow-sm mt-4">
          <form className="card-body gap-4" onSubmit={submitReview}>
            <h3 className="card-title text-base">Share your experience</h3>
            <fieldset className="pdp-review-rating border-0 p-0">
              <legend className="text-sm font-medium mb-2">Your rating</legend>
              <div role="group" aria-label="Choose a rating" className="flex gap-1">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    type="button"
                    key={rating}
                    className={`btn btn-ghost btn-sm text-xl px-1 ${rating <= form.rating ? "text-warning" : "opacity-30"}`}
                    aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
                    aria-pressed={form.rating === rating}
                    onClick={() => setForm((previous) => ({ ...previous, rating }))}
                  >
                    {rating <= form.rating ? "★" : "☆"}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="form-control w-full">
              <div className="label"><span className="label-text font-medium">Review title <span className="opacity-50">(optional)</span></span></div>
              <input className="input input-bordered w-full" maxLength={80} value={form.title} onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))} />
            </label>
            <label className="form-control w-full">
              <div className="label"><span className="label-text font-medium">Your review</span></div>
              <textarea className="textarea textarea-bordered w-full" required minLength={3} maxLength={1200} rows={4} value={form.comment} onChange={(event) => setForm((previous) => ({ ...previous, comment: event.target.value }))} />
            </label>
            {submitError && <div className="alert alert-error py-2 text-sm" role="alert">{submitError}</div>}
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <><span className="loading loading-spinner loading-sm" /> Submitting…</> : "Submit review"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
