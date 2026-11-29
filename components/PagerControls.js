// "1–3 of 8" with Previous / Next arrows. Used two ways:
//   - with onPrev / onNext (client lists, see Paginated.js)
//   - with prevHref / nextHref (URL pages, e.g. /dashboard?page=2)
// A missing handler or link means that direction is disabled.
import Link from "next/link";

const ARROWS = {
  prev: <path d="M15 18l-6-6 6-6" />,
  next: <path d="M9 18l6-6-6-6" />,
};

function Arrow({ dir, onClick, href, label }) {
  const className =
    "flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 ring-1 ring-slate-900/10 ring-inset transition-colors duration-150 hover:bg-white/80 hover:text-slate-900";
  const icon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      {ARROWS[dir]}
    </svg>
  );

  if (href) {
    return (
      <Link href={href} aria-label={label} className={className} scroll={false}>
        {icon}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={label} className={className}>
        {icon}
      </button>
    );
  }
  return (
    <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 ring-1 ring-slate-900/5 ring-inset">
      {icon}
    </span>
  );
}

export default function PagerControls({ from, to, total, label = "items", onPrev, onNext, prevHref, nextHref, className = "" }) {
  return (
    <nav aria-label={`More ${label}`} className={`flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5 ${className}`}>
      <p className="tabular text-xs text-slate-500" aria-live="polite">
        {from}–{to} of {total} {label}
      </p>
      <div className="flex gap-1.5">
        <Arrow dir="prev" onClick={onPrev} href={prevHref} label={`Previous ${label}`} />
        <Arrow dir="next" onClick={onNext} href={nextHref} label={`Next ${label}`} />
      </div>
    </nav>
  );
}
