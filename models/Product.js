import mongoose from "mongoose";

const VariantSchema = new mongoose.Schema(
  {
    size: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    sku: { type: String },
  },
  { _id: false }
);

const ImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    alt: { type: String },
  },
  { _id: false }
);

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    images: { type: [ImageSchema], default: [] },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    currency: { type: String, default: "BDT" },
    category: { type: String, default: "Perfume" },
    brand: { type: String, default: "", trim: true },
    gender: { type: String, enum: ["", "Men", "Women", "Unisex", "Kids"], default: "" },
    season: { type: [String], default: [] },
    collection: { type: String, default: "all" },
    fragranceFamily: { type: String, default: "" },
    topNotes: { type: [String], default: [] },
    middleNotes: { type: [String], default: [] },
    baseNotes: { type: [String], default: [] },
    concentration: { type: String, default: "" },
    longevity: { type: String, default: "" },
    projection: { type: String, default: "" },
    variants: { type: [VariantSchema], default: [] },
    stock: { type: Number, default: 0, min: 0 },
    published: { type: Boolean, default: false },
  },
  { timestamps: true, suppressReservedKeysWarning: true }
);

ProductSchema.index({ published: 1, collection: 1 });
ProductSchema.index({ published: 1, category: 1, brand: 1, price: 1 });
ProductSchema.index({ name: "text", description: "text" });

export default mongoose.models.Product || mongoose.model("Product", ProductSchema);
