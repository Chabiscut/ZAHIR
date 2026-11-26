import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import ProductApproval from "@/models/ProductApproval";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from "@/lib/adminPermissions";

export async function GET() {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.PRODUCTS_READ);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ products });
  } catch (err) {
    console.error("list products error:", err);
    return NextResponse.json({ error: "Failed to list" }, { status: 500 });
  }
}

export async function POST(request) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.PRODUCTS_CREATE);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const body = await request.json();
    if (authorization.user.role === ADMIN_ROLES.MODERATOR) {
      const proposedProduct = new Product(body);
      await proposedProduct.validate();
      const approval = await ProductApproval.create({
        action: "create",
        productName: proposedProduct.name,
        proposedProduct: proposedProduct.toObject(),
        requestedBy: authorization.user.id,
        requesterEmail: authorization.user.email,
      });
      return NextResponse.json({ request: approval, status: "pending" }, { status: 202 });
    }

    const product = await Product.create(body);
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("create product error:", err);
    return NextResponse.json({ error: err.message || "Failed to create product" }, { status: 400 });
  }
}
