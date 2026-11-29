// Latest status changes across all reports (IT Support Home).
import Link from "next/link";
import { statusStyle } from "@/lib/status-styles";
import RelativeTime from "./RelativeTime";

export default function ActivityList({ items }) {
  return (
    <ol className="divide-y divide-slate-900/[0.06]">
      {items.map((item) => (
        <li key={`${item.reportId}-${item.at}`} className="flex gap-3 px-4 py-3 sm:px-5">
          <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${statusStyle(item.status).dot}`} aria-hidden="true" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="text-slate-600">
              <span className="font-medium text-slate-900">{item.by}</span> {item.submitted ? "reported" : "moved"}{" "}
              <Link href={`/dashboard/reports/${item.reportId}`} className="font-mono text-[13px] font-medium text-brand-700 hover:underline">
                {item.reportId}
              </Link>{" "}
              <span className="whitespace-nowrap text-slate-500">({item.pcNumber})</span>
              {!item.submitted && (
                <>
                  {" "}to <span className="font-medium text-slate-900">{item.status}</span>
                </>
              )}
            </p>
            {item.remarks && !item.submitted && <p className="mt-0.5 truncate text-slate-500">{item.remarks}</p>}
          </div>
          <span className="shrink-0 text-xs whitespace-nowrap text-slate-500">
            <RelativeTime iso={item.at} />
          </span>
        </li>
      ))}
    </ol>
  );
}
