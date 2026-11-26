import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function AdminOrdersLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.ORDERS_READ);
  return children;
}
