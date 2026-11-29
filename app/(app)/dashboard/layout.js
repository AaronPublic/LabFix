// Every /dashboard page is for staff: IT Support and Admin.
// The check runs here (before loading.js starts streaming) so wrong-role
// users get a real redirect. Each page also checks again, to be safe.
import { STAFF_ROLES } from "@/lib/constants";
import { requireRole } from "@/lib/session";

export default async function DashboardLayout({ children }) {
  await requireRole(STAFF_ROLES);
  return children;
}
