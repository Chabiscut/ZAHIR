import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import ProductApproval from "@/models/ProductApproval";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";

const reviewSchema = z.object({
  id: z.string().refine((value) => mongoose.isValidObjectId(value)),
  decision: z.enum(["approve", "reject"]),
});

export async function GET() {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.PRODUCT_APPROVALS_REVIEW);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const requests = await ProductApproval.find({ status: { $in: ["pending", "processing"] } })
      .populate("requestedBy", "name email")
      .sort({ createdAt: 1 })
      .lean();
    return NextResponse.json({ requests });
  } catch (error) {
    console.error("list product approvals error:", error);
    return NextResponse.json({ error: "Failed to load product approval requests." }, { status: 500 });
  }
}

export async function POST(request) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.PRODUCT_APPROVALS_REVIEW);
  if (authorization.response) return authorization.response;

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product approval decision." }, { status: 400 });
  }

  try {
    await connectDB();
    const approval = await ProductApproval.findOneAndUpdate(
      { _id: parsed.data.id, status: "pending" },
      {
        $set: {
          status: "processing",
          reviewedBy: authorization.user.id,
          reviewerEmail: authorization.user.email,
        },
      },
      { new: true }
    );

    if (!approval) {
      return NextResponse.json({ error: "This request is no longer pending." }, { status: 409 });
    }

    try {
      if (parsed.data.decision === "approve") {
        if (approval.action === "create") {
          await Product.create(approval.proposedProduct);
        } else if (approval.action === "update") {
          const product = await Product.findByIdAndUpdate(
            approval.productId,
            approval.proposedProduct,
            { new: true, runValidators: true }
          );
          if (!product) {
            const error = new Error("Product no longer exists.");
            error.statusCode = 404;
            throw error;
          }
        } else {
          const product = await Product.findByIdAndDelete(approval.productId);
          if (!product) {
            const error = new Error("Product no longer exists.");
            error.statusCode = 404;
            throw error;
          }
        }
      }

      approval.status = parsed.data.decision === "approve" ? "approved" : "rejected";
      approval.reviewedAt = new Date();
      await approval.save();
      return NextResponse.json({ success: true, status: approval.status });
    } catch (error) {
      await releaseApproval(approval);
      throw error;
    }
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ error: "A product with this slug already exists." }, { status: 409 });
    }
    if (error.statusCode === 404) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error("review product approval error:", error);
    return NextResponse.json({ error: "Failed to review product request." }, { status: 500 });
  }
}

async function releaseApproval(approval) {
  await ProductApproval.updateOne(
    { _id: approval._id, status: "processing" },
    {
      $set: { status: "pending" },
      $unset: { reviewedBy: "", reviewerEmail: "" },
    }
  );
}
