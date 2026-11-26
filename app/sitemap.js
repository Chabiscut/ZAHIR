import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { productUrl } from "@/lib/productUrl";

export default async function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const staticUrls = [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    await connectDB();
    const products = await Product.find({ published: true }).select("name updatedAt").lean();
    const productUrls = products.map((p) => ({
      url: `${base}${productUrl(p)}`,
      lastModified: p.updatedAt || new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    return [...staticUrls, ...productUrls];
  } catch (err) {
    console.error("sitemap db error:", err.message);
    return staticUrls;
  }
}
