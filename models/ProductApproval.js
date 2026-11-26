import mongoose from "mongoose";

const ProductApprovalSchema = new mongoose.Schema(
  {
    action: { type: String, enum: ["create", "update", "delete"], required: true },
    productId: { type: String },
    productName: { type: String, required: true, trim: true },
    proposedProduct: { type: mongoose.Schema.Types.Mixed },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    requesterEmail: { type: String, required: true, lowercase: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "processing", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewerEmail: { type: String, lowercase: true, trim: true },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

ProductApprovalSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.ProductApproval ||
  mongoose.model("ProductApproval", ProductApprovalSchema);
