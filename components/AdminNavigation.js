"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_PERMISSIONS, hasAdminPermission } from "@/lib/adminPermissions";

const navigation = [
  { href: "/admin", label: "Overview", icon: "overview", permission: ADMIN_PERMISSIONS.DASHBOARD_READ },
  { href: "/admin/orders", label: "Orders", icon: "orders", permission: ADMIN_PERMISSIONS.ORDERS_READ },
  { href: "/admin/products", label: "Products", icon: "products", permission: ADMIN_PERMISSIONS.PRODUCTS_READ },
  { href: "/admin/coupons", label: "Coupons", icon: "coupons", permission: ADMIN_PERMISSIONS.COUPONS_READ },
  { href: "/admin/moderators", label: "Moderators", icon: "moderators", permission: ADMIN_PERMISSIONS.MODERATORS_MANAGE },
  { href: "/admin/approvals", label: "Approvals", icon: "approvals", permission: ADMIN_PERMISSIONS.PRODUCT_APPROVALS_REVIEW },
  { href: "/admin/reviews", label: "Reviews", icon: "reviews", permission: ADMIN_PERMISSIONS.REVIEWS_MODERATE },
];

function NavigationIcon({ name }) {
  const common = {
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (name === "overview") {
    return <svg {...common}><rect x="2.75" y="2.75" width="5.5" height="5.5" rx="1" /><rect x="11.75" y="2.75" width="5.5" height="5.5" rx="1" /><rect x="2.75" y="11.75" width="5.5" height="5.5" rx="1" /><rect x="11.75" y="11.75" width="5.5" height="5.5" rx="1" /></svg>;
  }
  if (name === "orders") {
    return <svg {...common}><path d="M6.5 3.75h-2A1.75 1.75 0 0 0 2.75 5.5v10.75A1.75 1.75 0 0 0 4.5 18h11a1.75 1.75 0 0 0 1.75-1.75V5.5A1.75 1.75 0 0 0 15.5 3.75h-2" /><rect x="6.5" y="2" width="7" height="3.5" rx="1" /><path d="M6.5 9h7M6.5 12.5h7" /></svg>;
  }
  if (name === "moderators") {
    return <svg {...common}><circle cx="7" cy="7" r="3" /><path d="M1.75 17a5.25 5.25 0 0 1 10.5 0M15 7v6M12 10h6" /></svg>;
  }
  if (name === "approvals") {
    return <svg {...common}><path d="m3 10 4.25 4.25L17 4.5" /><path d="M17 10v5.5A1.5 1.5 0 0 1 15.5 17h-11A1.5 1.5 0 0 1 3 15.5v-11A1.5 1.5 0 0 1 4.5 3H13" /></svg>;
  }
  if (name === "reviews") {
    return <svg {...common}><path d="m10 2.5 2.3 4.65 5.13.75-3.72 3.63.88 5.12L10 14.23l-4.59 2.42.88-5.12L2.57 7.9l5.13-.75L10 2.5Z" /></svg>;
  }
  if (name === "coupons") {
    return <svg {...common}><path d="M3 5.5h14v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4v-3Z" /><path d="M10 6.5v2m0 3v2" /></svg>;
  }
  return <svg {...common}><path d="M7 2.5h6v3l2.5 2.25v8.5a1.75 1.75 0 0 1-1.75 1.75h-7.5A1.75 1.75 0 0 1 4.5 16.25v-8.5L7 5.5z" /><path d="M7 5.5h6M4.5 9h11" /></svg>;
}

export default function AdminNavigation({ role }) {
  const pathname = usePathname();
  const permittedNavigation = navigation.filter((item) => hasAdminPermission(role, item.permission));

  return (
    <nav className="admin-navigation" aria-label="Admin navigation">
      {permittedNavigation.map((item) => {
        const active = item.href === "/admin"
          ? pathname === item.href
          : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`admin-nav-link${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <NavigationIcon name={item.icon} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
