// The newest audit log entries (Admin Home), a few at a time.
// Each row: who did it (avatar with a colored dot), what happened, and when.
// The full, filterable log is on /admin/audit.
import Link from "next/link";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { statusStyle } from "@/lib/status-styles";
import Paginated from "./Paginated";
import RelativeTime from "./RelativeTime";

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

// Report events use the status color. Everything else gets a color by kind.
export function auditDot(entry) {
  if (entry.targetType === "report") return statusStyle(entry.details?.status).dot;
  if (entry.action === AUDIT_ACTIONS.LOGIN_FAILED || entry.action === AUDIT_ACTIONS.USER_DEACTIVATED) return "bg-crimson-600";
  if (entry.action === AUDIT_ACTIONS.LOGIN) return "bg-slate-400";
  return "bg-brand-950";
}

// Report ids in the summary become links to the report.
export function AuditSummary({ entry }) {
  if (entry.targetType !== "report" || !entry.targetId || !entry.summary.includes(entry.targetId)) return entry.summary;
  const [before, ...rest] = entry.summary.split(entry.targetId);
  return (
    <>
      {before}
      <Link href={`/dashboard/reports/${entry.targetId}`} className="font-mono text-[13px] font-medium text-brand-700 hover:underline">
        {entry.targetId}
      </Link>
      {rest.join(entry.targetId)}
    </>
  );
}

export default function ActivityList({ items, pageSize = 4 }) {
  return (
    <Paginated pageSize={pageSize} label="events" className="flex-1 divide-y divide-slate-900/[0.06]">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 px-5 py-3">
          <span className="relative h-10 w-10 shrink-0" aria-hidden="true">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-xs font-semibold text-slate-700 ring-1 ring-slate-900/10">
              {initials(item.actorName) || "?"}
            </span>
            <span className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white ${auditDot(item)}`} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-snug text-slate-600">
              <span className="font-semibold text-slate-900">{item.actorName}</span> · <AuditSummary entry={item} />
            </p>
            <p className="mt-1 truncate text-xs text-slate-500">
              <RelativeTime iso={item.at} />
              {item.details?.remarks && ` · ${item.details.remarks}`}
            </p>
          </div>
        </li>
      ))}
    </Paginated>
  );
}
