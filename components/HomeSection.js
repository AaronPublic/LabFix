// A titled white card used for each block on the Home page.
import Link from "next/link";
import { cardClass } from "@/lib/ui";

export default function HomeSection({ id, title, subtitle, link, children }) {
  return (
    <section aria-labelledby={id} className={`flex flex-col ${cardClass}`}>
      <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
        <div>
          <h2 id={id} className="font-semibold text-slate-900">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {link && (
          <Link href={link.href} className="shrink-0 rounded text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline">
            {link.label} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <div className="flex flex-1 flex-col border-t border-slate-900/[0.06]">{children}</div>
    </section>
  );
}
