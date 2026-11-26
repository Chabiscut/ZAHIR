import { NextResponse } from "next/server";
import { requireAnyPermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import cloudinary from "@/lib/cloudinary";

export async function POST(request) {
  const authorization = await requireAnyPermission([
    ADMIN_PERMISSIONS.PRODUCTS_CREATE,
    ADMIN_PERMISSIONS.PRODUCTS_UPDATE,
  ]);
  if (authorization.response) return authorization.response;

  try {
    const { image, folder } = await request.json();
    if (!image) return NextResponse.json({ error: "No image provided" }, { status: 400 });

    const result = await cloudinary.uploader.upload(image, {
      folder: folder || "zahir/products",
      resource_type: "image",
    });

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (err) {
    console.error("upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 400 });
  }
}
