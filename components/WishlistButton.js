"use client";

import { useWishlist } from "@/contexts/WishlistContext";

export default function WishlistButton({ product, className = "" }) {
  const { isSaved, toggle, loaded } = useWishlist();
  const saved = isSaved(product._id);

  return (
    <button
      type="button"
      className={`wishlist-button${saved ? " is-saved" : ""}${className ? ` ${className}` : ""}`}
      aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
      aria-pressed={saved}
      disabled={!loaded}
      onClick={() => toggle(product)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
      </svg>
    </button>
  );
}
