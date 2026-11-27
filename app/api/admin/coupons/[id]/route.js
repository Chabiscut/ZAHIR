import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Coupon from "@/models/Coupon";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { validateCouponDefinition } from "@/lib/coupons";

export async function PATCH(request, { params }) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.COUPONS_MANAGE);
  if (authorization.response) return authorization.response;

  let id;
  let body;
  try {
    ({ id } = await params);
    body = await request.json();
  } catch (error) {
    return NextResponse.json({ error: "Enter valid coupon details." }, { status: 400 });
  }

  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)
    || Object.keys(body).some((key) => !["active", "code", "type", "value"].includes(key))) {
    return NextResponse.json({ error: "Enter valid coupon details." }, { status: 400 });
  }

  try {
    await connectDB();
    const coupon = await Coupon.findById(id);
    if (!coupon) return NextResponse.json({ error: "Coupon not found." }, { status: 404 });

    if (Object.keys(body).every((key) => key === "active")) {
      if (typeof body.active !== "boolean") {
        return NextResponse.json({ error: "Active must be true or false." }, { status: 400 });
      }
      coupon.active = body.active;
    } else {
      let definition;
      try {
        definition = validateCouponDefinition({ ...coupon.toObject(), ...body });
      } catch (validationError) {
        return NextResponse.json({ error: validationError.message }, { status: 400 });
      }
      Object.assign(coupon, definition);
    }

    await coupon.save();
    return NextResponse.json({ coupon });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ error: "That coupon code already exists." }, { status: 409 });
    }
    console.error("update coupon error:", error);
    return NextResponse.json({ error: "Failed to update coupon." }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.COUPONS_MANAGE);
  if (authorization.response) return authorization.response;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
    }
    await connectDB();
    const result = await Coupon.findByIdAndDelete(id);
    if (!result) return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("delete coupon error:", error);
    return NextResponse.json({ error: "Failed to delete coupon." }, { status: 500 });
  }
}
