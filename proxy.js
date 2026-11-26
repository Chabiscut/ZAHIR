import NextAuth from "next-auth";
import authConfig from "@/auth.config";
import { ADMIN_PERMISSIONS, hasAdminPermission } from "@/lib/adminPermissions";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((request) => {
  try {
    const { pathname } = request.nextUrl;
    const user = request.auth?.user;

    if (pathname.startsWith("/admin")) {
      if (!user) {
        const url = new URL("/login", request.url);
        url.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(url);
      }
      if (!hasAdminPermission(user.role, ADMIN_PERMISSIONS.DASHBOARD_READ)) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    }

    if (pathname.startsWith("/account") && !user) {
      const url = new URL("/login", request.url);
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  } catch (error) {
    console.error("proxy authorization error:", error);
    return new NextResponse("Unable to verify access", { status: 503 });
  }
});

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
