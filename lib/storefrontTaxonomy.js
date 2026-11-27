const KNOWN_MULTIWORD_BRANDS = [
  "acqua di parma",
  "bath & body works",
  "carolina herrera",
  "dolce & gabbana",
  "giorgio armani",
  "jean paul gaultier",
  "paris hilton",
  "ralph lauren",
  "tom ford",
  "yves saint laurent",
];

export function normalizeCatalogValue(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
    .toLocaleLowerCase();
}

export function getProductBrand(product) {
  if (product.brand?.trim()) return product.brand.trim();
  const words = normalizeCatalogValue(product.name).split(/\s+/).filter(Boolean);
  const multiword = KNOWN_MULTIWORD_BRANDS.find((brand) => {
    const normalizedBrand = normalizeCatalogValue(brand);
    return normalizeCatalogValue(product.name).startsWith(normalizedBrand);
  });
  if (multiword) return multiword.replace(/\b\w/g, (letter) => letter.toUpperCase());
  return words[0] ? words[0].replace(/\b\w/g, (letter) => letter.toUpperCase()) : "";
}

export function getProductGender(product) {
  if (product.gender) return product.gender;
  const name = ` ${normalizeCatalogValue(product.name)} `;
  if (/\b(unisex|all genders)\b/.test(name)) return "Unisex";
  if (/\b(women|woman|ladies|female|for her|pour femme)\b/.test(name)) return "Women";
  if (/\b(men|man|male|for him|pour homme|homme)\b/.test(name)) return "Men";
  if (/\b(kids|children|child)\b/.test(name)) return "Kids";
  return "";
}

export function getProductSizes(product) {
  const variantSizes = (product.variants || []).map((variant) => variant.size).filter(Boolean);
  if (variantSizes.length) return [...new Set(variantSizes)];
  const match = normalizeCatalogValue(product.name).match(/\b\d+(?:\.\d+)?\s?(?:ml|g|oz)\b/i);
  return match ? [match[0].replace(/\s+/g, "").toUpperCase()] : [];
}

export function getProductNotes(product) {
  return [...(product.topNotes || []), ...(product.middleNotes || []), ...(product.baseNotes || [])].filter(Boolean);
}

export function matchesProductNote(product, query) {
  const normalizedQuery = normalizeCatalogValue(query);
  return !normalizedQuery || getProductNotes(product).some((note) => normalizeCatalogValue(note).includes(normalizedQuery));
}

export const LOW_STOCK_THRESHOLD = 5;

export function getProductLowStockVariants(product) {
  return (product.variants || []).filter((variant) => (
    Math.max(0, Number(variant.stock) || 0) <= LOW_STOCK_THRESHOLD
  ));
}

export function hasLowStockInventory(product) {
  if (product.variants?.length) return getProductLowStockVariants(product).length > 0;
  return getProductAvailableStock(product) <= LOW_STOCK_THRESHOLD;
}

export function getProductAvailableStock(product) {
  const variants = product.variants || [];
  if (variants.length) {
    return variants.reduce((total, variant) => total + Math.max(0, Number(variant.stock) || 0), 0);
  }
  return Math.max(0, Number(product.stock) || 0);
}

export function getProductCategories(product) {
  return [product.category || "Perfume"];
}

export function uniqueSorted(values) {
  const unique = new Map();
  values.filter(Boolean).forEach((value) => {
    const normalized = normalizeCatalogValue(value);
    if (normalized && !unique.has(normalized)) unique.set(normalized, value);
  });
  return [...unique.values()].sort((a, b) => a.localeCompare(b));
}
