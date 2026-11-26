import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";

export async function GET() {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.ORDERS_READ);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ orders });
  } catch (err) {
    console.error("list orders error:", err);
    return NextResponse.json({ error: "Failed to list" }, { status: 500 });
  }
}
