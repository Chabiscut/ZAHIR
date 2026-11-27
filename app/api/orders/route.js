import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import Coupon from "@/models/Coupon";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rateLimit";
import { calculateCouponDiscount, normalizeCouponCode } from "@/lib/coupons";
import { getDeliveryCharge } from "@/lib/orderPricing";
import { getPaymentInstructions, isManualPaymentMethod } from "@/lib/paymentInstructions";
import { hashPaymentSubmissionToken, matchesPaymentSubmissionToken } from "@/lib/paymentSubmission";

const PAYMENT_METHODS = ["cod", "bkash", "nagad", "bank_transfer"];
const PAYMENT_METHOD_LABELS = {
  bkash: "bKash",
  nagad: "Nagad",
  bank_transfer: "bank transfer",
};

async function releaseReservedStock(items) {
  while (items.length) {
    const item = items[items.length - 1];
    const filter = item.variantSize
      ? { _id: item.product, variants: { $elemMatch: { size: item.variantSize } } }
      : { _id: item.product };
    const stockPath = item.variantSize ? "variants.$.stock" : "stock";
    const result = await Product.updateOne(filter, { $inc: { [stockPath]: item.quantity } });
    if (result.modifiedCount !== 1) {
      throw new Error(`Could not restore reserved stock for product ${item.product}`);
    }
    items.pop();
  }
}

