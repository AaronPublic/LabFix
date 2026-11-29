// A small icon tile for each issue type, so reports are easy to scan.
// The tile is tinted with the report's status color when `status` is given.
// Icons are matched by name. Issue types the Admin adds (or renames) get the "…" icon.
import { statusStyle } from "@/lib/status-styles";

const PATHS = {
  "No display": (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4M9 8l6 4M15 8l-6 4" />
    </>
  ),
  "Won't turn on / won't boot": <path d="M12 3v8M6.3 7.3a8 8 0 1011.4 0" />,
  "No internet connection": <path d="M2 8.8a15 15 0 0120 0M5 12.6a10 10 0 0114 0M8.5 16.4a5 5 0 017 0M12 20h.01M3 3l18 18" />,
  "Keyboard or mouse problem": (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
    </>
  ),
  "Slow or freezing": <path d="M12 14l3-3M3.5 18a10 10 0 1117 0M12 18h.01" />,
  "Software problem": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M10 13l-2 2 2 2M14 13l2 2-2 2" />
    </>
  ),
};
const OTHER = <path d="M5 12h.01M12 12h.01M19 12h.01" />;

const SIZES = {
  md: { box: "h-10 w-10 rounded-xl", icon: "h-5 w-5" },
  lg: { box: "h-11 w-11 rounded-xl", icon: "h-[22px] w-[22px]" },
};

// `tint` overrides the colors (e.g. the selected tile in the report form).
export default function IssueIcon({ issueType, status, tint: customTint, size = "md" }) {
  const tint = customTint || (status ? statusStyle(status).badge : "bg-white/70 text-slate-600 ring-slate-900/10");
  const s = SIZES[size] || SIZES.md;
  return (
    <span className={`flex shrink-0 items-center justify-center ring-1 ring-inset ${s.box} ${tint}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={s.icon}>
        {PATHS[issueType] || OTHER}
      </svg>
    </span>
  );
}
