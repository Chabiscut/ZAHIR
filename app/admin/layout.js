import Link from "next/link";
import AdminNavigation from "@/components/AdminNavigation";
import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function AdminLayout({ children }) {
  const user = await requirePagePermission(ADMIN_PERMISSIONS.DASHBOARD_READ);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-brand">
          <span className="admin-brand-mark">Z</span>
          <span>
            <strong>ZAHIR</strong>
            <small>Commerce</small>
          </span>
        </Link>

        <div className="admin-sidebar-section">
          <span className="admin-nav-caption">Workspace</span>
          <AdminNavigation role={user.role} />
        </div>

        <div className="admin-sidebar-bottom">
          <span className="admin-sidebar-caption">Signed in as</span>
          <strong>{user.name || user.email || "Administrator"}</strong>
          <Link href="/" className="admin-store-link">
            <span aria-hidden="true">↗</span> View storefront
          </Link>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-kicker">ZAHIR / ADMINISTRATION</span>
            <p>Store management</p>
          </div>
          <div className="admin-topbar-status">
            <span className="admin-status-dot" />
            Admin workspace
          </div>
        </header>
        <main className="admin-content">{children}</main>
        <footer className="admin-footer">
          <span>ZAHIR Commerce</span>
          <span>Store administration</span>
        </footer>
      </div>
    </div>
  );
}
