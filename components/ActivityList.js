// Latest status changes across all reports (IT Support Home), a few at a time.
// Each row: who did it (avatar with a status dot), what changed, and when.
import Link from "next/link";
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

export default function ActivityList({ items, pageSize = 4 }) {
  return (
    <Paginated pageSize={pageSize} label="updates" className="flex-1 divide-y divide-slate-900/[0.06]">
      {items.map((item) => (
        <li key={`${item.reportId}-${item.at}`} className="flex gap-3 px-5 py-3">
          <span className="relative h-10 w-10 shrink-0" aria-hidden="true">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-xs font-semibold text-slate-700 ring-1 ring-slate-900/10">
              {initials(item.by)}
            </span>
            <span className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white ${statusStyle(item.status).dot}`} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-snug text-slate-600">
              <span className="font-semibold text-slate-900">{item.by}</span> {item.submitted ? "reported" : "moved"}{" "}
              <Link href={`/dashboard/reports/${item.reportId}`} className="font-mono text-[13px] font-medium text-brand-700 hover:underline">
                {item.reportId}
              </Link>
              {!item.submitted && (
                <>
                  {" "}to <span className="font-semibold text-slate-900">{item.status}</span>
                </>
              )}
            </p>
            <p className="mt-1 truncate text-xs text-slate-500">
              <RelativeTime iso={item.at} />
              {item.remarks && !item.submitted && ` · ${item.remarks}`}
            </p>
          </div>
        </li>
      ))}
    </Paginated>
  );
}
