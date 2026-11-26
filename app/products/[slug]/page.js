import { connection } from "next/server";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import ProductDetail from "@/components/ProductDetail";
import { getPublishedProductForRoute } from "@/lib/productUrl";

async function loadProduct(slug) {
  await connection();
  await connectDB();
  return getPublishedProductForRoute(Product, slug);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return { title: "Product not found" };

  return {
    title: `${product.name} — ZAHIR`,
    description: product.description || `Buy ${product.name} from ZAHIR.`,
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) notFound();

  const relatedProducts = await Product.find({
    published: true,
    _id: { $ne: product._id },
    $or: [{ category: product.category }, { collection: product.collection }],
  })
    .sort({ createdAt: -1 })
    .limit(4)
    .select("name slug price compareAtPrice images fragranceFamily category stock")
    .lean();

  return (
    <ProductDetail
      product={JSON.parse(JSON.stringify(product))}
      relatedProducts={JSON.parse(JSON.stringify(relatedProducts))}
    />
  );
}
