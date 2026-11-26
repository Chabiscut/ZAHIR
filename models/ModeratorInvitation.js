import mongoose from "mongoose";

const ModeratorInvitationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tokenHash: { type: String, required: true, index: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    invitedByEmail: { type: String, required: true, lowercase: true, trim: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export default mongoose.models.ModeratorInvitation ||
  mongoose.model("ModeratorInvitation", ModeratorInvitationSchema);
