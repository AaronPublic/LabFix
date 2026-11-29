// Activity timeline: every status change of a report, newest first.
import { formatDateTime } from "@/lib/format";
import Paginated from "./Paginated";
import { statusStyle } from "@/lib/status-styles";

export default function Timeline({ history }) {
  const items = [...history].reverse();

  return (
    <Paginated pageSize={3} label="updates" controlsClassName="-mx-5 -mb-4 mt-3 border-t border-slate-900/[0.06]">
      {items.map((item, index) => (
        <li key={index} className="relative flex gap-3 pb-3 last:pb-0">
          {/* Line connecting the dots */}
          {index < items.length - 1 && <span className="absolute top-4 bottom-0 left-[4.5px] w-px bg-slate-200" aria-hidden="true" />}
          <span className={`relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white/80 ${statusStyle(item.status).dot}`} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900">{item.status}</p>
            <p className="text-xs text-slate-500">
              <time dateTime={item.at}>{formatDateTime(item.at)}</time> · {item.by}
            </p>
            {item.remarks && <p className="mt-0.5 text-sm text-slate-700">{item.remarks}</p>}
          </div>
        </li>
      ))}
    </Paginated>
  );
}
