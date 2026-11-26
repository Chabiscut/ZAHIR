import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rateLimit";

const DELIVERY_CHARGE = 60;
const FREE_DELIVERY_THRESHOLD = 3000;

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

    // Idempotency
    if (body.clientOrderId) {
      const existing = await Order.findOne({ clientOrderId: body.clientOrderId }).lean();
      if (existing) {
        return NextResponse.json({ order: existing, duplicate: true });
      }
    }

    // Validate delivery info
    const { customer, items, paymentMethod, notes } = body;
    if (!customer?.fullName || !customer?.phone || !customer?.address || !customer?.district) {
      return NextResponse.json({ error: "Missing delivery information" }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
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
    const deliveryCharge = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
    const total = subtotal + deliveryCharge;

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
      discount: 0,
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
      paymentMethod: paymentMethod || "cod",
      paymentStatus: "pending",
      orderStatus: "pending",
      statusHistory: [{ status: "pending", at: new Date(), note: "Order placed" }],
    });
    reservedItems.length = 0;

    return NextResponse.json({ order }, { status: 201 });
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
