import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { hashModeratorInvitationToken } from "@/lib/moderatorInvitations";
import ModeratorInvitation from "@/models/ModeratorInvitation";
import User from "@/models/User";
import { ADMIN_ROLES } from "@/lib/adminPermissions";

const acceptSchema = z.object({
  token: z.string().min(20).max(200),
});

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Sign in with the invited Google account first." }, { status: 401 });
  }

  const parsed = acceptSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "This moderator invitation link is invalid." }, { status: 400 });
  }

  let consumedInvitation;
  try {
    await connectDB();
    const email = session.user.email.trim().toLowerCase();
    const tokenHash = hashModeratorInvitationToken(parsed.data.token);
    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json({ error: "Sign in with the Google account that received this invitation." }, { status: 403 });
    }

    const invitation = await ModeratorInvitation.findOne({ tokenHash });
    if (!invitation) {
      return NextResponse.json({ error: "This invitation is invalid, expired, or has already been used." }, { status: 410 });
    }

    if (invitation.email !== email) {
      return NextResponse.json({
        error: `This invitation was issued to ${invitation.email}. Sign in with that Google account to accept it.`,
      }, { status: 403 });
    }

    if (invitation.expiresAt <= new Date()) {
      await invitation.deleteOne();
      return NextResponse.json({ error: "This invitation has expired. Ask the administrator to create a new link." }, { status: 410 });
    }

    if (user.role === ADMIN_ROLES.MODERATOR) {
      await invitation.deleteOne();
      return NextResponse.json({ success: true, role: user.role });
    }
    if (user.role !== "customer") {
      return NextResponse.json({ error: "Only customer accounts can accept moderator invitations." }, { status: 409 });
    }

    consumedInvitation = await ModeratorInvitation.findOneAndDelete({
      _id: invitation._id,
      email,
      tokenHash,
      expiresAt: { $gt: new Date() },
    });
    if (!consumedInvitation) {
      return NextResponse.json({ error: "This invitation is invalid, expired, or has already been used." }, { status: 410 });
    }

    user.role = ADMIN_ROLES.MODERATOR;
    await user.save();
    consumedInvitation = null;
    return NextResponse.json({ success: true, role: user.role });
  } catch (error) {
    if (consumedInvitation) {
      try {
        await ModeratorInvitation.create(consumedInvitation.toObject());
      } catch (restoreError) {
        console.error("restore moderator invitation error:", restoreError);
      }
    }
    console.error("accept moderator invitation error:", error);
    return NextResponse.json({ error: "Failed to accept moderator invitation." }, { status: 500 });
  }
}
