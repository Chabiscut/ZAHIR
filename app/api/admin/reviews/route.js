import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import Review from "@/models/Review";

const moderationSchema = z.object({
  reviewId: z.string().refine((value) => mongoose.isValidObjectId(value)),
  moderationStatus: z.enum(["approved", "rejected"]),
});

export async function GET(request) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.REVIEWS_MODERATE);
  if (authorization.response) return authorization.response;

  const status = new URL(request.url).searchParams.get("status") || "pending";
  if (!["pending", "approved", "rejected", "all"].includes(status)) {
    return NextResponse.json({ error: "Invalid moderation status." }, { status: 400 });
  }

  try {
    await connectDB();
    const filter = { verifiedPurchase: true };
    if (status === "approved") {
      filter.$or = [{ moderationStatus: "approved" }, { moderationStatus: { $exists: false } }];
    } else if (status !== "all") {
      filter.moderationStatus = status;
    }
    const reviews = await Review.find(filter)
      .populate("product", "name slug")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      reviews: reviews.map((review) => ({
        ...review,
        moderationStatus: review.moderationStatus || "approved",
      })),
    });
  } catch (error) {
    console.error("list reviews for moderation error:", error);
    return NextResponse.json({ error: "Failed to load reviews." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.REVIEWS_MODERATE);
  if (authorization.response) return authorization.response;

  const parsed = moderationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a valid review and moderation status." }, { status: 400 });
  }

  try {
    await connectDB();
    const review = await Review.findByIdAndUpdate(
      parsed.data.reviewId,
      {
        $set: {
          moderationStatus: parsed.data.moderationStatus,
          moderatedBy: authorization.user.id,
          moderatedAt: new Date(),
        },
      },
      { new: true, runValidators: true }
    ).select("_id moderationStatus");

    if (!review) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, review });
  } catch (error) {
    console.error("moderate review error:", error);
    return NextResponse.json({ error: "Failed to update review." }, { status: 500 });
  }
}
