import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function AdminProductsLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.PRODUCTS_READ);
  return children;
}
