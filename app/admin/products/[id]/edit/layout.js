import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function EditProductLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.PRODUCTS_UPDATE);
  return children;
}
