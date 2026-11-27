import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Coupon from "@/models/Coupon";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { validateCouponDefinition } from "@/lib/coupons";

export async function GET() {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.COUPONS_READ);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ coupons });
  } catch (error) {
    console.error("list coupons error:", error);
    return NextResponse.json({ error: "Failed to list coupons." }, { status: 500 });
  }
}

export async function POST(request) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.COUPONS_MANAGE);
  if (authorization.response) return authorization.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid coupon details." }, { status: 400 });
  }

  let definition;
  try {
    definition = validateCouponDefinition(body);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  try {
    await connectDB();
    const coupon = await Coupon.create(definition);
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ error: "That coupon code already exists." }, { status: 409 });
    }
    console.error("create coupon error:", error);
    return NextResponse.json({ error: "Failed to create coupon." }, { status: 500 });
  }
}
