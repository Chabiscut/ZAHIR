import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import ModeratorInvitation from "@/models/ModeratorInvitation";
import { requirePermission } from "@/lib/adminAuth";
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from "@/lib/adminPermissions";
import { createModeratorInvitationToken } from "@/lib/moderatorInvitations";

const INVITATION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const inviteSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
});

const revokeSchema = z.object({
  userId: z.string().refine((value) => mongoose.isValidObjectId(value)).optional(),
  invitationId: z.string().refine((value) => mongoose.isValidObjectId(value)).optional(),
}).refine(({ userId, invitationId }) => Boolean(userId) !== Boolean(invitationId));

export async function GET() {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.MODERATORS_MANAGE);
  if (authorization.response) return authorization.response;

  try {
    await connectDB();
    const [moderators, invitations] = await Promise.all([
      User.find({ role: ADMIN_ROLES.MODERATOR }).select("name email createdAt").sort({ createdAt: -1 }).lean(),
      ModeratorInvitation.find()
        .select("email invitedByEmail createdAt expiresAt")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return NextResponse.json({ moderators, invitations });
  } catch (error) {
    console.error("list moderators error:", error);
    return NextResponse.json({ error: "Failed to load moderator access." }, { status: 500 });
  }
}

export async function POST(request) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.MODERATORS_MANAGE);
  if (authorization.response) return authorization.response;

  const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    await connectDB();
    const { email } = parsed.data;
    const user = await User.findOne({ email });
    if (user) {
      if (user.role === ADMIN_ROLES.MODERATOR) {
        return NextResponse.json({ error: "This account already has moderator access." }, { status: 409 });
      }
      if (user.role !== "customer") {
        return NextResponse.json({ error: "Only customer accounts can accept moderator invitations." }, { status: 409 });
      }
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL;
    if (!siteUrl) {
      return NextResponse.json({ error: "Set NEXT_PUBLIC_SITE_URL to issue moderator invitations." }, { status: 500 });
    }

    const { token, tokenHash } = createModeratorInvitationToken();
    const expiresAt = new Date(Date.now() + INVITATION_LIFETIME_MS);
    await ModeratorInvitation.findOneAndUpdate(
      { email },
      {
        $set: {
          tokenHash,
          invitedBy: authorization.user.id,
          invitedByEmail: authorization.user.email,
          expiresAt,
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    const invitationUrl = new URL("/moderator-invitation/accept", siteUrl);
    invitationUrl.searchParams.set("token", token);
    return NextResponse.json({
      status: "invited",
      email,
      invitationUrl: invitationUrl.toString(),
      expiresAt,
    }, { status: 201 });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ error: "A moderator invitation is already pending for this email." }, { status: 409 });
    }
    console.error("invite moderator error:", error);
    return NextResponse.json({ error: "Failed to grant moderator access." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const authorization = await requirePermission(ADMIN_PERMISSIONS.MODERATORS_MANAGE);
  if (authorization.response) return authorization.response;

  const parsed = revokeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Select one moderator or pending invitation to revoke." }, { status: 400 });
  }

  try {
    await connectDB();
    if (parsed.data.userId) {
      const moderator = await User.findOne({
        _id: parsed.data.userId,
        role: ADMIN_ROLES.MODERATOR,
      });
      if (!moderator) return NextResponse.json({ error: "Moderator not found." }, { status: 404 });

      moderator.role = "customer";
      await moderator.save();
      return NextResponse.json({ success: true });
    }

    const invitation = await ModeratorInvitation.findByIdAndDelete(parsed.data.invitationId);
    if (!invitation) return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("revoke moderator access error:", error);
    return NextResponse.json({ error: "Failed to revoke moderator access." }, { status: 500 });
  }
}
