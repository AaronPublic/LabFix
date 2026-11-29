// Every /admin page is for the Admin only. Other roles go to their Home.
// Each page and every /api/admin route checks again, to be safe.
import { ROLES } from "@/lib/constants";
import { requireRole } from "@/lib/session";

export default async function AdminLayout({ children }) {
  await requireRole(ROLES.ADMIN);
  return children;
}
