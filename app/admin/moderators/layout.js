import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function ModeratorsLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.MODERATORS_MANAGE);
  return children;
}
