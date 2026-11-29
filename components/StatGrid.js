// A row of count tiles (dashboard and Home). Each item: { label, value, status?, tone?, note?, href?, linkLabel? }
// Tiles with a status get its color: a solid icon tile and a soft tint.
// With href, the whole tile is a link (e.g. to the dashboard filtered by that status).
import Link from "next/link";
import { STATUSES } from "@/lib/constants";

const TONES = {
  [STATUSES.PENDING]: {
    tint: "from-crimson-100/70",
    icon: "bg-crimson-600 text-white shadow-crimson-900/20",
    path: <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />,
  },
  [STATUSES.IN_PROGRESS]: {
    tint: "from-gold-100/80",
    icon: "bg-gold-400 text-brand-950 shadow-gold-900/20",
    path: <path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4 2.5-2.5z" />,
  },
  [STATUSES.RESOLVED]: {
    tint: "from-brand-100/70",
    icon: "bg-brand-700 text-white shadow-brand-900/20",
    path: <path d="M5 13l4 4L19 7" />,
  },
  users: {
    tint: "from-brand-50/80",
    icon: "bg-brand-950 text-white shadow-brand-900/20",
    path: <path d="M16 19a4 4 0 00-8 0M12 11a3 3 0 100-6 3 3 0 000 6zM20 19a3 3 0 00-3-3M17 11a2.5 2.5 0 000-5M4 19a3 3 0 013-3M7 11a2.5 2.5 0 010-5" />,
  },
  total: {
    tint: "from-slate-100/70",
    icon: "bg-slate-900 text-white shadow-slate-900/20",
    path: <path d="M4 7l8-4 8 4-8 4-8-4zM4 12l8 4 8-4M4 17l8 4 8-4" />,
  },
};

function Tile({ item, tone }) {
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600">
            {item.label}
            {item.note && <span className="font-normal text-slate-500"> · {item.note}</span>}
          </p>
          <p className="tabular mt-1.5 text-[34px] leading-none font-bold tracking-tight text-slate-900">{item.value}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-md ${tone.icon}`} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            {tone.path}
          </svg>
        </span>
      </div>
      {item.href && (
        <p className="mt-2.5 text-xs font-semibold text-slate-500 transition-colors group-hover:text-brand-700">
          {item.linkLabel || "View reports"} <span aria-hidden="true">→</span>
        </p>
      )}
    </>
  );
}

export default function StatGrid({ items }) {
  const cols = items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  return (
    <ul className={`mb-4 grid grid-cols-2 gap-3 lg:gap-4 ${cols}`}>
      {items.map((item, i) => {
        const tone = TONES[item.tone] || TONES[item.status] || TONES.total;
        const base = `relative block h-full overflow-hidden rounded-2xl bg-gradient-to-br ${tone.tint} to-transparent px-5 pt-4 pb-4`;
        return (
          // With an odd count, the last tile spans the row on phones.
          <li key={item.label} className={`glass rounded-2xl ${items.length % 2 && i === items.length - 1 ? "col-span-2 lg:col-span-1" : ""}`}>
            {item.href ? (
              <Link href={item.href} className={`group transition-shadow duration-200 hover:shadow-lg hover:shadow-slate-900/5 ${base}`}>
                <Tile item={item} tone={tone} />
              </Link>
            ) : (
              <div className={base}>
                <Tile item={item} tone={tone} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
