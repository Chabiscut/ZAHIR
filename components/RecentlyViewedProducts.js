"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProductRecommendationCard from "@/components/ProductRecommendationCard";

const STORAGE_KEY = "zahir:recently-viewed";
const MAX_RECENT_PRODUCTS = 6;

export default function RecentlyViewedProducts({ product }) {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadRecentlyViewed() {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        const parsed = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(parsed) || parsed.some((slug) => typeof slug !== "string")) {
          throw new Error("Recently viewed history is invalid.");
        }

        const previousSlugs = [...new Set(
          parsed.map((slug) => slug.trim()).filter((slug) => slug && slug !== product.slug)
        )]
          .slice(0, MAX_RECENT_PRODUCTS - 1);
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify([product.slug, ...previousSlugs])
        );

        if (previousSlugs.length === 0) {
          if (active) setProducts([]);
          return;
        }

        const query = new URLSearchParams({
          slugs: previousSlugs.join(","),
          limit: String(MAX_RECENT_PRODUCTS - 1),
        });
        const response = await fetch(`/api/products?${query}`, { signal: controller.signal });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error || "Failed to fetch recently viewed products.");
        }

        const productsBySlug = new Map(payload.products.map((item) => [item.slug, item]));
        if (active) {
          setProducts(previousSlugs.map((slug) => productsBySlug.get(slug)).filter(Boolean));
        }
      } catch (loadError) {
        if (active && loadError.name !== "AbortError") {
          setError("Recently viewed fragrances could not be loaded. Refresh to try again.");
        }
      }
    }

    loadRecentlyViewed();
    return () => {
      active = false;
      controller.abort();
    };
  }, [product.slug]);

  if (!products.length && !error) return null;

  return (
    <section className="pdp-related" aria-labelledby="recently-viewed-heading">
      <div className="pdp-related-heading">
        <div>
          <span className="pdp-section-kicker">YOUR BROWSING HISTORY</span>
          <h2 id="recently-viewed-heading">Recently viewed</h2>
        </div>
        <Link href="/shop">Explore all fragrances <span aria-hidden="true">→</span></Link>
      </div>
      {error ? (
        <p className="pdp-detail-copy" role="status">{error}</p>
      ) : (
        <div className="pdp-related-grid">
          {products.map((item) => (
            <ProductRecommendationCard key={item.slug} product={item} />
          ))}
        </div>
      )}
    </section>
  );
}
