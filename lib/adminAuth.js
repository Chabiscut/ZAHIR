import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { hasAdminPermission } from "@/lib/adminPermissions";

export async function requirePermission(permission) {
  const session = await auth();
  if (!session?.user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  if (!hasAdminPermission(session.user.role, permission)) {
    return {
      user: null,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { user: session.user, response: null };
}

export async function requireAnyPermission(permissions) {
  const session = await auth();
  if (!session?.user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  if (!permissions.some((permission) => hasAdminPermission(session.user.role, permission))) {
    return {
      user: null,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { user: session.user, response: null };
}

export async function requirePagePermission(permission) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }
  if (!hasAdminPermission(session.user.role, permission)) {
    redirect("/admin/forbidden");
  }
  return session.user;
}
