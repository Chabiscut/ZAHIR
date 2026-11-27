import mongoose from "mongoose";
import { ADMIN_ROLE_VALUES } from "@/lib/adminPermissions";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: { type: String },
    provider: { type: String, default: "google" },
    providerId: { type: String },
    role: { type: String, enum: ["customer", ...ADMIN_ROLE_VALUES], default: "customer" },
    wishlist: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
