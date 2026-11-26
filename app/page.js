import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import { productUrl } from "@/lib/productUrl";
import { getProductAvailableStock, getProductBrand, getProductGender, uniqueSorted } from "@/lib/storefrontTaxonomy";
import WishlistButton from "@/components/WishlistButton";

async function getHomeData() {
  await connection();
  try {
    await connectDB();
    const products = await Product.find({ published: true })
      .sort({ createdAt: -1 })
      .limit(96)
      .select("name slug price compareAtPrice images fragranceFamily category brand gender season stock collection variants createdAt")
      .lean();
    const sales = await Order.aggregate([
      { $match: { orderStatus: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", unitsSold: { $sum: "$items.quantity" } } },
      { $sort: { unitsSold: -1 } },
      { $limit: 8 },
    ]);
    const productsById = new Map(products.map((product) => [String(product._id), product]));
    const topSellers = sales.map((sale) => productsById.get(String(sale._id))).filter(Boolean).slice(0, 4);
    return {
      newArrivals: JSON.parse(JSON.stringify(products.slice(0, 4))),
      topSellers: JSON.parse(JSON.stringify(topSellers)),
      brands: uniqueSorted(products.map(getProductBrand)),
      categories: uniqueSorted(products.map((product) => product.category)),
      genders: uniqueSorted(products.map(getProductGender)),
      unavailable: false,
    };
  } catch (error) {
    console.error("home catalogue error:", error);
    return { newArrivals: [], topSellers: [], brands: [], categories: [], genders: [], unavailable: true };
  }
}

function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 });
}

function ProductCard({ product }) {
  const image = product.images?.[0];
  const hasDiscount = product.compareAtPrice > product.price;

  return (
    <article className="store-product-card">
      <Link href={productUrl(product)} className="store-product-image">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt || product.name}
            fill
            sizes="(max-width: 640px) 46vw, (max-width: 1000px) 30vw, 22vw"
            unoptimized
          />
        ) : <span className="store-product-placeholder" aria-hidden="true">Z</span>}
        {hasDiscount && <span className="store-product-sale">Save {Math.round((1 - product.price / product.compareAtPrice) * 100)}%</span>}
        {getProductAvailableStock(product) <= 0 && <span className="store-product-stock">Out of stock</span>}
      </Link>
      <WishlistButton product={product} className="store-card-wishlist" />
      <div className="store-product-info">
        <span className="store-product-category">{product.brand || product.fragranceFamily || product.category || "Fragrance"}</span>
        <Link href={productUrl(product)} className="store-home-product-name">{product.name}</Link>
        <div className="store-product-prices">
          <strong>৳{formatPrice(product.price)}</strong>
          {hasDiscount && <del>৳{formatPrice(product.compareAtPrice)}</del>}
        </div>
        <Link href={productUrl(product)} className="store-product-action">{getProductAvailableStock(product) > 0 ? "View fragrance" : "See details"} <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}

function ProductShelf({ title, eyebrow, products, emptyCopy, link }) {
  const soloProduct = products.length === 1;
  return (
    <section className={`store-collection store-collection-${title.toLowerCase().replaceAll(" ", "-")}${soloProduct ? " store-collection-solo" : ""}`}>
      <div className="store-section-heading">
        <div><span className="store-eyebrow">{eyebrow}</span><h2>{title}</h2></div>
        <Link href={link} className="store-view-all">View all <span aria-hidden="true">→</span></Link>
      </div>
      {products.length ? (
        <div className="store-product-grid">
          {products.map((product) => <ProductCard key={product._id} product={product} />)}
          {soloProduct && (
            <aside className="store-shelf-story">
              <span className="store-shelf-story-mark" aria-hidden="true">Z</span>
              <span className="store-eyebrow">The ZAHIR edit</span>
              <h3>A fragrance<br />for your next chapter.</h3>
              <p>Browse the collection by brand, explore a new arrival, or save a scent for later.</p>
              <div>
                <Link href="/brands">Discover brands <span aria-hidden="true">→</span></Link>
                <Link href="/shop">Explore all fragrances <span aria-hidden="true">→</span></Link>
              </div>
            </aside>
          )}
        </div>
      ) : (
        <div className="store-empty store-empty-featured">
          <div>
            <span className="store-eyebrow">The collection is always evolving</span>
            <h3>Good things take time.</h3>
            <p>{emptyCopy}</p>
            <div className="store-empty-actions">
              <Link href="/shop">Browse fragrances <span aria-hidden="true">→</span></Link>
              <Link href="/brands">Explore brands <span aria-hidden="true">→</span></Link>
            </div>
          </div>
          <span className="store-empty-mark" aria-hidden="true">Z</span>
        </div>
      )}
    </section>
  );
}

