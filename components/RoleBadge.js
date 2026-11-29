// A small pill with the role name. Admin is dark, IT Support yellow, Reporter plain.
import { ROLE_LABELS, ROLES } from "@/lib/constants";

const STYLES = {
  [ROLES.ADMIN]: "bg-brand-950 text-white ring-brand-950",
  [ROLES.IT_SUPPORT]: "bg-gold-50 text-gold-900 ring-gold-200",
  [ROLES.REPORTER]: "bg-white/80 text-slate-700 ring-slate-900/10",
};

export default function RoleBadge({ role }) {
  if (!role) return null;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${STYLES[role] || STYLES[ROLES.REPORTER]}`}>
      {ROLE_LABELS[role] || role}
    </span>
  );
}
