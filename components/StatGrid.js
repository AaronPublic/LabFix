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
        {item.note && <span className="text-xs text-slate-400">· {item.note}</span>}
      </p>
      <p className="tabular mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">{item.value}</p>
      
    </>
  );
}

export default function StatGrid({ items }) {
  const cols = items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  return (
    <ul className={`mb-5 grid grid-cols-2 gap-3 ${cols}`}>
      {items.map((item, i) => (
        // With an odd count, the last tile spans the row on phones.
        <li key={item.label} className={`glass overflow-hidden rounded-2xl ${items.length % 2 && i === items.length - 1 ? "col-span-2 lg:col-span-1" : ""}`}>
          {item.href ? (
            <Link href={item.href} className="block h-full rounded-2xl px-4 py-3.5 transition-colors duration-150 hover:bg-white/50 sm:px-5">
              <Tile item={item} />
            </Link>
          ) : (
            <div className="px-4 py-3.5 sm:px-5">
              <Tile item={item} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
