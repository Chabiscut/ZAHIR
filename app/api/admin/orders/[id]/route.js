import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";

const VALID_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

export async function GET(request, { params }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  try {
    await connectDB();
    const { id } = await params;
    const order = await Order.findById(id).lean();
    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ order });
  } catch (err) {
    console.error("get order error:", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  try {
    await connectDB();
    const { id } = await params;
    const body = await request.json();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Payment status update
    if (body.paymentStatus && ["pending", "paid", "failed", "refunded"].includes(body.paymentStatus)) {
      order.paymentStatus = body.paymentStatus;
      if (body.paymentReference) order.paymentReference = body.paymentReference;
    }

    // Order status update with controlled transitions + stock restore on cancel
    if (body.orderStatus && VALID_STATUSES.includes(body.orderStatus)) {
      if (body.orderStatus === "cancelled" && order.orderStatus !== "cancelled") {
        // restore stock
        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
        }
      }
      if (order.orderStatus !== body.orderStatus) {
        order.orderStatus = body.orderStatus;
        order.statusHistory.push({ status: body.orderStatus, at: new Date(), note: body.note || "" });
      }
    }

    await order.save();
    return NextResponse.json({ order });
  } catch (err) {
    console.error("update order error:", err);
    return NextResponse.json({ error: err.message || "Failed" }, { status: 400 });
  }
}
