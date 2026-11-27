import { ADMIN_PERMISSIONS } from "@/lib/adminPermissions";
import { requirePagePermission } from "@/lib/adminAuth";

export default async function ReviewsLayout({ children }) {
  await requirePagePermission(ADMIN_PERMISSIONS.REVIEWS_MODERATE);
  return children;
}
