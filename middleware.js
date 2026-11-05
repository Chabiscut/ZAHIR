import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  try {
    const { pathname } = req.nextUrl;
    const user = req.auth?.user;

    if (pathname.startsWith("/admin")) {
      if (!user) {
        const url = new URL("/login", req.url);
        url.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(url);
      }
      if (user.role !== "admin") {
        return NextResponse.redirect(new URL("/", req.url));
      }
    }

    if (pathname.startsWith("/account") && !user) {
      const url = new URL("/login", req.url);
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  } catch (err) {
    console.error("middleware error:", err);
    return NextResponse.next();
  }
});

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
