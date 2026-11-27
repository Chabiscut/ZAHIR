import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import { getPublishedProductForRoute } from "@/lib/productUrl";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Review from "@/models/Review";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(80).optional().default(""),
  comment: z.string().trim().min(3).max(1200),
});

function getDeliveredOrderFilter(productId, user) {
  const purchasers = [{ user: user.id }];
  const email = user.email?.trim().toLowerCase();
  if (email) purchasers.push({ user: null, guestEmail: email });

  return {
    orderStatus: "delivered",
    "items.product": productId,
    $or: purchasers,
  };
}

export async function GET(_request, { params }) {
  try {
    const { slug } = await params;
    await connectDB();

    const product = await getPublishedProductForRoute(Product, slug);
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const session = await auth();
    const userId = session?.user?.id;
    const approvedReviews = {
      product: product._id,
      verifiedPurchase: true,
      $or: [
        { moderationStatus: "approved" },
        { moderationStatus: { $exists: false } },
      ],
    };
    const [reviews, summary, userReview, hasDeliveredOrder] = await Promise.all([
      Review.find(approvedReviews)
        .sort({ createdAt: -1 })
        .limit(30)
        .select("rating title comment reviewerName createdAt")
        .lean(),
      Review.aggregate([
        { $match: approvedReviews },
        { $group: { _id: null, count: { $sum: 1 }, averageRating: { $avg: "$rating" } } },
      ]),
      userId
        ? Review.findOne({ product: product._id, user: userId }).select("moderationStatus").lean()
        : Promise.resolve(null),
      userId ? Order.exists(getDeliveredOrderFilter(product._id, session.user)) : Promise.resolve(null),
    ]);

    const reviewSummary = summary[0];
    const userReviewStatus = userReview?.moderationStatus || (userReview ? "approved" : null);
    return NextResponse.json({
      reviews,
      reviewCount: reviewSummary?.count || 0,
      averageRating: reviewSummary ? Math.round(reviewSummary.averageRating * 10) / 10 : 0,
      hasReviewed: Boolean(userReview),
      userReviewStatus,
      canReview: Boolean(userId && hasDeliveredOrder && !userReview),
    });
  } catch (error) {
    console.error("fetch product reviews error:", error);
    return NextResponse.json({ error: "Failed to fetch product reviews." }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const session = await auth();
    const user = session?.user;
    if (!user?.id) {
      return NextResponse.json({ error: "Sign in to leave a review." }, { status: 401 });
    }

    const limit = rateLimit(`product-review:${user.id}`, { limit: 5, windowMs: 60_000 });
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many review attempts. Please try again later." }, { status: 429 });
    }

    const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Choose a rating and enter a review between 3 and 1,200 characters." }, { status: 400 });
    }

    const { slug } = await params;
    await connectDB();

    const product = await getPublishedProductForRoute(Product, slug);
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const order = await Order.findOne(getDeliveredOrderFilter(product._id, user)).select("_id");
    if (!order) {
      return NextResponse.json({ error: "Reviews are available after your order is marked delivered." }, { status: 403 });
    }

    const existingReview = await Review.exists({ product: product._id, user: user.id });
    if (existingReview) {
      return NextResponse.json({ error: "You have already reviewed this fragrance." }, { status: 409 });
    }

    await Review.create({
      product: product._id,
      user: user.id,
      order: order._id,
      reviewerName: user.name?.trim().slice(0, 80) || "Verified customer",
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
      verifiedPurchase: true,
      moderationStatus: "pending",
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json({ error: "You have already reviewed this fragrance." }, { status: 409 });
    }
    console.error("submit product review error:", error);
    return NextResponse.json({ error: "Failed to submit your review." }, { status: 500 });
  }
}
