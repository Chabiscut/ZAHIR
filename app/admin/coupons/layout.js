import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function AdminCouponsLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.COUPONS_READ);
  return children;
}
