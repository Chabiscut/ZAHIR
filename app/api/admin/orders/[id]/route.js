import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { auth } from "@/auth";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS, hasAdminPermission } from "@/lib/adminPermissions";

const VALID_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const MANUAL_PAYMENT_METHODS = ["bkash", "nagad", "bank_transfer"];

export async function GET(request, { params }) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.ORDERS_READ);
  if (authorization.response) return authorization.response;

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
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const updatesOrder = Object.hasOwn(body, "orderStatus");
    const updatesPayment = Object.hasOwn(body, "paymentStatus") || Object.hasOwn(body, "paymentReference");
    const hasPaymentReference = Object.hasOwn(body, "paymentReference");
    const paymentReference = hasPaymentReference && typeof body.paymentReference === "string"
      ? body.paymentReference.trim()
      : "";
    if (!updatesOrder && !updatesPayment) {
      return NextResponse.json({ error: "No supported order updates provided" }, { status: 400 });
    }
    if (updatesOrder && !hasAdminPermission(session.user.role, ADMIN_PERMISSIONS.ORDERS_UPDATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (updatesPayment && !hasAdminPermission(session.user.role, ADMIN_PERMISSIONS.PAYMENTS_VERIFY)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (
      body.paymentStatus === "refunded" &&
      !hasAdminPermission(session.user.role, ADMIN_PERMISSIONS.PAYMENTS_REFUND)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (updatesOrder && !VALID_STATUSES.includes(body.orderStatus)) {
      return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
    }
    if (Object.hasOwn(body, "paymentStatus") && !["pending", "paid", "failed", "refunded"].includes(body.paymentStatus)) {
      return NextResponse.json({ error: "Invalid payment status" }, { status: 400 });
    }
    if (hasPaymentReference && (typeof body.paymentReference !== "string" || body.paymentReference.length > 100)) {
      return NextResponse.json({ error: "Payment reference must be 100 characters or fewer." }, { status: 400 });
    }
    await connectDB();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (hasPaymentReference && !paymentReference && ["paid", "refunded"].includes(order.paymentStatus)) {
      return NextResponse.json({ error: "A verified payment reference cannot be cleared." }, { status: 400 });
    }
    if (body.paymentStatus === "paid" && MANUAL_PAYMENT_METHODS.includes(order.paymentMethod)) {
      const finalPaymentReference = hasPaymentReference ? paymentReference : order.paymentReference?.trim();
      if (!finalPaymentReference) {
        return NextResponse.json({
          error: "Enter the customer's transaction reference before marking this payment as paid.",
        }, { status: 400 });
      }
    }

    // Payment status update
    if (updatesPayment) {
      if (Object.hasOwn(body, "paymentStatus")) {
        order.paymentStatus = body.paymentStatus;
      }
      if (hasPaymentReference) order.paymentReference = paymentReference || undefined;
    }

    // Order status update with controlled transitions + stock restore on cancel
    if (updatesOrder) {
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
