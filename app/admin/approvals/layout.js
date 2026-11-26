import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function ApprovalsLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.PRODUCT_APPROVALS_REVIEW);
  return children;
}
