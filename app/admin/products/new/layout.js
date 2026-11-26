import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function NewProductLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.PRODUCTS_CREATE);
  return children;
}
