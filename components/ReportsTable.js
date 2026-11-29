// Reports list for IT Support: a table on large screens, cards on phones.
// Each row links to the report's details page.
import Link from "next/link";
import { cardClass } from "@/lib/ui";
import RelativeTime from "./RelativeTime";
import StatusBadge from "./StatusBadge";

const reportHref = (id) => `/dashboard/reports/${id}`;

export default function ReportsTable({ reports, footer = null }) {
  return (
    <>
      {/* Desktop / tablet table */}
      <div className={`hidden overflow-hidden md:block ${cardClass}`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-900/[0.06] bg-white/40 text-xs text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-2.5 font-medium">Report</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Issue</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Lab / PC</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Reported by</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Reported</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-5 py-2.5">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900/[0.06]">
            {reports.map((r) => (
              <tr key={r.id} className="group transition-colors duration-150 hover:bg-white/60">
                <td className="px-5 py-2.5">
                  <Link href={reportHref(r.id)} className="font-mono text-[13px] font-medium text-slate-900 group-hover:text-brand-700">
                    {r.id}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-slate-900">{r.issueType}</td>
                <td className="px-4 py-2.5">
                  <p className="text-slate-900">{r.labName}</p>
                  <p className="font-mono text-xs text-slate-500">{r.pcNumber}</p>
                </td>
                <td className="px-4 py-2.5 text-slate-600">{r.reporterName}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                  <RelativeTime iso={r.createdAt} />
                </td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={r.status} />
                </td>
                <td className="px-5 py-2.5 text-right">
                  <Link
                    href={reportHref(r.id)}
                    aria-label={`Open ${r.id}`}
                    className="inline-flex h-8 items-center rounded-md px-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
                  >
                    Open <span aria-hidden="true" className="ml-1 transition-transform duration-150 group-hover:translate-x-0.5">→</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {footer}
      </div>

      {/* Mobile cards: the whole card is the link */}
      <ul className="space-y-2.5 md:hidden">
        {reports.map((r) => (
          <li key={r.id}>
            <Link href={reportHref(r.id)} className={`block p-4 transition-colors duration-150 active:bg-white/80 ${cardClass}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium text-slate-900">{r.issueType}</p>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-1 text-sm text-slate-500">
                <span className="font-mono text-[13px]">{r.id}</span> · {r.labName} · <span className="whitespace-nowrap">{r.pcNumber}</span>
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {r.reporterName} · <RelativeTime iso={r.createdAt} />
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {footer && <div className={`mt-2.5 md:hidden ${cardClass}`}>{footer}</div>}
    </>
  );
}
