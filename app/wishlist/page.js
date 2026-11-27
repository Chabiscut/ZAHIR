"use client";

import Image from "next/image";
import Link from "next/link";
import { useWishlist } from "@/contexts/WishlistContext";
import { productUrl } from "@/lib/productUrl";
import { getProductAvailableStock } from "@/lib/storefrontTaxonomy";

function price(value) {
  return Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 });
}

export default function WishlistPage() {
  const { items, remove, loaded, error, accountSynced } = useWishlist();

  if (!loaded) {
    return <div className="container section"><div className="state"><h3>Loading your saved fragrances…</h3></div></div>;
  }

  return (
    <div className="container section store-shop-page">
      <div className="section-title store-shop-heading">
        <span className="store-eyebrow">Saved for later</span>
        <h1>Your wishlist</h1>
        <p>{error
          ? error
          : items.length
            ? `${items.length} fragrance${items.length === 1 ? "" : "s"} you love.${accountSynced ? " Synced to your account." : ""}`
            : accountSynced
              ? "Keep the fragrances you love close at hand. Your wishlist is synced to your account."
              : "Keep the fragrances you love close at hand."}</p>
      </div>
      {error ? (
        <div className="store-shop-state state">
          <h3>Your wishlist could not be loaded</h3>
          <p>Refresh the page to retry. Your saved fragrances have not been removed.</p>
          <button type="button" className="store-button" onClick={() => window.location.reload()}>Retry</button>
        </div>
      ) : items.length ? (
        <div className="store-shop-products">
          {items.map((product) => (
            <article className="store-shop-card" key={product._id}>
              <Link href={productUrl(product)} className="store-shop-card-image">
                {product.images?.[0]?.url
                  ? <Image src={product.images[0].url} alt={product.images[0].alt || product.name} fill sizes="(max-width: 640px) 46vw, 22vw" unoptimized />
                  : <span className="store-shop-no-image" aria-hidden="true">Z</span>}
                {getProductAvailableStock(product) <= 0 && <span className="store-shop-stock">Out of stock</span>}
              </Link>
              <button type="button" className="wishlist-button store-card-wishlist is-saved" aria-label={`Remove ${product.name} from wishlist`} onClick={() => remove(product._id)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
              </button>
              <div className="store-shop-card-info">
                <span className="store-product-category">{product.brand || product.fragranceFamily || product.category || "Fragrance"}</span>
                <Link href={productUrl(product)} className="store-shop-card-title">{product.name}</Link>
                <div className="store-product-prices"><strong>৳{price(product.price)}</strong></div>
                <Link href={productUrl(product)} className="store-product-action">View details <span aria-hidden="true">→</span></Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="store-shop-state state">
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart on a fragrance to save it here.</p>
          <Link href="/shop" className="store-button">Explore fragrances <span aria-hidden="true">→</span></Link>
        </div>
      )}
    </div>
  );
}
