import Image from "next/image";
import Link from "next/link";
import { productUrl } from "@/lib/productUrl";

function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 });
}

export default function ProductRecommendationCard({ product }) {
  const image = product.images?.[0];

  return (
    <Link href={productUrl(product)} className="pdp-related-card">
      <div className="pdp-related-image">
        {image ? (
          <Image src={image.url} alt={image.alt || product.name} fill sizes="(max-width: 600px) 48vw, 220px" unoptimized />
        ) : <span>No image</span>}
      </div>
      <span className="pdp-related-family">{product.fragranceFamily || product.category}</span>
      <strong>{product.name}</strong>
      <span className="pdp-related-price">৳{formatPrice(product.price)}</span>
    </Link>
  );
}
