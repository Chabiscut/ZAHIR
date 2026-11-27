"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import AddToCart from "@/components/AddToCart";
import ProductReviews from "@/components/ProductReviews";
import ProductRecommendationCard from "@/components/ProductRecommendationCard";
import RecentlyViewedProducts from "@/components/RecentlyViewedProducts";
import WishlistButton from "@/components/WishlistButton";
import { LOW_STOCK_THRESHOLD } from "@/lib/storefrontTaxonomy";

function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 });
}

export default function ProductDetail({ product, relatedProducts }) {
  const images = product.images?.length ? product.images : [];
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantSize, setSelectedVariantSize] = useState(
    product.variants?.find((variant) => variant.stock > 0)?.size || product.variants?.[0]?.size || ""
  );
  const selectedVariant = product.variants?.find((variant) => variant.size === selectedVariantSize) || null;
  const purchasePrice = selectedVariant?.price ?? product.price;
  const availableStock = selectedVariant?.stock ?? product.stock;
  const activeImage = images[selectedImage];
  const inStock = availableStock > 0;
  const stockMessage = !inStock
    ? "Currently out of stock"
    : availableStock <= LOW_STOCK_THRESHOLD
      ? `Only ${availableStock} left — ready to ship`
      : "In stock — ready to ship";
  const notes = [
    { title: "Top notes", detail: product.topNotes },
    { title: "Heart notes", detail: product.middleNotes },
    { title: "Base notes", detail: product.baseNotes },
  ].filter((note) => note.detail?.length);

  return (
    <div className="pdp-page">
      <div className="container">
        <nav className="pdp-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/shop">Fragrances</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <section className="pdp-main">
          <div className="pdp-gallery">
            <div className="pdp-hero-image">
              {activeImage ? (
                <Image
                  src={activeImage.url}
                  alt={activeImage.alt || product.name}
                  fill
                  priority
                  sizes="(max-width: 760px) 100vw, 55vw"
                  unoptimized
                />
              ) : <span className="pdp-image-placeholder">ZAHIR</span>}
              {product.collection === "new" && <span className="pdp-image-badge">New arrival</span>}
            </div>
            {images.length > 1 && (
              <div className="pdp-thumbnails" aria-label="Product images">
                {images.map((image, index) => (
                  <button
                    key={`${image.url}-${index}`}
                    type="button"
                    className={`pdp-thumbnail${selectedImage === index ? " is-selected" : ""}`}
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View image ${index + 1}`}
                    aria-pressed={selectedImage === index}
                  >
                    <Image src={image.url} alt={image.alt || `${product.name}, view ${index + 1}`} fill sizes="76px" unoptimized />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp-product-info">
            <div className="pdp-product-kicker">
              {product.brand && <Link href={`/shop?brand=${encodeURIComponent(product.brand)}`}>{product.brand}</Link>}
              {product.brand && <i aria-hidden="true" />}
              <span>{product.category || "Fragrance"}</span>
              {product.fragranceFamily && <><i aria-hidden="true" />{product.fragranceFamily}</>}
            </div>
            <h1>{product.name}</h1>
            <div className="pdp-product-actions">
              {(product.gender || product.concentration) && <span>{[product.gender, product.concentration].filter(Boolean).join(" · ")}</span>}
              <WishlistButton product={product} className="pdp-wishlist-button" />
            </div>
            <p className="pdp-description">
              {product.description || "Discover this fragrance from the ZAHIR collection."}
            </p>

            <div className="pdp-price-row">
              <strong>৳{formatPrice(purchasePrice)}</strong>
              {!selectedVariant && product.compareAtPrice > purchasePrice && (
                <>
                  <del>৳{formatPrice(product.compareAtPrice)}</del>
                  <span className="pdp-saving">
                    Save {Math.round((1 - product.price / product.compareAtPrice) * 100)}%
                  </span>
                </>
              )}
            </div>
            <p className={`pdp-stock${!inStock ? " is-out" : availableStock <= LOW_STOCK_THRESHOLD ? " is-low" : ""}`}>
              <span aria-hidden="true" />{stockMessage}
            </p>

            {product.variants?.length > 0 && (
              <fieldset className="pdp-size-options">
                <legend>Choose a size</legend>
                <div>
                  {product.variants.map((variant) => (
                    <button
                      type="button"
                      key={variant.size}
                      className={selectedVariantSize === variant.size ? "is-selected" : ""}
                      aria-pressed={selectedVariantSize === variant.size}
                      disabled={variant.stock <= 0}
                      onClick={() => { setSelectedVariantSize(variant.size); setQuantity(1); }}
                    >
                      {variant.size}
                      <small>৳{formatPrice(variant.price)}</small>
                      <small className={`pdp-size-stock${variant.stock <= 0 ? " is-out" : variant.stock <= LOW_STOCK_THRESHOLD ? " is-low" : ""}`}>
                        {variant.stock <= 0 ? "Sold out" : variant.stock <= LOW_STOCK_THRESHOLD ? `${variant.stock} left` : "In stock"}
                      </small>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="pdp-purchase">
              <label className="pdp-quantity">
                <span>Quantity</span>
                <span className="pdp-quantity-control">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity <= 1}>−</button>
                  <input
                    aria-label="Quantity"
                    type="number"
                    min="1"
                    max={availableStock}
                    value={quantity}
                    onChange={(event) => {
                      const next = Number(event.target.value) || 1;
                      setQuantity(Math.min(availableStock || 1, Math.max(1, next)));
                    }}
                    disabled={!inStock}
                  />
                  <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => Math.min(availableStock, value + 1))} disabled={!inStock || quantity >= availableStock}>+</button>
                </span>
              </label>
              <AddToCart product={product} quantity={quantity} variant={selectedVariant} />
            </div>
            <div className="pdp-policies">
              <div><span aria-hidden="true">↗</span><p><strong>Cash on delivery</strong><small>Pay when your order arrives.</small></p></div>
              <div><span aria-hidden="true">⌂</span><p><strong>Delivery across Bangladesh</strong><small>Free delivery in Dhaka over ৳3,000.</small></p></div>
            </div>

            <div className="pdp-accordions">
              <details open={Boolean(notes.length)}>
                <summary>Fragrance notes <span aria-hidden="true">+</span></summary>
                {notes.length ? (
                  <div className="pdp-notes">
                    {notes.map((note) => (
                      <div key={note.title}>
                        <span>{note.title}</span>
                        <p>{note.detail.join(", ")}</p>
                      </div>
                    ))}
                  </div>
                ) : <p className="pdp-detail-copy">Fragrance notes will be added soon.</p>}
              </details>
              <details>
                <summary>Fragrance details <span aria-hidden="true">+</span></summary>
                <dl className="pdp-specifications">
                  <div><dt>Collection</dt><dd>{product.collection || "Signature"}</dd></div>
                  {product.brand && <div><dt>Brand</dt><dd>{product.brand}</dd></div>}
                  {product.gender && <div><dt>For</dt><dd>{product.gender}</dd></div>}
                  {product.season?.length > 0 && <div><dt>Season</dt><dd>{product.season.join(", ")}</dd></div>}
                  {selectedVariant && <div><dt>Size</dt><dd>{selectedVariant.size}</dd></div>}
                  {product.concentration && <div><dt>Concentration</dt><dd>{product.concentration}</dd></div>}
                  {product.longevity && <div><dt>Longevity</dt><dd>{product.longevity}</dd></div>}
                  {product.projection && <div><dt>Projection</dt><dd>{product.projection}</dd></div>}
                </dl>
              </details>
              <details>
                <summary>Shipping &amp; returns <span aria-hidden="true">+</span></summary>
                <p className="pdp-detail-copy">
                  Delivery is available across Bangladesh. See our <Link href="/shipping">shipping policy</Link> and <Link href="/returns">returns policy</Link> for details.
                </p>
              </details>
            </div>
          </div>
        </section>

        <ProductReviews key={product.slug} product={product} />

        {relatedProducts.length > 0 && (
          <section className="pdp-related">
            <div className="pdp-related-heading">
              <div><span className="pdp-section-kicker">THE ZAHIR COLLECTION</span><h2>You may also like</h2></div>
              <Link href="/shop">Explore all fragrances <span aria-hidden="true">→</span></Link>
            </div>
            <div className="pdp-related-grid">
              {relatedProducts.map((item) => <ProductRecommendationCard key={item._id} product={item} />)}
            </div>
          </section>
        )}
        <RecentlyViewedProducts key={product.slug} product={product} />
      </div>
    </div>
  );
}
