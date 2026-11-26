import Link from "next/link";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { getProductBrand, uniqueSorted } from "@/lib/storefrontTaxonomy";

export const metadata = {
  title: "Fragrance Brands — ZAHIR",
  description: "Browse the fragrance brands available from ZAHIR.",
};

export default async function BrandsPage() {
  await connection();
  await connectDB();
  const products = await Product.find({ published: true })
    .select("name brand category images")
    .sort({ brand: 1, name: 1 })
    .lean();
  const brands = uniqueSorted(products.map(getProductBrand));

  return (
    <div className="container section store-shop-page">
      <div className="section-title store-shop-heading">
        <span className="store-eyebrow">Explore the names you love</span>
        <h1>Fragrance brands</h1>
        <p>Browse the brands currently available in the ZAHIR collection.</p>
      </div>
      {brands.length ? (
        <div className="store-brands-grid">
          {brands.map((brand) => {
            const brandProducts = products.filter((product) => getProductBrand(product) === brand);
            return (
              <Link href={`/shop?brand=${encodeURIComponent(brand)}`} className="store-brand-card" key={brand}>
                <span className="store-brand-mark">
                  {brand.slice(0, 1)}
                </span>
                <strong>{brand}</strong>
                <span>{brandProducts.length} {brandProducts.length === 1 ? "fragrance" : "fragrances"} <i aria-hidden="true">→</i></span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="store-shop-state state">
          <h3>Brands are on their way</h3>
          <p>Published fragrances will appear here as the collection grows.</p>
        </div>
      )}
    </div>
  );
}
