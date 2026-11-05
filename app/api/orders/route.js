import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rateLimit";

const DELIVERY_CHARGE = 60;
const FREE_DELIVERY_THRESHOLD = 3000;

export async function POST(request) {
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

    const orderItems = [];
    let subtotal = 0;
    for (const item of items) {
      const p = productMap.get(String(item.productId));
      if (!p || !p.published) {
        return NextResponse.json({ error: `Product unavailable: ${item.name || item.productId}` }, { status: 400 });
      }
      const qty = Math.max(1, Number(item.quantity) || 1);
      if (qty > p.stock) {
        return NextResponse.json({ error: `Insufficient stock for ${p.name}` }, { status: 400 });
      }
      orderItems.push({
        product: p._id,
        productSnapshot: { name: p.name, slug: p.slug, image: p.images?.[0]?.url },
        variantSize: item.variantSize || null,
        quantity: qty,
        unitPrice: p.price,
      });
      subtotal += p.price * qty;
    }

    const deliveryCharge = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
    const total = subtotal + deliveryCharge;

    const orderNumber = "ZHR-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();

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

    // Decrement stock
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("order create error:", err);
    return NextResponse.json({ error: err.message || "Failed to create order" }, { status: 400 });
  }
}
