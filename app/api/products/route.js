import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import {
  getProductBrand,
  getProductCategories,
  getProductAvailableStock,
  getProductGender,
  getProductNotes,
  getProductSizes,
  matchesProductNote,
  normalizeCatalogValue,
  uniqueSorted,
} from "@/lib/storefrontTaxonomy";

const PRODUCT_FIELDS = "name slug price compareAtPrice images fragranceFamily topNotes middleNotes baseNotes concentration category brand gender season stock collection variants createdAt";

function matchesValue(values, selected) {
  if (!selected) return true;
  const normalizedSelected = normalizeCatalogValue(selected);
  return values.some((value) => normalizeCatalogValue(value) === normalizedSelected);
}

function matchesQuery(product, query) {
  if (!query) return true;
  const normalizedQuery = normalizeCatalogValue(query);
  return normalizeCatalogValue(`${product.name} ${product.slug} ${getProductBrand(product)} ${product.fragranceFamily || ""} ${product.concentration || ""} ${getProductNotes(product).join(" ")}`).includes(normalizedQuery);
}

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const collection = searchParams.get("collection");
    const category = searchParams.get("category");
    const brand = searchParams.get("brand");
    const gender = searchParams.get("gender");
    const size = searchParams.get("size");
    const season = searchParams.get("season");
    const fragranceFamily = searchParams.get("fragranceFamily");
    const concentration = searchParams.get("concentration");
    const note = searchParams.get("note") || "";
    const slugsParam = searchParams.get("slugs");
    const slugs = slugsParam
      ? [...new Set(slugsParam.split(",").map((slug) => slug.trim()).filter(Boolean))].slice(0, 6)
      : null;
    const sort = searchParams.get("sort") || "newest";
    const minPriceParam = searchParams.get("minPrice");
    const maxPriceParam = searchParams.get("maxPrice");
    const minPrice = minPriceParam === null ? null : Number(minPriceParam);
    const maxPrice = maxPriceParam === null ? null : Number(maxPriceParam);
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(48, Math.max(1, Number.parseInt(searchParams.get("limit") || "24", 10) || 24));

    if ((minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0))
      || (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
      return NextResponse.json({ error: "Price filters must be non-negative numbers." }, { status: 400 });
    }

    const allProducts = await Product.find({ published: true })
      .select(PRODUCT_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    const facets = {
      categories: uniqueSorted(allProducts.flatMap(getProductCategories)),
      brands: uniqueSorted(allProducts.map(getProductBrand)),
      genders: uniqueSorted(allProducts.map(getProductGender)),
      sizes: uniqueSorted(allProducts.flatMap(getProductSizes)),
      seasons: uniqueSorted(allProducts.flatMap((product) => product.season || [])),
      fragranceFamilies: uniqueSorted(allProducts.map((product) => product.fragranceFamily)),
      concentrations: uniqueSorted(allProducts.map((product) => product.concentration)),
    };

    let filtered = allProducts.filter((product) => (
      matchesQuery(product, query)
      && (!collection || collection === "all" || normalizeCatalogValue(product.collection) === normalizeCatalogValue(collection))
      && matchesValue(getProductCategories(product), category)
      && matchesValue([getProductBrand(product)], brand)
      && matchesValue([getProductGender(product)], gender)
      && matchesValue(getProductSizes(product), size)
      && matchesValue(product.season || [], season)
      && matchesValue([product.fragranceFamily || ""], fragranceFamily)
      && matchesValue([product.concentration || ""], concentration)
      && matchesProductNote(product, note)
      && (!slugs || slugs.includes(product.slug))
      && (minPrice === null || product.price >= minPrice)
      && (maxPrice === null || product.price <= maxPrice)
      && (searchParams.get("available") !== "true" || getProductAvailableStock(product) > 0)
    ));

    if (sort === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sort === "top-selling") {
      const sales = await Order.aggregate([
        { $match: { orderStatus: { $ne: "cancelled" } } },
        { $unwind: "$items" },
        { $group: { _id: "$items.product", unitsSold: { $sum: "$items.quantity" } } },
      ]);
      const soldByProduct = new Map(sales.map((sale) => [String(sale._id), sale.unitsSold]));
      filtered.sort((a, b) => (
        (soldByProduct.get(String(b._id)) || 0) - (soldByProduct.get(String(a._id)) || 0)
        || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } else {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const total = filtered.length;
    const pages = Math.ceil(total / limit);
    const products = filtered.slice((page - 1) * limit, page * limit);
    return NextResponse.json({ products, total, page, pages, facets });
  } catch (err) {
    console.error("PRODUCTS GET ERROR:", err);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}
