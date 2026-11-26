import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import ProductApproval from "@/models/ProductApproval";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from "@/lib/adminPermissions";

export async function PUT(request, { params }) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.PRODUCTS_UPDATE);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const { id } = await params;
    const body = await request.json();
    if (authorization.user.role === ADMIN_ROLES.MODERATOR) {
      const currentProduct = await Product.findById(id);
      if (!currentProduct) return NextResponse.json({ error: "Not found" }, { status: 404 });

      const proposedProduct = new Product({ ...currentProduct.toObject(), ...body });
      await proposedProduct.validate();
      const changes = proposedProduct.toObject();
      delete changes._id;
      delete changes.__v;
      delete changes.createdAt;
      delete changes.updatedAt;

      const approval = await ProductApproval.create({
        action: "update",
        productId: id,
        productName: proposedProduct.name,
        proposedProduct: changes,
        requestedBy: authorization.user.id,
        requesterEmail: authorization.user.email,
      });
      return NextResponse.json({ request: approval, status: "pending" }, { status: 202 });
    }

    const product = await Product.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (err) {
    console.error("update product error:", err);
    return NextResponse.json({ error: err.message || "Failed to update" }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.PRODUCTS_DELETE);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const { id } = await params;
    if (authorization.user.role === ADMIN_ROLES.MODERATOR) {
      const product = await Product.findById(id);
      if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });

      const approval = await ProductApproval.create({
        action: "delete",
        productId: id,
        productName: product.name,
        requestedBy: authorization.user.id,
        requesterEmail: authorization.user.email,
      });
      return NextResponse.json({ request: approval, status: "pending" }, { status: 202 });
    }

    const product = await Product.findByIdAndDelete(id);
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("delete product error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 400 });
  }
}
