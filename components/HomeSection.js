// A titled glass card used for each block on the Home page.
// Optional: an icon tile next to the title, a count on the right, and a "See all" link.
import Link from "next/link";
import { cardClass } from "@/lib/ui";

export default function HomeSection({ id, title, subtitle, icon, count, link, children }) {
  return (
    <section aria-labelledby={id} className={`flex flex-col ${cardClass}`}>
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          {icon && (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md shadow-brand-900/25" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                {icon}
              </svg>
            </span>
          )}
          <div className="min-w-0">
            <h2 id={id} className="text-base font-bold tracking-tight text-slate-900">
              {title}
            </h2>
            {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {link ? (
          <Link href={link.href} className="shrink-0 rounded text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline">
            {link.label} <span aria-hidden="true">→</span>
          </Link>
        ) : (
          count !== undefined && (
            <span className="tabular shrink-0 rounded-full bg-slate-900 px-2.5 py-0.5 text-sm font-bold text-white ring-1 ring-slate-900/10 ring-inset">
              {count}
            </span>
          )
        )}
      </div>
      <div className="flex flex-1 flex-col border-t border-slate-900/[0.06]">{children}</div>
    </section>
  );
}
