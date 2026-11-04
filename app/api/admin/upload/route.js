import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import cloudinary from "@/lib/cloudinary";

export async function POST(request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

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
