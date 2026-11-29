// Decorative "lab map" for the login panel: a lab's PCs as a grid, with a
// few marked in the status colors. Shows what LabFix does at a glance.
// Purely decorative, so it is hidden from screen readers.
const COLS = 6;
const ROWS = 4;

// PC number -> status shown on the map
const MARKED = {
  7: "pending",
  12: "progress",
  20: "resolved",
};

const TILE = {
  pending: "bg-crimson-400/20 ring-crimson-300/50 text-crimson-100",
  progress: "bg-gold-300/10 ring-gold-300/60 text-gold-100",
  resolved: "bg-brand-300/20 ring-brand-200/50 text-brand-50",
};

const DOT = {
  pending: "bg-crimson-400",
  progress: "bg-gold-400",
  resolved: "bg-brand-200",
};

export default function LabIllustration() {
  const pcs = Array.from({ length: COLS * ROWS }, (_, i) => i + 1);

  return (
    <div aria-hidden="true" className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10 backdrop-blur-[2px]">
      <div className="mb-4 flex items-center justify-between text-xs">
        <span className="font-medium text-white/80">Computer Lab 2</span>
        <span className="text-white/50">Main Building, 2F</span>
      </div>

      {/* Teacher's desk at the front of the room */}
      <div className="mx-auto mb-4 h-1.5 w-1/3 rounded-full bg-white/10" />

      <div className="grid grid-cols-6 gap-2">
        {pcs.map((n) => {
          const status = MARKED[n];
          return (
            <div
              key={n}
              className={`relative flex h-8 items-center justify-center rounded-md font-mono text-[10px] ring-1 ring-inset ${
                status ? TILE[status] : "bg-white/[0.06] text-white/35 ring-white/10"
              }`}
            >
              {String(n).padStart(2, "0")}
              {status && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  {status === "pending" && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-50 ${DOT[status]}`} />}
                  <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ring-2 ring-brand-900 ${DOT[status]}`} />
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-white/10 pt-4 text-xs text-white/60">
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${DOT.pending}`} /> Pending
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${DOT.progress}`} /> In Progress
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${DOT.resolved}`} /> Resolved
        </span>
      </div>
    </div>
  );
}
