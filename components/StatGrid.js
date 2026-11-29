// A row of counts (dashboard and Home). Each item: { label, value, status?, note?, href? }
// With href, the whole tile is a link (e.g. to the dashboard filtered by that status).
import Link from "next/link";
import { statusStyle } from "@/lib/status-styles";

function Tile({ item }) {
  return (
    <>
      <p className="flex items-center gap-2 text-sm text-slate-600">
        {item.status && <span className={`h-2 w-2 rounded-full ${statusStyle(item.status).dot}`} aria-hidden="true" />}
        {item.label}
      </p>
      <p className="tabular mt-2 text-3xl font-semibold tracking-tight text-slate-900">{item.value}</p>
      {item.note && <p className="mt-1 text-xs text-slate-500">{item.note}</p>}
    </>
  );
}

export default function StatGrid({ items }) {
  const cols = items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  return (
    <ul className={`mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 ${cols}`}>
      {items.map((item, i) => (
        // With an odd count, the last tile spans the row on phones.
        <li key={item.label} className={`bg-white ${items.length % 2 && i === items.length - 1 ? "col-span-2 lg:col-span-1" : ""}`}>
          {item.href ? (
            <Link href={item.href} className="block h-full p-4 transition-colors duration-150 hover:bg-slate-50 focus-visible:-outline-offset-2 sm:p-5">
              <Tile item={item} />
            </Link>
          ) : (
            <div className="p-4 sm:p-5">
              <Tile item={item} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