export async function POST(request) {
  const reservedItems = [];
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = rateLimit(`order:${ip}`, { limit: 5, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }

    await connectDB();
    const body = await request.json();
    const session = await auth();
    const paymentMethod = body.paymentMethod || "cod";
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json({ error: "Select a valid payment method." }, { status: 400 });
    }

    const isManualPayment = isManualPaymentMethod(paymentMethod);
    const paymentSubmissionToken = body.paymentSubmissionToken;
    if (isManualPayment && (typeof paymentSubmissionToken !== "string" || !/^[a-f0-9]{64}$/i.test(paymentSubmissionToken))) {
      return NextResponse.json({ error: "Could not create a secure payment submission session. Please try again." }, { status: 400 });
    }

    // Idempotency
    if (body.clientOrderId) {
      const existing = await Order.findOne({ clientOrderId: body.clientOrderId })
        .select("+paymentSubmissionTokenHash")
        .lean();
      if (existing) {
        const existingUsesManualPayment = isManualPaymentMethod(existing.paymentMethod);
        if (
          existingUsesManualPayment
          && !matchesPaymentSubmissionToken(paymentSubmissionToken, existing.paymentSubmissionTokenHash)
        ) {
          return NextResponse.json({ error: "This order request has already been used." }, { status: 409 });
        }

        const safeOrder = { ...existing };
        delete safeOrder.paymentSubmissionTokenHash;
        return NextResponse.json({
          order: safeOrder,
          paymentSubmissionToken: existingUsesManualPayment ? paymentSubmissionToken : null,
          duplicate: true,
        });
      }
    }

    // Validate delivery info
    const { customer, items, notes } = body;
    if (!customer?.fullName || !customer?.phone || !customer?.address || !customer?.district) {
      return NextResponse.json({ error: "Missing delivery information" }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }
    if (isManualPayment && !getPaymentInstructions().availability[paymentMethod]) {
      return NextResponse.json({
        error: `${PAYMENT_METHOD_LABELS[paymentMethod]} payment details are not configured yet. Please choose another method or contact the store.`,
      }, { status: 503 });
    }

    // Recompute from DB
    const productIds = items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map((p) => [String(p._id), p]));

    const orderItemsByKey = new Map();
    for (const item of items) {
      const p = productMap.get(String(item.productId));
      if (!p || !p.published) {
        return NextResponse.json({ error: `Product unavailable: ${item.name || item.productId}` }, { status: 400 });
      }
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return NextResponse.json({ error: `Invalid quantity for ${p.name}` }, { status: 400 });
      }
      const variant = p.variants?.find((option) => option.size === item.variantSize);
      if ((p.variants?.length || item.variantSize) && !variant) {
        return NextResponse.json({ error: `Please choose a valid size for ${p.name}` }, { status: 400 });
      }
      const availableStock = variant?.stock ?? p.stock;
      const key = `${String(p._id)}:${variant?.size || ""}`;
      const previous = orderItemsByKey.get(key);
      const combinedQuantity = qty + (previous?.quantity || 0);
      if (combinedQuantity > availableStock) {
        return NextResponse.json({ error: `Insufficient stock for ${p.name}` }, { status: 400 });
      }
      orderItemsByKey.set(key, {
        ...(previous || {
          product: p._id,
          productSnapshot: { name: p.name, slug: p.slug, image: p.images?.[0]?.url },
          variantSize: variant?.size || null,
          unitPrice: variant?.price ?? p.price,
        }),
        quantity: combinedQuantity,
      });
    }

    const orderItems = [...orderItemsByKey.values()];
    const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const deliveryCharge = getDeliveryCharge(subtotal);
    let coupon = null;
    if (body.couponCode !== undefined && body.couponCode !== null && body.couponCode !== "") {
      const couponCode = normalizeCouponCode(body.couponCode);
      if (!/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(couponCode)) {
        return NextResponse.json({ error: "Enter a valid coupon code." }, { status: 400 });
      }
      coupon = await Coupon.findOne({ code: couponCode, active: true }).lean();
      if (!coupon) {
        return NextResponse.json({ error: "This coupon code is invalid or inactive." }, { status: 400 });
      }
    }
    const discount = calculateCouponDiscount(coupon, subtotal);
    const total = subtotal - discount + deliveryCharge;

    const orderNumber = "ZHR-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();

    for (const item of orderItems) {
      const filter = item.variantSize
        ? {
          _id: item.product,
          published: true,
          variants: { $elemMatch: { size: item.variantSize, stock: { $gte: item.quantity } } },
        }
        : { _id: item.product, published: true, stock: { $gte: item.quantity } };
      const stockPath = item.variantSize ? "variants.$.stock" : "stock";
      const result = await Product.updateOne(filter, { $inc: { [stockPath]: -item.quantity } });
      if (result.modifiedCount !== 1) {
        await releaseReservedStock(reservedItems);
        return NextResponse.json({ error: `Insufficient stock for ${item.productSnapshot.name}` }, { status: 409 });
      }
      reservedItems.push(item);
    }

    const order = await Order.create({
      orderNumber,
      clientOrderId: body.clientOrderId || null,
      user: session?.user?.id || null,
      guestEmail: customer.email || null,
      items: orderItems,
      subtotal,
      deliveryCharge,
      discount,
      coupon: coupon ? { code: coupon.code, type: coupon.type, value: coupon.value } : undefined,
      total,
      currency: "BDT",
      shippingAddress: {
        fullName: customer.fullName,
        phone: customer.phone,
        address: customer.address,
        district: customer.district,
        city: customer.city || "",
        notes: notes || "",
      },
      paymentMethod,
      paymentStatus: "pending",
      paymentSubmissionTokenHash: isManualPayment ? hashPaymentSubmissionToken(paymentSubmissionToken) : undefined,
      orderStatus: "pending",
      statusHistory: [{ status: "pending", at: new Date(), note: "Order placed" }],
    });
    reservedItems.length = 0;

    const safeOrder = order.toObject();
    delete safeOrder.paymentSubmissionTokenHash;
    return NextResponse.json({
      order: safeOrder,
      paymentSubmissionToken: isManualPayment ? paymentSubmissionToken : null,
    }, { status: 201 });
  } catch (err) {
    console.error("order create error:", err);
    if (reservedItems.length) {
      try {
        await releaseReservedStock(reservedItems);
      } catch (restoreError) {
        console.error("order stock restoration error:", restoreError);
        return NextResponse.json({ error: "Order failed and reserved stock could not be restored. Please contact support." }, { status: 500 });
      }
    }
    return NextResponse.json({ error: err.message || "Failed to create order" }, { status: 400 });
  }
}
