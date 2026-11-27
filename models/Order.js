import mongoose from "mongoose";

const OrderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    productSnapshot: {
      name: String,
      slug: String,
      image: String,
    },
    variantSize: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const AddressSchema = new mongoose.Schema(
  {
    fullName: String,
    phone: String,
    address: String,
    district: String,
    city: String,
    notes: String,
  },
  { _id: false }
);

const CouponSnapshotSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    type: { type: String, enum: ["percent", "fixed"], required: true },
    value: { type: Number, required: true },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    clientOrderId: { type: String, unique: true, sparse: true },
  orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    guestEmail: { type: String },
    items: { type: [OrderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    coupon: { type: CouponSnapshotSchema, default: undefined },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "BDT" },
    shippingAddress: { type: AddressSchema, required: true },
    paymentMethod: {
      type: String,
      enum: ["cod", "bkash", "nagad", "bank_transfer", "gateway"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    paymentReference: { type: String },
    paymentReferenceSubmittedAt: { type: Date },
    paymentSubmissionTokenHash: { type: String, select: false },
    orderStatus: {
      type: String,
      enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    statusHistory: [
      {
        status: String,
        at: { type: Date, default: Date.now },
        note: String,
      },
    ],
  },
  { timestamps: true }
);

OrderSchema.index({ user: 1, createdAt: -1 });

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