export default async function Home() {
  const { newArrivals, topSellers, brands, categories, genders, unavailable } = await getHomeData();
  const featuredImage = newArrivals[0]?.images?.[0];
  const featuredProductUrl = newArrivals[0] ? productUrl(newArrivals[0]) : "/shop";
  const categoryLinks = [
    { label: "Perfume", href: "/shop?category=Perfume", mark: "P" },
    { label: "Gift Set", href: "/shop?category=Gift%20Set", mark: "G" },
    { label: "Body Mist", href: "/shop?category=Body%20Mist", mark: "B" },
    { label: "Candle", href: "/shop?category=Candle", mark: "C" },
    { label: "Perfume Oil", href: "/shop?category=Perfume%20Oil", mark: "O" },
    ...genders.map((gender) => ({ label: `${gender} fragrances`, href: `/shop?gender=${encodeURIComponent(gender)}`, mark: gender.slice(0, 1) })),
    ...categories.map((category) => ({ label: category, href: `/shop?category=${encodeURIComponent(category)}`, mark: category.slice(0, 1) })),
    { label: "All products", href: "/shop", mark: "Z" },
  ].filter((item, index, list) => list.findIndex((other) => other.label.toLowerCase() === item.label.toLowerCase()) === index);

  return (
    <div className="store-home">
      <section className="store-hero">
        <div className="store-hero-copy">
          <span className="store-eyebrow">A little something, just for you</span>
          <h1>Find your<br />signature <em>scent.</em></h1>
          <p>Explore fragrances for every mood, moment, and memory.</p>
          <div className="store-hero-actions">
            <Link href="/shop" className="store-button">Shop all fragrances <span aria-hidden="true">→</span></Link>
            <span>Thoughtfully chosen. Delivered across Bangladesh.</span>
          </div>
        </div>
        <div className={`store-hero-art${featuredImage ? " store-hero-art-photo" : ""}`} aria-label="Featured fragrance from the ZAHIR collection">
          {featuredImage ? (
            <>
              <Link href={featuredProductUrl} className="store-hero-photo-link" aria-label="Explore the featured fragrance">
                <Image src={featuredImage.url} alt={featuredImage.alt || newArrivals[0].name} fill priority sizes="(max-width: 640px) 48vw, 45vw" unoptimized />
              </Link>
              <span className="store-hero-photo-caption">THE FRAGRANCE EDIT <i aria-hidden="true">✳</i></span>
            </>
          ) : (
            <>
          <span className="store-hero-orbit store-hero-orbit-one" />
          <span className="store-hero-orbit store-hero-orbit-two" />
          <div className="store-hero-bottle">
            <span className="store-bottle-cap" />
            <span className="store-bottle-neck" />
            <span className="store-bottle-glass"><span>ZAHIR<small>EAU DE PARFUM</small></span></span>
          </div>
            </>
          )}
        </div>
      </section>

      <section className="store-benefits" aria-label="Shopping benefits">
        <div><span aria-hidden="true">✦</span><p>Authentic fragrances</p></div>
        <div><span aria-hidden="true">⌖</span><p>Delivery across Bangladesh</p></div>
        <div><span aria-hidden="true">৳</span><p>Cash on delivery available</p></div>
      </section>

      {categoryLinks.length > 0 && (
        <section className="store-quick-categories">
          <div className="store-section-heading">
            <div><span className="store-eyebrow">Made for every kind of you</span><h2>Shop by category</h2></div>
            <Link href="/shop" className="store-view-all">All categories <span aria-hidden="true">→</span></Link>
          </div>
          <div className={`store-category-grid${categoryLinks.length === 1 ? " store-category-grid-solo" : ""}`}>
            {categoryLinks.map((category, index) => (
              <Link href={category.href} key={category.label} className={`store-category-card store-category-card-${index % 6}`}>
                <span aria-hidden="true">{category.mark}</span>
                <strong>{category.label}</strong>
                <small>{category.label === "All products" ? "Explore the complete ZAHIR collection." : `Discover fragrances in ${category.label.toLowerCase()}.`}</small>
                <i aria-hidden="true">→</i>
              </Link>
            ))}
          </div>
        </section>
      )}

      {unavailable && <p className="store-catalog-error" role="alert">We couldn’t load the fragrance catalogue. Please try again in a moment.</p>}

      <ProductShelf title="New arrivals" eyebrow="Just added to the collection" products={newArrivals} emptyCopy={unavailable ? "The latest fragrances are taking a moment to load." : "New fragrances will appear here as they join the collection."} link="/shop?sort=newest" />
      <ProductShelf title="Top sellers" eyebrow="Loved by fragrance fans" products={topSellers} emptyCopy={unavailable ? "Our customer favourites are taking a moment to load." : "Our customer favourites will appear here as orders come in."} link="/shop?sort=top-selling" />

      {brands.length > 0 && (
        <section className="store-brands-section">
          <div className="store-section-heading">
            <div><span className="store-eyebrow">Discover a name you know</span><h2>Shop by brand</h2></div>
            <Link href="/brands" className="store-view-all">All brands <span aria-hidden="true">→</span></Link>
          </div>
          <div className="store-brand-strip">
            {brands.slice(0, 8).map((brand) => <Link href={`/shop?brand=${encodeURIComponent(brand)}`} key={brand}><span>{brand.slice(0, 1)}</span>{brand}</Link>)}
          </div>
        </section>
      )}

      <section className="store-price-finder">
        <div><span className="store-eyebrow">A fragrance for every budget</span><h2>Find your price point</h2></div>
        <div className="store-price-links">
          <Link href="/shop?maxPrice=1999">Under ৳2,000 <span aria-hidden="true">→</span></Link>
          <Link href="/shop?minPrice=2000&maxPrice=4999">৳2,000–৳4,999 <span aria-hidden="true">→</span></Link>
          <Link href="/shop?minPrice=5000&maxPrice=9999">৳5,000–৳9,999 <span aria-hidden="true">→</span></Link>
          <Link href="/shop?minPrice=10000">৳10,000 and above <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="store-promo">
        <div>
          <span className="store-eyebrow">Make it a gift</span>
          <h2>A scent they’ll<br />remember.</h2>
          <p>Find a thoughtful fragrance for someone who deserves something special.</p>
          <Link href="/shop" className="store-button store-button-light">Explore fragrances <span aria-hidden="true">→</span></Link>
        </div>
        <div className="store-promo-mark" aria-hidden="true">Z<span>.</span></div>
      </section>

      <section className="store-faq" id="faq">
        <div className="store-section-heading">
          <div><span className="store-eyebrow">Here to help</span><h2>Frequently asked questions</h2></div>
          <Link href="/contact" className="store-view-all">Get in touch <span aria-hidden="true">→</span></Link>
        </div>
        <details><summary>Where do you deliver? <span aria-hidden="true">+</span></summary><p>We deliver fragrance orders across Bangladesh.</p></details>
        <details><summary>How much does delivery cost? <span aria-hidden="true">+</span></summary><p>Delivery is ৳60. Orders of ৳3,000 or more qualify for free delivery.</p></details>
        <details><summary>Which payment methods can I use? <span aria-hidden="true">+</span></summary><p>Cash on delivery is available. Checkout also lists manual bKash, Nagad, and bank transfer options with payment instructions.</p></details>
        <details><summary>How do I save fragrances for later? <span aria-hidden="true">+</span></summary><p>Use the heart on a product card or product page. Your saved fragrances are available from the wishlist in this browser.</p></details>
      </section>
    </div>
  );
}
