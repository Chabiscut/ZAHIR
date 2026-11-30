"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import { ADMIN_PERMISSIONS, hasAdminPermission } from "@/lib/adminPermissions";

export default function ProfileMenu() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <Link href="/account" className="btn btn-outline btn-sm profile-link">
        Account
      </Link>
    );
  }

  if (!session?.user) {
    return (
      <Link href="/login" className="btn btn-outline btn-sm profile-link">
        Sign in
      </Link>
    );
  }

  const user = session.user;
  const canAccessAdmin = hasAdminPermission(user.role, ADMIN_PERMISSIONS.DASHBOARD_READ);
  const initials = user.name
    ?.split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

  return (
    <>
      {canAccessAdmin && (
        <Link href="/admin" className="btn btn-outline btn-sm profile-link">
          Admin panel
        </Link>
      )}
      {/* DaisyUI dropdown replaces the custom <details> menu */}
      <div className="dropdown dropdown-end">
        <div tabIndex={0} role="button" className="profile-menu-trigger" aria-label="Open profile menu">
          {user.image ? (
            <img className="profile-avatar" src={user.image} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="profile-avatar profile-avatar-fallback" aria-hidden="true">{initials}</span>
          )}
          <span className="profile-menu-name">{user.name || "My account"}</span>
        </div>
        <div tabIndex={0} className="dropdown-content profile-menu-panel z-[60] mt-3">
          <div className="profile-menu-user">
            <strong>{user.name || "ZAHIR customer"}</strong>
            <span>{user.email}</span>
          </div>
          <Link href="/account" className="profile-menu-link">View profile and orders</Link>
          <SignOutButton className="profile-menu-logout" />
        </div>
      </div>
    </>
  );
}
