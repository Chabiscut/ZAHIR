import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import User from "@/models/User";
import { rateLimit } from "@/lib/rateLimit";

const PRODUCT_FIELDS = "name slug brand fragranceFamily category price images.url images.alt stock variants";
const MAX_MERGE_ITEMS = 100;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function getUserId(session) {
  const userId = session?.user?.id;
  return typeof userId === "string" && OBJECT_ID_PATTERN.test(userId) ? userId : null;
}

function parseProductIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value
    .slice(0, MAX_MERGE_ITEMS * 5)
    .filter((id) => typeof id === "string" && OBJECT_ID_PATTERN.test(id))
    .map((id) => id.toLowerCase()))].slice(0, MAX_MERGE_ITEMS);
}

async function getWishlistProducts(userId) {
  const user = await User.findById(userId).select("wishlist").lean();
  if (!user) return null;

  const productIds = [...new Set((user.wishlist || [])
    .map(String)
    .filter((id) => OBJECT_ID_PATTERN.test(id))
    .map((id) => id.toLowerCase()))];
  if (!productIds.length) return [];

  const products = await Product.find({ _id: { $in: productIds }, published: true })
    .select(PRODUCT_FIELDS)
    .lean();
  const productsById = new Map(products.map((product) => [String(product._id), product]));
  const staleIds = productIds.filter((id) => !productsById.has(id));
  if (staleIds.length) {
    await User.updateOne({ _id: userId }, { $pull: { wishlist: { $in: staleIds } } });
  }
  return productIds.map((id) => productsById.get(id)).filter(Boolean);
}

async function rateLimited(userId) {
  const result = rateLimit(`wishlist:${userId}`, { limit: 60, windowMs: 60_000 });
  return result.allowed;
}

async function readJsonObject(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const userId = getUserId(await auth());
    if (!userId) return NextResponse.json({ error: "Sign in to access your wishlist." }, { status: 401 });

    await connectDB();
    const items = await getWishlistProducts(userId);
    if (!items) return NextResponse.json({ error: "Your account could not be found." }, { status: 404 });

    return NextResponse.json({ userId, items });
  } catch (error) {
    console.error("wishlist read error:", error);
    return NextResponse.json({ error: "Could not load your wishlist." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    const userId = getUserId(session);
    if (!userId) return NextResponse.json({ error: "Sign in to access your wishlist." }, { status: 401 });

    const body = await readJsonObject(request);
    if (!body) return NextResponse.json({ error: "Invalid wishlist request." }, { status: 400 });
    if (body.expectedUserId !== userId) {
      return NextResponse.json({ error: "Your account changed. Reload your wishlist and try again." }, { status: 409 });
    }

    if (!await rateLimited(userId)) {
      return NextResponse.json({ error: "Too many wishlist updates. Please try again later." }, { status: 429 });
    }

    const productIds = parseProductIds(body.productIds);
    await connectDB();

    const publishedProducts = await Product.find({ _id: { $in: productIds }, published: true })
      .select("_id")
      .lean();
    const validIds = publishedProducts.map((product) => product._id);
    const result = await User.updateOne(
      { _id: userId },
      { $addToSet: { wishlist: { $each: validIds } } }
    );
    if (result.matchedCount !== 1) {
      return NextResponse.json({ error: "Your account could not be found." }, { status: 404 });
    }

    const items = await getWishlistProducts(userId);
    return NextResponse.json({ userId, items });
  } catch (error) {
    console.error("wishlist merge error:", error);
    return NextResponse.json({ error: "Could not merge your saved fragrances." }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const session = await auth();
    const userId = getUserId(session);
    if (!userId) return NextResponse.json({ error: "Sign in to access your wishlist." }, { status: 401 });

    const body = await readJsonObject(request);
    if (!body) return NextResponse.json({ error: "Invalid wishlist request." }, { status: 400 });
    if (body.expectedUserId !== userId) {
      return NextResponse.json({ error: "Your account changed. Reload your wishlist and try again." }, { status: 409 });
    }

    if (!await rateLimited(userId)) {
      return NextResponse.json({ error: "Too many wishlist updates. Please try again later." }, { status: 429 });
    }

    if (!OBJECT_ID_PATTERN.test(body.productId || "") || !["add", "remove"].includes(body.action)) {
      return NextResponse.json({ error: "Invalid wishlist update." }, { status: 400 });
    }

    await connectDB();
    const productId = new mongoose.Types.ObjectId(body.productId);
    if (body.action === "add") {
      const product = await Product.findOne({ _id: productId, published: true }).select("_id").lean();
      if (!product) {
        return NextResponse.json({ error: "This fragrance is no longer available." }, { status: 404 });
      }
      await User.updateOne({ _id: userId }, { $addToSet: { wishlist: productId } });
    } else {
      await User.updateOne({ _id: userId }, { $pull: { wishlist: productId } });
    }

    const items = await getWishlistProducts(userId);
    if (!items) return NextResponse.json({ error: "Your account could not be found." }, { status: 404 });
    return NextResponse.json({ userId, items });
  } catch (error) {
    console.error("wishlist update error:", error);
    return NextResponse.json({ error: "Could not update your wishlist." }, { status: 500 });
  }
}
