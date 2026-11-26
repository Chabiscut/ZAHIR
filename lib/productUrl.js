export function slugifyProductName(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

export function productUrl(product) {
  const id = String(product._id);
  const slug = slugifyProductName(product.name) || "fragrance";
  return `/products/${encodeURIComponent(`${slug}-${id}`)}`;
}

export async function getPublishedProductForRoute(Product, routeSlug) {
  let decodedSlug;
  try {
    decodedSlug = decodeURIComponent(routeSlug);
  } catch (error) {
    if (error instanceof URIError) return null;
    throw error;
  }

  const idMatch = decodedSlug.match(/-([a-f\d]{24})$/i);
  const product = idMatch
    ? await Product.findOne({ _id: idMatch[1], published: true }).lean()
    : await Product.findOne({ slug: decodedSlug, published: true }).lean();

  return product;
}
