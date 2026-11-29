// Dashboard filters: status tabs (with counts) and a lab picker.
// Everything lives in the URL (e.g. /dashboard?lab=lab-1&status=Pending),
// so filters can be shared and work even without JavaScript.
import Link from "next/link";
import { STATUS_LIST } from "@/lib/constants";
import { statusStyle } from "@/lib/status-styles";
import { buttonClass, inputClass } from "@/lib/ui";

function href({ lab, status }) {
  const params = new URLSearchParams();
  if (lab) params.set("lab", lab);
  if (status) params.set("status", status);
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}

export default function Filters({ labs, lab, status, counts }) {
  const tabs = [{ value: "", label: "All", count: counts.total }, ...STATUS_LIST.map((s) => ({ value: s, label: s, count: counts[s] }))];

  return (
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Filter by status" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="inline-flex gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {tabs.map((tab) => {
            const active = status === tab.value;
            return (
              <li key={tab.label}>
                <Link
                  href={href({ lab, status: tab.value })}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-9 items-center gap-2 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                    active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {tab.value && <span className={`h-1.5 w-1.5 rounded-full ${statusStyle(tab.value).dot}`} aria-hidden="true" />}
                  {tab.label}
                  <span className={`tabular text-xs ${active ? "text-slate-300" : "text-slate-400"}`}>{tab.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form method="get" className="flex items-center gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="lab" className="sr-only">
          Lab
        </label>
        <select id="lab" name="lab" defaultValue={lab} className={`${inputClass()} lg:w-56`}>
          <option value="">All labs</option>
          {labs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonClass("secondary")}>
          Apply
        </button>
        {(lab || status) && (
          <Link href="/dashboard" className={buttonClass("ghost")}>
            Clear
          </Link>
        )}
      </form>
    </div>
  );
}
