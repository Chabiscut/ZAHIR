import { connection } from "next/server";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Link from "next/link";
import AddToCart from "@/components/AddToCart";

export async function generateMetadata({ params }) {
  await connection();
  await connectDB();
  const { slug } = await params;
  const product = await Product.findOne({ slug, published: true }).lean();
  if (!product) return { title: "Product not found" };
  return {
    title: `${product.name} — ZAHIR`,
    description: product.description || `Buy ${product.name} from ZAHIR.`,
  };
}
export default async function ProductPage({ params }) {
  await connection();
  await connectDB();
  const { slug } = await params;
  const product = await Product.findOne({ slug, published: true }).lean();
  if (!product) notFound();

  return (
    <div className="container section">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
        <div>
          {product.images && product.images.length > 0 ? (
            product.images.map((img, i) => (
              <div key={i} style={{ marginBottom: 16, aspectRatio: "4/5", background: "var(--color-bg-2)", borderRadius: "var(--radius-md)", overflow: "hidden" }}>
                <img src={img.url} alt={img.alt || product.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            ))
          ) : (
            <div style={{ aspectRatio: "4/5", background: "var(--color-bg-2)", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-muted)" }}>No image</div>
          )}
        </div>
        <div>
          <h1>{product.name}</h1>
          <p style={{ color: "var(--color-text-muted)", margin: "8px 0 16px" }}>{product.fragranceFamily}</p>
          <div style={{ fontSize: "1.5rem", fontWeight: 600, color: "var(--color-gold-dark)", marginBottom: 16 }}>৳{product.price}</div>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <div style={{ textDecoration: "line-through", color: "var(--color-text-muted)", marginBottom: 16 }}>৳{product.compareAtPrice}</div>
          )}
          <p style={{ marginBottom: 24 }}>{product.description}</p>

          {(product.topNotes?.length || product.middleNotes?.length || product.baseNotes?.length) ? (
            <div style={{ marginBottom: 24 }}>
              <h3>Fragrance Notes</h3>
              {product.topNotes?.length > 0 && <p><strong>Top:</strong> {product.topNotes.join(", ")}</p>}
              {product.middleNotes?.length > 0 && <p><strong>Middle:</strong> {product.middleNotes.join(", ")}</p>}
              {product.baseNotes?.length > 0 && <p><strong>Base:</strong> {product.baseNotes.join(", ")}</p>}
            </div>
          ) : null}

          {product.concentration && <p><strong>Concentration:</strong> {product.concentration}</p>}
          {product.longevity && <p><strong>Longevity:</strong> {product.longevity}</p>}
          {product.projection && <p><strong>Projection:</strong> {product.projection}</p>}

          <div style={{ marginTop: 24 }}>
            <p style={{ marginBottom: 8 }}><strong>Stock:</strong> {product.stock > 0 ? `${product.stock} available` : "Out of stock"}</p>
            <AddToCart product={product} />
          </div>

          <div style={{ marginTop: 32 }}>
            <Link href="/shop" className="btn btn-outline">← Back to Shop</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
