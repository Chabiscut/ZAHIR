import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import { isManualPaymentMethod } from "@/lib/paymentInstructions";
import { matchesPaymentSubmissionToken } from "@/lib/paymentSubmission";
import Order from "@/models/Order";

const paymentReferenceSchema = z.object({
  paymentReference: z.string().trim().min(3).max(100),
  paymentSubmissionToken: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
});

export async function POST(request, { params }) {
  const { orderNumber } = await params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = rateLimit(`payment-reference:${orderNumber}:${ip}`, { limit: 5, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const parsed = paymentReferenceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid transaction reference." }, { status: 400 });
  }

  try {
    const session = await auth();
    await connectDB();
    const order = await Order.findOne({ orderNumber }).select("+paymentSubmissionTokenHash");
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

    const isOwner = session?.user?.id && String(order.user) === String(session.user.id);
    const hasValidToken = matchesPaymentSubmissionToken(
      parsed.data.paymentSubmissionToken,
      order.paymentSubmissionTokenHash
    );
    if (!isOwner && !hasValidToken) {
      return NextResponse.json({ error: "You are not authorized to update this order." }, { status: 403 });
    }

    if (!isManualPaymentMethod(order.paymentMethod)) {
      return NextResponse.json({ error: "This order does not use a manual payment method." }, { status: 400 });
    }
    if (order.orderStatus === "cancelled" || ["paid", "refunded"].includes(order.paymentStatus)) {
      return NextResponse.json({ error: "This order can no longer accept a payment reference." }, { status: 409 });
    }

    order.paymentReference = parsed.data.paymentReference;
    order.paymentReferenceSubmittedAt = new Date();
    await order.save();

    return NextResponse.json({
      success: true,
      paymentStatus: order.paymentStatus,
      paymentReferenceSubmittedAt: order.paymentReferenceSubmittedAt,
    });
  } catch (error) {
    console.error("submit payment reference error:", error);
    return NextResponse.json({ error: "Failed to submit the transaction reference." }, { status: 500 });
  }
}
