import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Coupon from "@/models/Coupon";
import Product from "@/models/Product";
import { rateLimit } from "@/lib/rateLimit";
import { calculateCouponDiscount, normalizeCouponCode } from "@/lib/coupons";
import { getDeliveryCharge } from "@/lib/orderPricing";

export async function POST(request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`coupon-validate:${ip}`, { limit: 12, windowMs: 60_000 }).allowed) {
    return NextResponse.json({ error: "Too many coupon checks. Please try again shortly." }, { status: 429 });
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Enter a valid coupon code." }, { status: 400 });
    }
    const code = normalizeCouponCode(body.code);
    if (!/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code)) {
      return NextResponse.json({ error: "Enter a valid coupon code." }, { status: 400 });
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) {
      return NextResponse.json({ error: "Your cart could not be validated." }, { status: 400 });
    }
    if (body.items.some((item) => !mongoose.isValidObjectId(item?.productId))) {
      return NextResponse.json({ error: "Your cart contains an invalid item." }, { status: 400 });
    }

    await connectDB();
    const coupon = await Coupon.findOne({ code, active: true }).lean();
    if (!coupon) {
      return NextResponse.json({ error: "This coupon code is invalid or inactive." }, { status: 400 });
    }

    const productIds = body.items.map((item) => item?.productId);
    const products = await Product.find({ _id: { $in: productIds }, published: true });
    const productMap = new Map(products.map((product) => [String(product._id), product]));
    let subtotal = 0;

    for (const item of body.items) {
      const product = productMap.get(String(item?.productId));
      const quantity = Number(item?.quantity);
      if (!product || !Number.isSafeInteger(quantity) || quantity < 1) {
        return NextResponse.json({ error: "Your cart contains an invalid item." }, { status: 400 });
      }
      const variant = product.variants?.find((option) => option.size === item.variantSize);
      if ((product.variants?.length || item.variantSize) && !variant) {
        return NextResponse.json({ error: `Choose a valid size for ${product.name}.` }, { status: 400 });
      }
      subtotal += (variant?.price ?? product.price) * quantity;
      if (!Number.isFinite(subtotal)) {
        return NextResponse.json({ error: "Your cart total is invalid." }, { status: 400 });
      }
    }

    const discount = calculateCouponDiscount(coupon, subtotal);
    const deliveryCharge = getDeliveryCharge(subtotal);
    return NextResponse.json({
      code: coupon.code,
      subtotal,
      discount,
      deliveryCharge,
      total: subtotal - discount + deliveryCharge,
    });
  } catch (error) {
    console.error("coupon validation error:", error);
    return NextResponse.json({ error: "Unable to validate this coupon right now." }, { status: 500 });
  }
}
